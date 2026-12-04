"""Phase 5 automatic two-sided matching engine (Sections 11-15).

Weights (configurable, Section 13): Name 20, Father 25, Location 25, Age 10,
Gender 5, Date 10, Description 5 (total 100).

Scoring method (documented normalization, avoids inflation):
  earned          = sum of points earned on AVAILABLE fields
  available_weight= sum of weights of fields present on BOTH records
  raw             = 100 * earned / available_weight          (unknown fields never negative)
  coverage        = available_weight / 100
  coverage_factor = min(1, coverage / 0.60)                  (sparse records are discounted)
  final           = raw * coverage_factor
  If available_weight < 30 the final score is capped at 49, so a pair known only by
  e.g. gender + province can never reach the default threshold of 50.

Mother name (Section 12) has no Section 13 weight; it is recorded as tie-breaker
evidence in the breakdown and never changes the 100-point scheme.
Phone numbers and photographs are NEVER matching features.
Conflicts are surfaced in conflicting_fields, never hidden behind a high score.
This is rule-based similarity scoring, not trained machine learning (Section 25).
"""
from datetime import datetime, timezone
from rapidfuzz import fuzz
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from ..core.config import MatchingConfig, settings
from .normalization import normalize_text

LOCATION_LEVELS = [("province", 3.0), ("district", 4.0), ("tehsil", 4.0), ("city", 5.0), ("town", 4.0), ("village", 5.0)]

def _fs(case, field):
    fs = getattr(case, "field_status", None) or {}
    return fs.get(field, "known")

def _present(case, field):
    if _fs(case, field) in ("unknown", "not_available"):
        return False
    v = getattr(case, field, None)
    return v is not None and str(v).strip() != ""

def _sim(a, b):
    return fuzz.token_sort_ratio(normalize_text(a), normalize_text(b)) / 100.0

def _desc_text(case):
    parts = [getattr(case, f, None) for f in ("description","clothing","other_physical","identifying_marks","hair_description")]
    return normalize_text(" ".join(p for p in parts if p))

def description_cosine(text_a: str, text_b: str) -> float:
    if not text_a or not text_b:
        return 0.0
    try:
        m = TfidfVectorizer().fit_transform([text_a, text_b])
        return float(cosine_similarity(m[0], m[1])[0][0])
    except ValueError:
        return 0.0

def description_matrix(texts_a, texts_b):
    """TF-IDF cosine matrix between two lists (batch performance for run_all/evaluation)."""
    import numpy as np
    all_texts = [t or "" for t in texts_a] + [t or "" for t in texts_b]
    if not any(all_texts):
        return np.zeros((len(texts_a), len(texts_b)))
    try:
        m = TfidfVectorizer().fit_transform(all_texts)
    except ValueError:
        return np.zeros((len(texts_a), len(texts_b)))
    return cosine_similarity(m[:len(texts_a)], m[len(texts_a):])

