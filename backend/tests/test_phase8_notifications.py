from conftest import register, make_admin, missing_payload, found_payload

def test_notifications_lifecycle(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    finder = register(fresh_client, role="citizen_finder")
    fresh_client.post("/api/missing", json=missing_payload(full_name="Notify Boy", father_name="Notify Father", city="Haripur", district="Haripur"), headers=fam["headers"])
    notes = fresh_client.get("/api/notifications", headers=fam["headers"]).json()
    assert any(n["title"] == "Report submitted" for n in notes["items"])
    fresh_client.post("/api/found", json=found_payload(full_name="Notify Boy", father_name="Notify Father", city="Haripur", district="Haripur"), headers=finder["headers"])
    notes = fresh_client.get("/api/notifications", headers=fam["headers"]).json()
    assert any(n["title"] == "Possible match generated" for n in notes["items"])
    count = fresh_client.get("/api/notifications/unread-count", headers=fam["headers"]).json()["unread_count"]
    assert count >= 2
    nid = notes["items"][0]["id"]
    r = fresh_client.patch(f"/api/notifications/{nid}/read", headers=fam["headers"])
    assert r.json()["status"] == "read"
    r = fresh_client.patch("/api/notifications/read-all", headers=fam["headers"])
    assert r.json()["unread_count"] == 0

def test_notifications_isolation(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    other = register(fresh_client)
    fresh_client.post("/api/missing", json=missing_payload(full_name="Iso Boy", father_name="Iso Father", city="Mansehra", district="Mansehra"), headers=fam["headers"])
    notes = fresh_client.get("/api/notifications", headers=fam["headers"]).json()
    nid = notes["items"][0]["id"]
    assert fresh_client.patch(f"/api/notifications/{nid}/read", headers=other["headers"]).status_code == 404
    assert fresh_client.get("/api/notifications/unread-count", headers=other["headers"]).json()["unread_count"] == 0

def test_org_analytics(fresh_client):
    admin = make_admin(fresh_client)
    org_user = register(fresh_client, role="organization", organization_name="Analytics Shelter", organization_type="shelter")
    org_id = org_user["raw"]["organization"]["id"]
    fresh_client.post(f"/api/admin/organizations/{org_id}/decision", json={"decision": "approve"}, headers=admin["headers"])
    fresh_client.post("/api/found", json=found_payload(full_name="Org Found Kid", father_name="Org Father", city="Dir", district="Dir"), headers=org_user["headers"])
    r = fresh_client.get("/api/organizations/me/analytics", headers=org_user["headers"]).json()
    assert r["found_reports"] == 1 and r["active_cases"] >= 1
