from conftest import register, make_admin
from app.main import app

def test_manual_verification_flow(fresh_client):
    admin = make_admin(fresh_client)
    u = register(fresh_client)
    r = fresh_client.post("/api/contacts", json={"value": "03005556667", "contact_type": "primary_mobile", "is_primary": True}, headers=u["headers"])
    assert r.status_code == 201 and r.json()["verification_status"] == "Pending"
    cid = r.json()["id"]
    queue = fresh_client.get("/api/admin/contact-verifications", headers=admin["headers"]).json()
    item = [i for i in queue["items"] if i["contact_number_id"] == cid]
    assert item and item[0]["contact"]["value"] == "***667"  # masked in list
    vid = item[0]["id"]
    detail = fresh_client.get(f"/api/admin/contact-verifications/{vid}", headers=admin["headers"]).json()
    assert detail["contact"]["value"] == "03005556667"  # full only in admin detail
    r = fresh_client.post(f"/api/admin/contact-verifications/{vid}/review", json={"action": "approve", "notes": "Spoke to owner"}, headers=admin["headers"])
    assert r.json()["status"] == "Verified"
    mine = fresh_client.get("/api/contacts/me", headers=u["headers"]).json()
    assert mine["items"][0]["verification_status"] == "Verified"

def test_reject_and_reverification(fresh_client):
    admin = make_admin(fresh_client)
    u = register(fresh_client)
    r = fresh_client.post("/api/contacts", json={"value": "03007778889"}, headers=u["headers"]); cid = r.json()["id"]
    queue = fresh_client.get("/api/admin/contact-verifications", headers=admin["headers"]).json()
    vid = [i for i in queue["items"] if i["contact_number_id"] == cid][0]["id"]
    r = fresh_client.post(f"/api/admin/contact-verifications/{vid}/review", json={"action": "reject", "notes": "Number unreachable"}, headers=admin["headers"])
    assert r.json()["status"] == "Rejected"
    r = fresh_client.post(f"/api/contacts/{cid}/request-manual-verification", headers=u["headers"])
    assert r.json()["verification_status"] == "Pending"
    queue = fresh_client.get("/api/admin/contact-verifications", headers=admin["headers"]).json()
    vid2 = [i for i in queue["items"] if i["contact_number_id"] == cid][0]["id"]
    r = fresh_client.post(f"/api/admin/contact-verifications/{vid2}/review", json={"action": "request_reverification"}, headers=admin["headers"])
    assert r.json()["status"] == "Reverification Required"

def test_non_admin_cannot_verify_and_no_otp(fresh_client):
    u = register(fresh_client)
    assert fresh_client.get("/api/admin/contact-verifications", headers=u["headers"]).status_code == 403
    paths = [r.path.lower() for r in app.routes]
    assert not any("otp" in p or "sms" in p for p in paths)
