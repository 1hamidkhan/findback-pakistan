from types import SimpleNamespace
from datetime import date
from conftest import register, make_admin, missing_payload, found_payload
from app.matching.engine import score_pair
from app.database.session import SessionLocal
from app.models.models import PossibleMatch
from app.core.config import settings

def _case(**kw):
    base = dict(full_name=None, father_name=None, mother_name=None, gender="unknown", estimated_age=None,
                province=None, district=None, tehsil=None, city=None, town=None, village=None,
                event_date=None, description=None, clothing=None, other_physical=None,
                identifying_marks=None, hair_description=None, field_status={})
    base.update(kw); return SimpleNamespace(**base)

def test_engine_urdu_match_high_score():
    m = _case(full_name="Ahmad Khan", father_name="Muhammad Khan", gender="male", estimated_age=12,
              province="Khyber Pakhtunkhwa", district="Peshawar", city="Peshawar", town="Hayatabad",
              event_date=date(2026,11,1), clothing="blue shirt black trousers", description="young boy slim")
    f = _case(full_name="احمد خان", father_name="محمد خان", gender="male", estimated_age=13,
              province="Khyber Pakhtunkhwa", district="Peshawar", city="Peshawar", town="Hayatabad",
              event_date=date(2026,11,3), clothing="blue shirt black trousers", description="young boy slim")
    r = score_pair(m, f)
    assert r["final_score"] >= 80, r
    assert "name" in r["matching_fields"] and "father_name" in r["matching_fields"]

def test_engine_sparse_pair_not_inflated():
    m = _case(gender="male", province="Punjab")
    f = _case(gender="male", province="Punjab")
    r = score_pair(m, f)
    assert r["final_score"] < settings.matching.threshold, r

def test_engine_conflicts_surfaced():
    m = _case(full_name="Ahmad Khan", father_name="Muhammad Khan", gender="male", estimated_age=10,
              province="Punjab", city="Lahore", event_date=date(2026,11,10))
    f = _case(full_name="Ahmad Khan", father_name="Muhammad Khan", gender="female", estimated_age=40,
              province="Punjab", city="Lahore", event_date=date(2026,11,1))
    r = score_pair(m, f)
    assert "gender_mismatch" in r["conflicting_fields"]
    assert "age_conflict" in r["conflicting_fields"]
    assert "found_before_missing" in r["conflicting_fields"]

def test_engine_unknown_not_negative():
    m = _case(full_name="Ahmad Khan", father_name="Muhammad Khan", gender="male", estimated_age=12,
              province="Punjab", city="Lahore", event_date=date(2026,11,1))
    f = _case(full_name=None, father_name=None, gender="male", estimated_age=12,
              province="Punjab", city="Lahore", event_date=date(2026,11,2),
              field_status={"full_name": "unknown", "father_name": "unknown"})
    r = score_pair(m, f)
    assert "name" in r["missing_fields"] and "father_name" in r["missing_fields"]
    assert r["final_score"] < settings.matching.threshold  # coverage discount, but not zeroed by unknowns
    assert r["raw_score"] > 80

