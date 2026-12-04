import re
from sqlalchemy import inspect
from app.database.session import engine, SessionLocal, Base
from app.models.models import User
from app.services.case_id import generate_case_id
from app.core.config import get_settings, MatchingConfig
from app.matching.normalization import normalize_name
from app.main import app

EXPECTED_TABLES = {"users","organizations","organization_members","missing_cases","found_cases","contact_numbers","case_photos","possible_matches","match_reviews","notifications","case_updates","consent_records","admin_verifications","verification_logs","audit_logs","case_id_sequences"}

def test_health_twice(client):
    for _ in range(2):
        r = client.get("/api/health"); assert r.status_code==200 and r.json()["status"]=="ok"

def test_db_status_real(client):
    r = client.get("/api/health/db"); assert r.status_code==200
    assert r.json()["database"]=="connected"
    assert EXPECTED_TABLES.issubset(set(r.json()["tables"]))

def test_all_section20_tables_exist():
    tables = set(inspect(engine).get_table_names())
    assert EXPECTED_TABLES.issubset(tables), tables
    assert not any("otp" in t.lower() for t in tables)

def test_user_round_trip(client):
    db=SessionLocal()
    u=User(full_name="Test User", email="roundtrip@test.pk", password_hash="x", role="citizen_finder")
    db.add(u); db.commit(); uid=u.id
    got=db.get(User, uid); assert got is not None and got.email=="roundtrip@test.pk" and got.role=="citizen_finder"
    db.close()

def test_config_from_env():
    s=get_settings(); assert s.database_url.startswith("sqlite://")
    m=MatchingConfig(); assert m.total()==100.0
    assert (m.name,m.father_name,m.location,m.age,m.gender,m.date,m.description)==(20,25,25,10,5,10,5)
    assert m.no_match_message=="No possible match found at this time. Your report has been successfully saved. FindBack Pakistan will compare it again when relevant new reports are submitted."

def test_no_otp_routes():
    paths=[r.path.lower() for r in app.routes]
    assert not any("otp" in p for p in paths), paths

def test_case_id_generator(client):
    db=SessionLocal()
    a=generate_case_id(db,"M",2026); db.commit()
    b=generate_case_id(db,"M",2026); db.commit()
    f=generate_case_id(db,"F",2026); db.commit()
    assert a=="FB-M-2026-000001" and b=="FB-M-2026-000002" and f=="FB-F-2026-000001"
    assert re.match(r"^FB-[MF]-\d{4}-\d{6}$", a)
    db.close()

def test_normalization_scaffolding():
    assert normalize_name("احمد خان")==normalize_name("Ahmad Khan")
    assert normalize_name("Ahmed Khan")==normalize_name("Ahmad Khan")
    assert normalize_name("محمد خان")=="muhammad khan"

def test_contact_not_on_case_tables():
    insp=inspect(engine)
    for tbl in ("missing_cases","found_cases"):
        cols={c["name"] for c in insp.get_columns(tbl)}
        assert "contact_phone" not in cols and "phone" not in cols
    contact_cols={c["name"] for c in insp.get_columns("contact_numbers")}
    assert "value" in contact_cols and "verification_status" in contact_cols

def test_openapi_documented(client):
    r=client.get("/openapi.json"); assert r.status_code==200
    assert "/api/health" in r.json()["paths"]
