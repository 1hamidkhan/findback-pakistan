import re, uuid
from conftest import register, make_admin, missing_payload
from app.database.session import SessionLocal
from app.models.models import ContactNumber, ConsentRecord

def test_create_missing_case_id_contacts_consent(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    r = fresh_client.post("/api/missing", json=missing_payload(), headers=fam["headers"])
    assert r.status_code == 201, r.text
    data = r.json()
    assert re.match(r"^FB-M-\d{4}-\d{6}$", data["case_id"])
    assert data["contacts"][0]["value"] == "03001234567"  # owner sees own contact
    db = SessionLocal()
    c = db.query(ContactNumber).filter_by(missing_case_id=uuid.UUID(data["id"])).first()
    assert c is not None and c.value != "03001234567" and c.masked_value == "***567"  # encrypted at rest
    assert db.query(ConsentRecord).filter_by(missing_case_id=uuid.UUID(data["id"])).count() == 1
    db.close()

def test_public_view_hides_contacts(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    r = fresh_client.post("/api/missing", json=missing_payload(), headers=fam["headers"]); cid = r.json()["id"]
    pub = fresh_client.get(f"/api/missing/{cid}").json()
    assert "contacts" not in pub and "03001234567" not in str(pub) and "reporter_name" not in pub
    lst = fresh_client.get("/api/missing").json()
    assert "03001234567" not in str(lst)

def test_update_access_control_and_closure(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    other = register(fresh_client, role="family_guardian")
    r = fresh_client.post("/api/missing", json=missing_payload(), headers=fam["headers"]); cid = r.json()["id"]
    r = fresh_client.put(f"/api/missing/{cid}", json={"city": "Mardan", "summary": "Moved city"}, headers=other["headers"])
    assert r.status_code == 403
    r = fresh_client.put(f"/api/missing/{cid}", json={"city": "Mardan", "summary": "Moved city"}, headers=fam["headers"])
    assert r.status_code == 200 and r.json()["city"] == "Mardan"
    r = fresh_client.post(f"/api/missing/{cid}/request-closure", json={"reason": "Found safely"}, headers=fam["headers"])
    assert r.status_code == 200 and r.json()["closure_requested"] is True

def test_validation_errors(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    assert fresh_client.post("/api/missing", json=missing_payload(full_name=""), headers=fam["headers"]).status_code == 422
    assert fresh_client.post("/api/missing", json=missing_payload(estimated_age=200), headers=fam["headers"]).status_code == 422
    assert fresh_client.post("/api/missing", json=missing_payload(event_date="2999-01-01"), headers=fam["headers"]).status_code == 422
    assert fresh_client.post("/api/missing", json=missing_payload(consent_given=False), headers=fam["headers"]).status_code == 422
    assert fresh_client.post("/api/missing", json=missing_payload(field_status={"full_name": "maybe"}), headers=fam["headers"]).status_code == 422

def test_search_filters(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    fresh_client.post("/api/missing", json=missing_payload(full_name="Usman Ghani", father_name="Rashid Ghani", city="Quetta", district="Quetta", province="Balochistan", estimated_age=44), headers=fam["headers"])
    fresh_client.post("/api/missing", json=missing_payload(full_name="Bilal Ahmed", father_name="Khalid Ahmed", city="Lahore", district="Lahore", province="Punjab", estimated_age=30), headers=fam["headers"])
    r = fresh_client.get("/api/search/missing", params={"name": "عثمان"}).json()
    assert r["total"] == 1 and r["items"][0]["full_name"] == "Usman Ghani"
    r = fresh_client.get("/api/search/missing", params={"city": "Quetta"}).json(); assert r["total"] == 1
    r = fresh_client.get("/api/search/missing", params={"age_min": 40, "age_max": 50}).json(); assert r["total"] == 1
    r = fresh_client.get("/api/search/missing", params={"father_name": "Rashid"}).json(); assert r["total"] == 1
    assert "03001234567" not in str(r)

def test_finder_cannot_submit_missing(fresh_client):
    finder = register(fresh_client, role="citizen_finder")
    assert fresh_client.post("/api/missing", json=missing_payload(), headers=finder["headers"]).status_code == 403