def test_auto_match_found_to_missing(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    finder = register(fresh_client, role="citizen_finder")
    r = fresh_client.post("/api/missing", json=missing_payload(full_name="Hamza Tariq", father_name="Tariq Aziz", city="Mardan", district="Mardan", town="Mardan City"), headers=fam["headers"])
    assert r.json()["count"] == 0 and "No possible match found" in r.json()["message"]
    r = fresh_client.post("/api/found", json=found_payload(full_name="حمزہ طارق", father_name="طارق", city="Mardan", district="Mardan", town="Mardan City"), headers=finder["headers"])
    assert r.status_code == 201, r.text
    assert r.json()["count"] >= 1
    top = r.json()["matches"][0]
    assert top["final_score"] >= settings.matching.threshold
    assert top["missing_case_ref"].startswith("FB-M-")

def test_auto_match_missing_to_found_and_ranking(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    finder = register(fresh_client, role="citizen_finder")
    fresh_client.post("/api/found", json=found_payload(full_name="Zainab Bibi", father_name="Khalid Mehmood", gender="female", city="Swat", district="Swat", province="Khyber Pakhtunkhwa", estimated_age=9), headers=finder["headers"])
    fresh_client.post("/api/found", json=found_payload(full_name="Zainab Bibi", father_name="Other Father", gender="female", city="Swat", district="Swat", province="Khyber Pakhtunkhwa", estimated_age=25), headers=finder["headers"])
    r = fresh_client.post("/api/missing", json=missing_payload(full_name="Zainab Bibi", father_name="Khalid Mehmood", gender="female", city="Swat", district="Swat", estimated_age=9), headers=fam["headers"])
    scores = [m["final_score"] for m in r.json()["matches"]]
    assert scores == sorted(scores, reverse=True) and scores[0] >= scores[-1]

def test_no_match_message_and_duplicate_prevention(fresh_client):
    admin = make_admin(fresh_client)
    fam = register(fresh_client, role="family_guardian")
    finder = register(fresh_client, role="citizen_finder")
    fresh_client.post("/api/missing", json=missing_payload(full_name="Unique Person Alpha", father_name="Alpha Father", city="Gilgit", district="Gilgit", province="Gilgit-Baltistan"), headers=fam["headers"])
    r = fresh_client.post("/api/found", json=found_payload(full_name="Completely Different", father_name="Different Father", city="Karachi", district="Karachi", province="Sindh", gender="female", estimated_age=60), headers=finder["headers"])
    assert r.json()["count"] == 0 and r.json()["message"] == settings.matching.no_match_message
    # duplicate prevention: run matching twice, pair count stays 1 for a qualifying pair
    fresh_client.post("/api/missing", json=missing_payload(full_name="Dup Check Boy", father_name="Dup Father", city="Kohat", district="Kohat"), headers=fam["headers"])
    fresh_client.post("/api/found", json=found_payload(full_name="Dup Check Boy", father_name="Dup Father", city="Kohat", district="Kohat"), headers=finder["headers"])
    fresh_client.post("/api/matching/run", json={"scope": "all"}, headers=admin["headers"])
    fresh_client.post("/api/matching/run", json={"scope": "all"}, headers=admin["headers"])
    db = SessionLocal()
    pairs = db.query(PossibleMatch).all()
    keys = [(str(p.missing_case_id), str(p.found_case_id)) for p in pairs]
    assert len(keys) == len(set(keys))
    db.close()

def test_rematching_after_update(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    finder = register(fresh_client, role="citizen_finder")
    fresh_client.post("/api/found", json=found_payload(full_name="Rematch Kid", father_name="Rematch Father", city="Bannu", district="Bannu"), headers=finder["headers"])
    r = fresh_client.post("/api/missing", json=missing_payload(full_name="Wrong Name", father_name="Wrong Father", city="Bannu", district="Bannu"), headers=fam["headers"])
    mid = r.json()["id"]; before = r.json()["count"]
    r = fresh_client.put(f"/api/missing/{mid}", json={"full_name": "Rematch Kid", "father_name": "Rematch Father", "summary": "Corrected name"}, headers=fam["headers"])
    assert r.json()["count"] >= 1 and r.json()["count"] >= before

def test_phone_not_a_matching_feature(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    finder = register(fresh_client, role="citizen_finder")
    same_phone = [{"value": "03001112223", "contact_type": "primary_mobile", "is_primary": True}]
    fresh_client.post("/api/missing", json=missing_payload(full_name="Phone Test One", father_name="Father One", city="Abbottabad", district="Abbottabad", contacts=same_phone), headers=fam["headers"])
    r = fresh_client.post("/api/found", json=found_payload(full_name="Totally Else", father_name="Else Father", city="Hyderabad", district="Hyderabad", province="Sindh", gender="female", estimated_age=55, contacts=same_phone), headers=finder["headers"])
    assert r.json()["count"] == 0  # same phone alone never creates a match
