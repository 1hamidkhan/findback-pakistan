"""PostgreSQL compatibility tests.

Run against a real PostgreSQL database when FINDBACK_TEST_POSTGRES_URL is set
(e.g. postgresql://findback:change-me@localhost:5432/findback_test).
Skipped otherwise, so the default SQLite suite stays fast.

Verifies what SQLite cannot: Alembic migrations apply on PostgreSQL, the
full register -> missing -> found -> auto-match -> admin-approve journey
works on PostgreSQL types (UUID, JSON, enums), and public search hides
contact numbers.
"""
import os
import subprocess
import sys
from pathlib import Path

import pytest

PG_URL = os.getenv("FINDBACK_TEST_POSTGRES_URL", "")
BACKEND_DIR = Path(__file__).resolve().parents[1]

pytestmark = pytest.mark.skipif(
    not PG_URL.startswith("postgresql"),
    reason="Set FINDBACK_TEST_POSTGRES_URL to run PostgreSQL compatibility tests",
)


def test_alembic_upgrade_on_postgres():
    env = {**os.environ, "DATABASE_URL": PG_URL}
    r = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=BACKEND_DIR, env=env, capture_output=True, text=True, timeout=300,
    )
    assert r.returncode == 0, r.stderr[-3000:]


def test_full_journey_on_postgres():
    os.environ["DATABASE_URL"] = PG_URL
    os.environ.setdefault("SECRET_KEY", "postgres-test-secret")
    from cryptography.fernet import Fernet

    os.environ.setdefault("ENCRYPTION_KEY", Fernet.generate_key().decode())
    for mod in [m for m in list(sys.modules) if m.startswith("app")]:
        del sys.modules[mod]
    sys.path.insert(0, str(BACKEND_DIR))
    from fastapi.testclient import TestClient

    from app.core.security import hash_password
    from app.database.session import SessionLocal
    from app.main import app
    from app.models.models import User

    db = SessionLocal()
    admin = User(
        full_name="PG Admin", email="pg-admin@test.pk",
        password_hash=hash_password("PgAdminPass123"),
        role="admin_verifier", is_active=True,
    )
    db.add(admin); db.commit(); db.close()

    with TestClient(app) as c:
        r = c.get("/api/health"); assert r.status_code == 200
        r = c.get("/api/health/db"); assert r.json()["dialect"] == "postgresql", r.text

        def reg(email, role):
            r = c.post("/api/auth/register", json={
                "full_name": "PG User", "email": email,
                "password": "PgUserPass123", "role": role})
            assert r.status_code == 201, r.text
            return {"Authorization": f"Bearer {r.json()['access_token']}"}

        fam = reg("pg-family@test.pk", "family_guardian")
        fin = reg("pg-finder@test.pk", "citizen_finder")
        r = c.post("/api/missing", headers=fam, json={
            "full_name": "Ahmad Khan", "father_name": "Muhammad Khan",
            "gender": "male", "estimated_age": 12, "hair_colour": "black",
            "clothing": "blue shirt and black trousers",
            "description": "young boy, slim build",
            "province": "Khyber Pakhtunkhwa", "district": "Peshawar",
            "city": "Peshawar", "town": "Hayatabad",
            "event_date": "2026-11-01", "reporter_name": "Father",
            "reporter_relationship": "father",
            "contacts": [{"value": "03001234567", "contact_type": "primary_mobile", "is_primary": True}],
            "consent_given": True, "accuracy_declaration": True})
        assert r.status_code == 201, r.text
        assert r.json()["case_id"].startswith("FB-M-")

        r = c.post("/api/found", headers=fin, json={
            "full_name": "احمد خان", "father_name": "محمد خان",
            "gender": "male", "estimated_age": 13, "hair_colour": "black",
            "clothing": "blue shirt black trousers",
            "description": "young boy slim build",
            "province": "Khyber Pakhtunkhwa", "district": "Peshawar",
            "city": "Peshawar", "town": "Hayatabad",
            "event_date": "2026-11-03", "finder_type": "Ordinary Citizen",
            "current_safety_status": "Safe",
            "general_care_location": "Peshawar (general area)",
            "contacts": [{"value": "03009876543", "contact_type": "primary_mobile", "is_primary": True}],
            "consent_given": True, "accuracy_declaration": True})
        assert r.status_code == 201, r.text
        matches = r.json().get("matches") or []
        assert matches, "expected an auto-match on PostgreSQL"

        r = c.get("/api/search/missing", params={"name": "Ahmad"})
        assert r.status_code == 200
        assert "03001234567" not in r.text

        r = c.post("/api/auth/login", json={"email": "pg-admin@test.pk", "password": "PgAdminPass123"})
        assert r.status_code == 200, r.text
        adm = {"Authorization": f"Bearer {r.json()['access_token']}"}
        mid = matches[0]["id"]
        r = c.post(f"/api/matching/{mid}/review", headers=adm,
                   json={"action": "approve", "notes": "PG verified"})
        assert r.status_code == 200, r.text
