# FindBack Pakistan — Final Year Project Documentation

## 1. Problem Statement
When a person goes missing in Pakistan, information is scattered across
families, hospitals, police stations, shelters and social media. A found
person may be reported in one city while the family searches in another, and
Urdu/English spelling differences (e.g. احمد خان vs Ahmad Khan) hide the
connection. FindBack Pakistan centralizes missing and found reports and
automatically compares them using personal data and descriptions only.

## 2. Objectives
- Secure registration with role-based access (family, finder, organization,
  administrator/verifier).
- Structured missing/found reporting with explicit unknown information.
- Automatic, explainable matching with Urdu/English normalization.
- Human-only match confirmation; manual (non-OTP) mobile verification.
- Privacy by design: no public contact data, no photo-based matching.
- Database-driven dashboards and notifications; zero-cost local deployment.

## 3. Architecture
```
React + Vite + TypeScript + Tailwind (EN/Urdu RTL)
        │  REST/JSON, JWT
FastAPI (Python 3.12) ── services: auth, cases, matching, contacts, notifications
        │  SQLAlchemy 2.0 + Alembic
PostgreSQL (production) / SQLite (tests)
Matching engine: normalization → field scorers → weighted score → persistence
```
Backend modules: `api/` (routers), `core/` (config, security, deps, rate
limiting), `models/`, `schemas/`, `services/`, `matching/` (normalization,
engine, evaluation).

## 4. Database Schema (Section 20 tables)
users, organizations, organization_members, contact_numbers, missing_cases,
found_cases, case_photos, case_updates, consent_records, possible_matches,
match_reviews, admin_verifications, verification_logs, notifications,
audit_logs, plus case_id_sequences, token_denylist, password_reset_tokens.
UUID primary keys, foreign keys, check constraints, indexes on normalized
name/father/location fields, unique (missing_case_id, found_case_id) on
possible_matches for duplicate prevention.

## 5. Matching Algorithm
Weights (configurable, total 100): Person Name 20, Father Name 25, Location
25, Age 10, Gender 5, Date 10, Description 5.

- **Normalization**: Unicode NFKC, Arabic diacritic removal, Urdu letter
  unification, Urdu→Latin transliteration map (30+ names/places), English
  variants (Mohammad→Muhammad, Ahmed→Ahmad), punctuation removal. Original
  text is preserved; normalized copies are stored separately.
- **Name/father**: exact normalized match = full; otherwise RapidFuzz
  token-sort ratio scaled; same-surname-only similarity is discounted.
  Mother name has no Section-13 weight and is recorded as tie-breaker
  evidence only.
- **Age**: exact = 1.0; ±1 = 0.9; ±2 = 0.75; ±5 = 0.5; ±10 = 0.25; >15 years
  difference raises an `age_conflict`.
- **Gender**: equal = 1; mismatch = 0 + `gender_mismatch` conflict; unknown
  excluded from available weight.
- **Location hierarchy** (Province 3, District 4, Tehsil 4, City 5, Town 4,
  Village 5): fuzzy-normalized comparison per level; more specific matches
  earn more; conflicting province/district raises `conflicting_location`.
- **Date**: found-before-missing = 0 + conflict; gap ≤30d = 1.0; ≤180d =
  0.8; ≤365d = 0.6; ≤3y = 0.4; else 0.2.
- **Description**: TF-IDF cosine similarity (scikit-learn) over description,
  clothing, physical details, identifying marks and hair description.
- **Score normalization**: `raw = 100 × earned/available_weight`;
  `coverage_factor = min(1, available_weight/60)`; `final = raw ×
  coverage_factor`. Pairs with <30 available weight, or with neither name
  nor father-name evidence, are capped at 49 (below the default threshold
  50) so sparse reports cannot be inflated into candidates. Unknown fields
  are excluded, never penalized.
- **Persistence**: per-field scores, available/missing/conflicting fields,
  final score, algorithm version (`findback-weighted-v1.0`), calculation
  date and case references are stored. Re-matching upserts the unique pair,
  increments version, preserves verified/rejected decisions, and closes
  superseded candidates. Phone numbers are never matching features.

## 6. Evaluation Summary (synthetic)
360 labeled pairs (120 positive, 240 negative, seed 42). At threshold 50:
precision 0.8000, recall 1.0000, F1 0.8889. Best synthetic F1 at threshold
70 (precision/recall 1.0000). The shipped default stays 50 to prioritize
recall, with human reviewers filtering false positives; synthetic separation
is not real-world accuracy. 40,000 pairs scored in 4.36 s. Full details:
`docs/EVALUATION_REPORT.md`.

## 7. Security and Privacy
Argon2 password hashing; JWT with server-side denylist logout; backend RBAC;
Fernet encryption of contact numbers at rest with masked admin lists;
rate limiting (429); security headers; strict CORS from env; upload
validation (magic bytes, 5 MB); ORM-only queries (SQL-injection tested);
public serializers exclude contacts/addresses/exact care locations; audit
logs for administrative actions; soft deletion with audited admin purge.

## 8. Limitations
- Rule-based scoring (not trained ML); accuracy on real data is unmeasured.
- PostgreSQL execution was not available in the build VM; the schema and
  migrations are PostgreSQL-compatible and tests ran on SQLite.
- Email delivery requires SMTP configuration; otherwise admin-issued reset
  tokens are used.
- No real-world pilot without legal review and institutional partnerships
  (see `docs/PILOT_CHECKLIST.md`).

## 9. Future Work
District-level pilot with partner institutions; richer Urdu transliteration
(learned mapping from reviewer decisions); reviewer feedback loop to tune
weights; offline-first mobile reporting; integration with official helplines
through formal agreements only.
