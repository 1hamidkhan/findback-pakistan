from conftest import register, make_admin, missing_payload, found_payload
from app.database.session import SessionLocal
from app.models.models import AuditLog, MatchReview

def _make_match(client):
    import uuid
    tag = uuid.uuid4().hex[:6]
    fam = register(client, role="family_guardian")
    finder = register(client, role="citizen_finder")
    client.post("/api/missing", json=missing_payload(full_name=f"Admin Test {tag}", father_name=f"Admin Father {tag}", city="Charsadda", district="Charsadda"), headers=fam["headers"])
    r = client.post("/api/found", json=found_payload(full_name=f"Admin Test {tag}", father_name=f"Admin Father {tag}", city="Charsadda", district="Charsadda"), headers=finder["headers"])
    assert r.json()["count"] >= 1
    return fam, finder, r.json()["matches"][0]["id"]

def test_admin_approve_flow(fresh_client):
    admin = make_admin(fresh_client)
    fam, finder, mid = _make_match(fresh_client)
    r = fresh_client.post(f"/api/matching/{mid}/review", json={"action": "start_review", "notes": "Checking"}, headers=admin["headers"])
    assert r.json()["status"] == "Under Review"
    r = fresh_client.post(f"/api/matching/{mid}/review", json={"action": "approve", "notes": "Verified with family"}, headers=admin["headers"])
    assert r.json()["status"] == "Verified by Authorized Reviewer"
    detail = fresh_client.get(f"/api/matching/{mid}", headers=admin["headers"]).json()
    assert detail["missing_case"]["status"] == "matched"
    assert len(detail["reviews"]) == 2
    db = SessionLocal()
    assert db.query(AuditLog).filter_by(action="match_approve").count() >= 1
    db.close()

def test_citizen_cannot_review(fresh_client):
    fam, finder, mid = _make_match(fresh_client)
    assert fresh_client.post(f"/api/matching/{mid}/review", json={"action": "approve"}, headers=fam["headers"]).status_code == 403
    assert fresh_client.post(f"/api/matching/{mid}/review", json={"action": "approve"}, headers=finder["headers"]).status_code == 403

def test_request_info_and_reject(fresh_client):
    admin = make_admin(fresh_client)
    fam, finder, mid = _make_match(fresh_client)
    r = fresh_client.post(f"/api/matching/{mid}/review", json={"action": "request_info", "notes": "Need clothing detail"}, headers=admin["headers"])
    assert r.json()["status"] == "More Information Required"
    notes = fresh_client.get("/api/notifications", headers=fam["headers"]).json()
    assert any("information" in n["title"].lower() for n in notes["items"])
    r = fresh_client.post(f"/api/matching/{mid}/review", json={"action": "reject", "notes": "Not same person"}, headers=admin["headers"])
    assert r.json()["status"] == "Rejected"

def test_dashboard_statistics_real(fresh_client):
    admin = make_admin(fresh_client)
    before = fresh_client.get("/api/dashboard/statistics", headers=admin["headers"]).json()
    fam = register(fresh_client, role="family_guardian")
    fresh_client.post("/api/missing", json=missing_payload(full_name="Stats Boy", father_name="Stats Father", city="Nowshera", district="Nowshera"), headers=fam["headers"])
    after = fresh_client.get("/api/dashboard/statistics", headers=admin["headers"]).json()
    assert after["total_missing_reports"] == before["total_missing_reports"] + 1
    assert "missing_by_province" in after["charts"] and "match_status_distribution" in after["charts"]
    assert fresh_client.get("/api/dashboard/statistics", headers=fam["headers"]).status_code == 403

def test_match_detail_privacy(fresh_client):
    admin = make_admin(fresh_client)
    fam, finder, mid = _make_match(fresh_client)
    other = register(fresh_client, role="citizen_finder")
    assert fresh_client.get(f"/api/matching/{mid}", headers=other["headers"]).status_code == 403
    detail = fresh_client.get(f"/api/matching/{mid}", headers=fam["headers"]).json()
    # family sees own case contacts but NOT the finder's contacts
    assert "03009876543" not in str(detail["found_case"])
    admin_detail = fresh_client.get(f"/api/matching/{mid}", headers=admin["headers"]).json()
    assert "03009876543" in str(admin_detail["found_case"])