def score_pair(missing, found, config: MatchingConfig | None = None, desc_cosine: float | None = None) -> dict:
    cfg = config or settings.matching
    per_field, available, missing_fields, conflicting, matching = {}, [], [], [], []
    earned = 0.0
    available_weight = 0.0

    def add(field, weight, similarity, earned_points):
        nonlocal earned, available_weight
        available.append(field); available_weight += weight; earned += earned_points
        per_field[field] = {"similarity": round(float(similarity), 4), "points": round(float(earned_points), 2), "weight": weight}

    # Name (20)
    if _present(missing, "full_name") and _present(found, "full_name"):
        s = _sim(missing.full_name, found.full_name)
        add("name", cfg.name, s, cfg.name * s)
        if s >= 0.8: matching.append("name")
        elif s < 0.4: conflicting.append("name_mismatch")
    else:
        missing_fields.append("name")

    # Father name (25)
    if _present(missing, "father_name") and _present(found, "father_name"):
        s = _sim(missing.father_name, found.father_name)
        add("father_name", cfg.father_name, s, cfg.father_name * s)
        if s >= 0.8: matching.append("father_name")
        elif s < 0.4: conflicting.append("father_name_mismatch")
    else:
        missing_fields.append("father_name")

    # Mother name: tie-breaker evidence only (no Section 13 weight)
    mother_evidence = None
    if _present(missing, "mother_name") and _present(found, "mother_name"):
        mother_evidence = round(_sim(missing.mother_name, found.mother_name), 4)
        if mother_evidence >= 0.8: matching.append("mother_name")

    # Location hierarchy (25): specific locality worth more than province-only
    loc_earned, loc_available, loc_sims = 0.0, 0.0, {}
    for level, w in LOCATION_LEVELS:
        if _present(missing, level) and _present(found, level):
            s = _sim(getattr(missing, level), getattr(found, level))
            loc_sims[level] = round(s, 4)
            loc_available += w
            loc_earned += w * s if s >= 0.6 else 0.0
            if s >= 0.85: matching.append(f"location:{level}")
    if loc_available > 0:
        loc_sim = loc_earned / loc_available
        add("location", loc_available, loc_sim, loc_earned)
        per_field["location"]["levels"] = loc_sims
        per_field["location"]["weight"] = cfg.location
        if loc_sims.get("province", 1) < 0.5 and loc_sims.get("city", 1) < 0.5:
            conflicting.append("conflicting_location")
    else:
        missing_fields.append("location")

    # Age (10), range/estimate aware
    if getattr(missing, "estimated_age", None) is not None and getattr(found, "estimated_age", None) is not None:
        diff = abs(int(missing.estimated_age) - int(found.estimated_age))
        estimated = _fs(missing, "estimated_age") == "estimated" or _fs(found, "estimated_age") == "estimated"
        tol = 5 if estimated else 2
        s = 1.0 if diff == 0 else 0.85 if diff <= tol else 0.6 if diff <= 5 else 0.35 if diff <= 10 else 0.15 if diff <= 15 else 0.0
        add("age", cfg.age, s, cfg.age * s)
        per_field["age"]["difference_years"] = diff
        if diff <= 2: matching.append("age")
        if diff > 15: conflicting.append("age_conflict")
    else:
        missing_fields.append("age")

    # Gender (5): unknown is unavailable, never negative
    mg, fg = getattr(missing, "gender", "unknown"), getattr(found, "gender", "unknown")
    if mg not in (None, "unknown") and fg not in (None, "unknown"):
        s = 1.0 if mg == fg else 0.0
        add("gender", cfg.gender, s, cfg.gender * s)
        if s == 1.0: matching.append("gender")
        else: conflicting.append("gender_mismatch")
    else:
        missing_fields.append("gender")

    # Date (10)
    md, fd = getattr(missing, "event_date", None), getattr(found, "event_date", None)
    if md is not None and fd is not None:
        gap = (fd - md).days
        if gap < 0:
            s = 0.0; conflicting.append("found_before_missing")
        else:
            s = 1.0 if gap <= 7 else 0.8 if gap <= 30 else 0.5 if gap <= 90 else 0.25 if gap <= 365 else 0.1
        add("date", cfg.date, s, cfg.date * s)
        per_field["date"]["gap_days"] = gap
        if 0 <= gap <= 30: matching.append("date")
    else:
        missing_fields.append("date")

    # Description TF-IDF (5)
    ta, tb = _desc_text(missing), _desc_text(found)
    if ta and tb:
        s = float(desc_cosine) if desc_cosine is not None else description_cosine(ta, tb)
        add("description", cfg.description, s, cfg.description * s)
        if s >= 0.5: matching.append("description")
    else:
        missing_fields.append("description")

    coverage = available_weight / 100.0
    raw = (100.0 * earned / available_weight) if available_weight > 0 else 0.0
    factor = min(1.0, coverage / 0.60) if coverage > 0 else 0.0
    final = raw * factor
    if available_weight < 30:
        final = min(final, 49.0)
    if "name" in missing_fields and "father_name" in missing_fields:
        # No identity-name evidence at all: demographics/location alone never qualify a candidate.
        final = min(final, 49.0)
    return {
        "final_score": round(float(final), 2),
        "raw_score": round(float(raw), 2),
        "coverage": round(float(coverage), 4),
        "available_weight": round(float(available_weight), 2),
        "per_field_scores": per_field,
        "available_fields": available,
        "missing_fields": missing_fields,
        "conflicting_fields": conflicting,
        "matching_fields": matching,
        "mother_name_evidence": mother_evidence,
        "algorithm_version": cfg.algorithm_version,
        "calculated_at": datetime.now(timezone.utc).isoformat(),
    }
