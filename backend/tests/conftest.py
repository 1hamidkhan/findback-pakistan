import os, sys, tempfile, uuid
_tmp = tempfile.mkdtemp(dir=os.path.expanduser("~"))
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["SECRET_KEY"] = "test-secret"
os.environ["ENCRYPTION_KEY"] = "2f9J8v0u0kZ0x0Q0w0e0r0t0y0u0i0o0p0a0s0d0f0g0h="  # replaced below with a valid Fernet key
from cryptography.fernet import Fernet
os.environ["ENCRYPTION_KEY"] = Fernet.generate_key().decode()
os.environ["RATE_LIMIT_AUTH_PER_MINUTE"] = "1000"
os.environ["RATE_LIMIT_GENERAL_PER_MINUTE"] = "10000"
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database.session import Base, engine, SessionLocal
from app.models.models import User
from app.core.security import hash_password

@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as c:
        yield c

@pytest.fixture(scope="module")
def fresh_client():
    """Clean DB per test module for Phases 2-10 tests."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as c:
        yield c

def uniq_email(prefix="user"):
    return f"{prefix}-{uuid.uuid4().hex[:10]}@test.pk"

def register(client, role="citizen_finder", password="Password123", **extra):
    email = extra.pop("email", uniq_email(role.split("_")[0]))
    body = {"full_name": extra.pop("full_name", "Test User"), "email": email, "password": password, "role": role, **extra}
    r = client.post("/api/auth/register", json=body)
    assert r.status_code == 201, r.text
    data = r.json()
    return {"email": email, "password": password, "token": data["access_token"], "user": data["user"],
            "headers": {"Authorization": f"Bearer {data['access_token']}"}, "raw": data}

def make_admin(client, password="AdminPass123"):
    email = uniq_email("admin")
    db = SessionLocal()
    u = User(full_name="Test Admin", email=email, password_hash=hash_password(password), role="admin_verifier", is_active=True)
    db.add(u); db.commit(); uid = str(u.id); db.close()
    r = client.post("/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "password": password, "id": uid, "token": data["access_token"],
            "headers": {"Authorization": f"Bearer {data['access_token']}"}}

def missing_payload(**over):
    base = {"full_name": "Ahmad Khan", "father_name": "Muhammad Khan", "gender": "male", "estimated_age": 12,
            "hair_colour": "black", "clothing": "blue shirt and black trousers", "description": "young boy, slim build",
            "province": "Khyber Pakhtunkhwa", "district": "Peshawar", "city": "Peshawar", "town": "Hayatabad",
            "event_date": "2026-11-01", "reporter_name": "Father Name", "reporter_relationship": "father",
            "contacts": [{"value": "03001234567", "contact_type": "primary_mobile", "is_primary": True}],
            "consent_given": True, "accuracy_declaration": True}
    base.update(over); return base

def found_payload(**over):
    base = {"full_name": "احمد خان", "father_name": "محمد خان", "gender": "male", "estimated_age": 13,
            "hair_colour": "black", "clothing": "blue shirt black trousers", "description": "young boy slim build",
            "province": "Khyber Pakhtunkhwa", "district": "Peshawar", "city": "Peshawar", "town": "Hayatabad",
            "event_date": "2026-11-03", "finder_type": "Ordinary Citizen", "current_safety_status": "Safe",
            "general_care_location": "Peshawar (general area)",
            "contacts": [{"value": "03009876543", "contact_type": "primary_mobile", "is_primary": True}],
            "consent_given": True, "accuracy_declaration": True}
    base.update(over); return base
