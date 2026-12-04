"""Persist matching results, prevent duplicates, preserve history (Section 11 Workflow C).

Re-matching updates the single (missing, found) row: scores refreshed, version
incremented, calculated_at renewed. Match reviews are never deleted, so review
history is preserved. A previously qualifying candidate that no longer qualifies
is marked Closed (superseded) instead of being deleted. Verified/Rejected
decisions keep their status on re-run; only scores/version refresh.
"""
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from ..models.models import MissingCase, FoundCase, PossibleMatch
from ..matching.engine import score_pair, description_matrix, _desc_text
from ..core.config import settings
from .audit import audit, notify, notify_admins
from .serializers import serialize_match

ACTIVE_MATCH_STATUSES = ("New Candidate", "Pending Admin Review", "Under Review", "More Information Required")

def _eligible(db, model):
    return db.query(model).filter(model.status == "active", model.is_deleted.is_(False)).all()

def _upsert(db, missing, found, result, actor_id=None):
    cfg = settings.matching
    existing = db.query(PossibleMatch).filter_by(missing_case_id=missing.id, found_case_id=found.id).first()
    qualifies = result["final_score"] >= cfg.threshold
    if not qualifies:
        if existing and existing.status in ACTIVE_MATCH_STATUSES:
            existing.status = "Closed"; existing.version += 1
            existing.final_score = result["final_score"]; existing.per_field_scores = result["per_field_scores"]
            existing.available_fields = result["available_fields"]; existing.missing_fields = result["missing_fields"]
            existing.conflicting_fields = result["conflicting_fields"]; existing.calculated_at = datetime.now(timezone.utc)
            audit(db, actor_id, "match_superseded", "possible_match", existing.id, f"Score {result['final_score']} below threshold {cfg.threshold} on re-matching")
        return None
    if existing:
        existing.final_score = result["final_score"]; existing.per_field_scores = result["per_field_scores"]
        existing.available_fields = result["available_fields"]; existing.missing_fields = result["missing_fields"]
        existing.conflicting_fields = result["conflicting_fields"]; existing.algorithm_version = result["algorithm_version"]
        existing.version += 1; existing.calculated_at = datetime.now(timezone.utc)
        if existing.status == "Closed":
            existing.status = "New Candidate"
        audit(db, actor_id, "match_updated", "possible_match", existing.id, f"Re-matched score {result['final_score']}")
        return existing
    m = PossibleMatch(missing_case_id=missing.id, found_case_id=found.id, final_score=result["final_score"],
                      per_field_scores=result["per_field_scores"], available_fields=result["available_fields"],
                      missing_fields=result["missing_fields"], conflicting_fields=result["conflicting_fields"],
                      algorithm_version=result["algorithm_version"], status="New Candidate")
    db.add(m); db.flush()
    audit(db, actor_id, "match_created", "possible_match", m.id, f"Score {result['final_score']}")
    notify(db, missing.created_by, "Possible match generated", f"A possible match ({result['final_score']:.0f}%) was found for case {missing.case_id}. An authorized reviewer will verify it.", "possible_match", m.id)
    notify(db, found.created_by, "Possible match generated", f"A possible match ({result['final_score']:.0f}%) was found for case {found.case_id}. An authorized reviewer will verify it.", "possible_match", m.id)
    notify_admins(db, "Match requires review", f"New candidate {missing.case_id} ↔ {found.case_id} scored {result['final_score']:.0f}%.", "possible_match", m.id)
    return m

def run_for_missing(db: Session, missing: MissingCase, actor_id=None) -> list:
    founds = _eligible(db, FoundCase)
    if not founds: return []
    matrix = description_matrix([_desc_text(missing)], [_desc_text(f) for f in founds])
    out = []
    for i, f in enumerate(founds):
        r = score_pair(missing, f, desc_cosine=float(matrix[0][i]))
        m = _upsert(db, missing, f, r, actor_id)
        if m: out.append(m)
    return sorted(out, key=lambda x: x.final_score, reverse=True)

def run_for_found(db: Session, found: FoundCase, actor_id=None) -> list:
    missings = _eligible(db, MissingCase)
    if not missings: return []
    matrix = description_matrix([_desc_text(m) for m in missings], [_desc_text(found)])
    out = []
    for i, mcase in enumerate(missings):
        r = score_pair(mcase, found, desc_cosine=float(matrix[i][0]))
        m = _upsert(db, mcase, found, r, actor_id)
        if m: out.append(m)
    return sorted(out, key=lambda x: x.final_score, reverse=True)

def run_all(db: Session, actor_id=None) -> list:
    missings, founds = _eligible(db, MissingCase), _eligible(db, FoundCase)
    out = []
    if missings and founds:
        matrix = description_matrix([_desc_text(m) for m in missings], [_desc_text(f) for f in founds])
        for i, mcase in enumerate(missings):
            for j, f in enumerate(founds):
                r = score_pair(mcase, f, desc_cosine=float(matrix[i][j]))
                m = _upsert(db, mcase, f, r, actor_id)
                if m: out.append(m)
    audit(db, actor_id, "matching_run_all", "possible_match", "all", f"{len(missings)} missing x {len(founds)} found compared; {len(out)} qualifying")
    return sorted(out, key=lambda x: x.final_score, reverse=True)

def matches_payload(db: Session, matches) -> dict:
    items = []
    for m in matches:
        mc = db.get(MissingCase, m.missing_case_id); fc = db.get(FoundCase, m.found_case_id)
        items.append(serialize_match(m, missing=mc, found=fc))
    payload = {"matches": items, "count": len(items), "threshold": settings.matching.threshold}
    if not items:
        payload["message"] = settings.matching.no_match_message
    return payload
