# FindBack Pakistan

**An AI-Powered Data-Based Missing and Found Persons Information and Matching Platform for Pakistan.**
*Technology with Humanity. Hope Through Connection.*

FindBack Pakistan helps families, citizens, hospitals, police, orphanages,
shelter homes and authorized organizations connect missing-person reports
with found-person reports through secure, data-based matching. The system
automatically compares every new missing report against found reports (and
vice versa) and ranks possible matches with a transparent, per-field score
breakdown for human review.

> **Status: complete MVP (Phases 1–10, all 33 master-prompt sections),
> prepared for real public deployment.** See `DEPLOY_REAL.md` for the
> free-tier production deployment guide (GitHub + Neon + Render + Netlify).

## Privacy and safety rules (non-negotiable)

- Matching uses **personal data and descriptions only** — **never**
  photographs, facial recognition, face embeddings, or image similarity.
  Uploaded photos are storage-only attachments for authorized viewing.
- **No OTP/SMS anywhere.** Mobile numbers are verified manually by an
  administrator; a verified number is never proof of identity.
- Only an **authorized human reviewer** can confirm a match. Scores are
  data similarity, never identity certainty, and the system never
  auto-confirms a person.
- Phone numbers are never a matching feature and are never shown publicly.
  Contact numbers are stored separately from public case data and are
  Fernet-encrypted at rest.
- Similar names alone never establish identity. Conflicting and missing
  information is always shown next to a score, never hidden by it.
- Development and demos use **synthetic data only**. Real missing-person
  data must not be put into public use before legal/privacy review and
  institutional partnerships.

## Features

- Registration/login with Argon2 password hashing, JWT sessions, and
  backend-enforced role-based access (Family/Guardian, Citizen/Finder,
  Organization, Administrator/Verifier). Organizations are manually
  approved before institutional privileges.
- Missing and Found report systems with Urdu/English input, preserved
  original text plus normalized search forms (e.g. احمد خان = Ahmad Khan
  = Ahmed Khan), unknown-information support, and case IDs
  (`FB-M-YYYY-NNNNNN` / `FB-F-YYYY-NNNNNN`).
- Automatic two-sided matching (weights: Name 20, Father 25, Location 25,
  Age 10, Gender 5, Date 10, Description 5) with stored per-field scores,
  available/missing/conflicting fields, algorithm version, and match
  history. Unknown fields never create negative scores.
- Admin match review (approve/reject/request information), manual contact
  verification workflow, notifications, real database-backed dashboards
  and statistics (no hardcoded numbers), audit logs, rate limiting, and
  secure error handling.
- Bilingual English/Urdu interface with proper RTL layout
  (Inter + Noto Nastaliq Urdu + Noto Naskh Arabic, bundled locally).
- Photo uploads for authorized viewing only; storage on local disk for
  development or in PostgreSQL (`PHOTO_STORAGE=db`) for production.

## Tech stack (free / open-source, PKR 0)

- Frontend: React, Vite, TypeScript, Tailwind CSS, React Router, Axios,
  React Hook Form, Zod, Recharts, Lucide icons
- Backend: Python 3.12, FastAPI, Pydantic, SQLAlchemy, Alembic, JWT, Argon2
- Database: PostgreSQL (UUID primary keys, foreign keys, constraints,
  indexes, migrations)
- Matching/data science: RapidFuzz, TF-IDF cosine similarity, scikit-learn,
  Pandas, NumPy (rule-based weighted scoring, evaluated on synthetic data:
  precision 0.80, recall 1.00, F1 0.889 at threshold 50 — synthetic
  metrics, not real-world accuracy; see `docs/EVALUATION_REPORT.md`)

## Run locally (Windows, no Docker required)

One-click: from the project folder run `SETUP_WINDOWS.bat` once, then
`START_FINDBACK.bat`, and open http://localhost:5173.

Manual:

1. Install Python 3.12, Node 22 LTS, PostgreSQL 15+.
2. Create the database:
   `CREATE USER findback WITH PASSWORD 'your-password'; CREATE DATABASE findback OWNER findback;`
3. Backend:
   ```powershell
   cd backend
   py -3.12 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   .\.venv\Scripts\python.exe scripts\generate_env.py "your-db-password"
   .\.venv\Scripts\python.exe -m alembic upgrade head
   .\.venv\Scripts\python.exe scripts\create_admin.py --email admin@example.com --name "Your Name" --password "StrongPassword"
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
   ```
   Health: http://127.0.0.1:8000/api/health · API docs: http://127.0.0.1:8000/docs
4. Frontend (new terminal): `cd frontend`, `npm.cmd install`, `npm.cmd run dev`
   → http://localhost:5173
5. Tests: `cd backend`, `.\.venv\Scripts\python.exe -m pytest tests -q`
   (tests use a temporary SQLite database automatically).

## Deploy for real (free public stack)

Full step-by-step guide: **[DEPLOY_REAL.md](DEPLOY_REAL.md)** — GitHub
(source) + Neon free PostgreSQL + Render free web service (backend,
Docker, `render.yaml` blueprint included) + Netlify (frontend,
`netlify.toml` included). Total cost: PKR 0.

Production environment variables (backend):

| Variable | Purpose |
|---|---|
| `ENVIRONMENT` | `production` (enables strict secret checks) |
| `DATABASE_URL` | Neon PostgreSQL URL (keep `?sslmode=require`) |
| `SECRET_KEY` | Long random string for JWT signing |
| `ENCRYPTION_KEY` | Fernet key for contact encryption (back it up!) |
| `CORS_ORIGINS` | Your Netlify URL, e.g. `https://findback-pakistan.netlify.app` |
| `PHOTO_STORAGE` | `db` in production (photos survive restarts) |
| `JWT_EXPIRE_MINUTES` | Session length (default 480) |

Frontend build variable: `VITE_API_URL` = your Render backend URL
(build-time; set it in Netlify environment variables).

Production start (Docker/Render): migrations run automatically, then
`uvicorn app.main:app --host 0.0.0.0 --port $PORT` (see
`backend/Dockerfile` and `backend/Procfile`).

## Honest limits

- Free tiers: Render free web services sleep after inactivity (first
  request can take ~50 seconds to wake) and include limited monthly hours.
- With `PHOTO_STORAGE=file`, photos live on the server disk and are lost
  when a free host restarts/redeploys. Production uses `PHOTO_STORAGE=db`
  (PostgreSQL bytea) so photos persist; very large photo volumes should
  later move to object storage.
- Password-reset email needs SMTP configuration; without it, admins issue
  reset tokens manually. The system never claims an email was sent when
  SMTP is unconfigured.
- Synthetic evaluation metrics are not real-world accuracy. Real-world
  use with real missing-person data requires legal/privacy review,
  safeguarding processes, and institutional partnerships first.

## Documentation

- `DEPLOY_REAL.md` — real public deployment guide (Roman Urdu + English)
- `docs/USER_MANUAL.md`, `docs/FYP_DOCUMENTATION.md`,
  `docs/PILOT_CHECKLIST.md`, `docs/PRESENTATION.md`
- `docs/EVALUATION_REPORT.md`, `docs/POSTGRES_VERIFICATION_REPORT.md`
- `PHASE1_REPORT.md`, `PHASES_2_10_REPORT.md`
