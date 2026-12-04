import re
from conftest import register, found_payload

def test_create_found_unknown_name(fresh_client):
    finder = register(fresh_client, role="citizen_finder")
    payload = found_payload(full_name=None, father_name=None, field_status={"full_name": "unknown", "father_name": "unknown"})
    r = fresh_client.post("/api/found", json=payload, headers=finder["headers"])
    assert r.status_code == 201, r.text
    assert re.match(r"^FB-F-\d{4}-\d{6}$", r.json()["case_id"])
    assert r.json()["full_name"] is None

def test_found_public_privacy(fresh_client):
    finder = register(fresh_client, role="citizen_finder")
    r = fresh_client.post("/api/found", json=found_payload(), headers=finder["headers"]); cid = r.json()["id"]
    pub = fresh_client.get(f"/api/found/{cid}").json()
    assert "03009876543" not in str(pub) and "contacts" not in pub
    assert pub["general_care_location"] == "Peshawar (general area)"
    own = fresh_client.get(f"/api/found/{cid}", headers=finder["headers"]).json()
    assert own["contacts"][0]["value"] == "03009876543"

def test_found_update_and_search(fresh_client):
    finder = register(fresh_client, role="citizen_finder")
    other = register(fresh_client, role="citizen_finder")
    r = fresh_client.post("/api/found", json=found_payload(), headers=finder["headers"]); cid = r.json()["id"]
    assert fresh_client.put(f"/api/found/{cid}", json={"city": "Swat"}, headers=other["headers"]).status_code == 403
    r = fresh_client.put(f"/api/found/{cid}", json={"city": "Swat", "summary": "Moved to shelter"}, headers=finder["headers"])
    assert r.status_code == 200 and r.json()["city"] == "Swat"
    r = fresh_client.get("/api/search/found", params={"q": "Ahmad"}).json()
    assert r["total"] >= 1
    r = fresh_client.get("/api/search/found", params={"gender": "female"}).json(); assert r["total"] == 0

def test_found_validation(fresh_client):
    finder = register(fresh_client, role="citizen_finder")
    assert fresh_client.post("/api/found", json=found_payload(accuracy_declaration=False), headers=finder["headers"]).status_code == 422
    assert fresh_client.post("/api/found", json=found_payload(gender="x"), headers=finder["headers"]).status_code == 422
