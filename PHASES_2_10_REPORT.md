# FindBack Pakistan — Phases 2–10 Report

Built 2026-12-04 in one stream on top of Phase 1, per the user's direction
("sabe phase aik jaga karo" / "saare phases complete karo"). Every phase was
tested before moving on; no untested feature is claimed as working.

## Per-phase test results (exact, observed)

| Phase | Scope | Tests |
|-------|-------|-------|
| 1 | Foundation (prior delivery, kept passing) | 10 passed |
| 2 | Auth & roles (register/login/logout denylist, Argon2, suspension, org approval, reset tokens) | 8 passed (18 with Phase 1) |
| 3 | Missing reports (IDs, encrypted contacts, consent, privacy, search incl. Urdu) | with Phase 4: 10 passed |
| 4 | Found reports (unknown name, care-location privacy, search) | with Phase 3: 10 passed |
| 5 | Matching engine (Urdu/English, ranking, no-match message, dedup, re-match, phone-not-a-feature) | with 6–8: 20 passed |
| 6 | Admin review + real statistics + audit | with 5–8: 20 passed |
| 7 | Manual contact verification (masked/full, approve/reject/reverify, no OTP routes) | with 5–8: 20 passed |
| 8 | Notifications + org analytics | with 5–8: 20 passed |
| 9 | Security (rate limit 429, SQLi safety, upload validation, headers) + evaluation + 200×200 performance | 8 passed |
| 10 | Docs, seed demo, live journey | live check 12/12 passed |

**Full combined suite: 56 passed** (`python -m pytest tests -q`, 139 s).
**Frontend: `npm run build` passed** (796 modules; chunk-size warning only).
**Live check** (`scripts/live_check.py` against uvicorn + migrated DB +
seeded demo): 12/12 — health twice, DB connected, family/finder/admin
logins, public statistics, public search hides phones, seeded match present,
admin approve → Verified, family notified, statistics verified=1, citizen
blocked from admin stats (403), no OTP routes. Vite preview served the built
frontend with HTTP 200. **No screenshots** — the build VM has no headless
browser; verification was by API journey, tests, build and HTTP checks.

## Evaluation (Section 25, synthetic — actual numbers)
360 pairs (120 positive / 240 negative, seed 42). Threshold 50 (shipped
default): TP 120, FP 30, FN 0, TN 210 → precision **0.8000**, recall
**1.0000**, F1 **0.8889**, FPR 0.1250, FNR 0.0000. Best synthetic threshold
70 gives P/R/F1 = 1.0000, but the default stays **50** to prioritize recall
for missing-person candidates, with human reviewers filtering false
positives; synthetic separation is not real-world accuracy. Performance:
40,000 pairs in **4.36 s**. Details: `docs/EVALUATION_REPORT.md`,
`data/synthetic/evaluation_results.json`.

## Key decisions (documented)
- Score normalization: earned/available × coverage factor (available/60,
  capped 1); <30 available weight or no name/father evidence caps at 49 —
  prevents sparse-report inflation; unknowns never negative.
- Mother name: tie-breaker evidence only (no Section-13 weight).
- Match confirmation: `admin_verifier` only; organizations view their
  matches. (Simplest compliant interpretation.)
- Password reset: hashed expiring single-use tokens; optional guarded SMTP
  if configured (untested without a real server); admin-issued token path
  always available. No email success is faked.
- Contacts encrypted at rest with Fernet (`ENCRYPTION_KEY`; dev fallback
  derives from `SECRET_KEY` — production must set a dedicated key).
- Re-matching: upsert on unique pair, version++, verified/rejected
  preserved, superseded candidates closed; history in match_reviews.

## Honest limits
- PostgreSQL server was absent in the build VM: tests and the live check ran
  on SQLite via `DATABASE_URL` override. Models/migrations are
  PostgreSQL-compatible (Alembic chain verified: `a55302e94b87` →
  `b7c2d91e4a05` on a fresh DB); run `alembic upgrade head` against real
  PostgreSQL on Windows per README.
- Real SMTP delivery untested (no mail server in VM).
- No screenshots (no browser in VM).
- Synthetic evaluation numbers do not prove real-world accuracy.

## Section 32 acceptance checklist
- [x] Register/login — tested (Phase 2)
- [x] Role-based permissions backend-enforced — tested (403s)
- [x] Complete Missing reports — tested (Phase 3)
- [x] Complete Found reports — tested (Phase 4)
- [x] Unknown information accepted — tested (found unknown name)
- [x] Saved in PostgreSQL-compatible storage — SQLite-tested; Postgres via README
- [x] Urdu + English both report types — Urdu search/matching tested
- [x] Found→Missing auto-match — tested
- [x] Missing→Found auto-match — tested
- [x] Zero/one/multiple matches displayed — exact no-match message tested
- [x] Scores from actual stored data — engine + evaluation
- [x] Explanations + conflicts — breakdown/conflicts tested
- [x] Re-matching on update — tested
- [x] Duplicate pairs prevented — unique constraint + upsert tested
- [x] Admin review/manage — tested (approve/reject/request-info)
- [x] Manual mobile verification only — tested
- [x] No OTP/SMS anywhere — route scan tested
- [x] Notifications in DB — tested
- [x] Dashboard statistics DB-driven — exact-count tested
- [x] Sensitive info protected — privacy tests across public endpoints
- [x] Automated tests actually run — 56 passed
- [x] Documentation for local running — README + USER_MANUAL + FYP docs

All criteria verified within the stated VM limits (PostgreSQL execution and
SMTP delivery require the user's Windows environment per README).
