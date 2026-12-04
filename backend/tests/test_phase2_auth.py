from conftest import register, make_admin, uniq_email
from app.database.session import SessionLocal
from app.models.models import User

def test_register_login_me_logout(fresh_client):
    u = register(fresh_client, role="family_guardian")
    r = fresh_client.get("/api/auth/me", headers=u["headers"]); assert r.status_code == 200
    assert r.json()["email"] == u["email"] and r.json()["role"] == "family_guardian"
    r = fresh_client.post("/api/auth/logout", headers=u["headers"]); assert r.status_code == 200
    r = fresh_client.get("/api/auth/me", headers=u["headers"]); assert r.status_code == 401  # denylist works
    r = fresh_client.post("/api/auth/login", json={"email": u["email"], "password": u["password"]}); assert r.status_code == 200

def test_wrong_password_and_no_plaintext(fresh_client):
    u = register(fresh_client)
    r = fresh_client.post("/api/auth/login", json={"email": u["email"], "password": "wrong-password"}); assert r.status_code == 401
    db = SessionLocal(); row = db.query(User).filter_by(email=u["email"]).first(); db.close()
    assert row.password_hash != u["password"] and row.password_hash.startswith("$argon2")

def test_admin_cannot_self_register(fresh_client):
    r = fresh_client.post("/api/auth/register", json={"full_name": "Bad Admin", "email": uniq_email("bad"), "password": "Password123", "role": "admin_verifier"})
    assert r.status_code == 422

def test_suspended_user_blocked(fresh_client):
    admin = make_admin(fresh_client)
    u = register(fresh_client)
    uid = u["user"]["id"]
    r = fresh_client.patch(f"/api/admin/users/{uid}/suspend", headers=admin["headers"]); assert r.status_code == 200
    r = fresh_client.post("/api/auth/login", json={"email": u["email"], "password": u["password"]}); assert r.status_code == 403
    r = fresh_client.get("/api/auth/me", headers=u["headers"]); assert r.status_code == 403
    r = fresh_client.patch(f"/api/admin/users/{uid}/activate", headers=admin["headers"]); assert r.status_code == 200
    r = fresh_client.post("/api/auth/login", json={"email": u["email"], "password": u["password"]}); assert r.status_code == 200

def test_citizen_cannot_access_admin(fresh_client):
    u = register(fresh_client)
    assert fresh_client.get("/api/admin/users", headers=u["headers"]).status_code == 403
    assert fresh_client.get("/api/dashboard/statistics", headers=u["headers"]).status_code == 403
    assert fresh_client.get("/api/admin/users").status_code == 401

def test_password_reset_admin_issued_token(fresh_client):
    admin = make_admin(fresh_client)
    u = register(fresh_client)
    r = fresh_client.post("/api/auth/password-reset/request", json={"email": u["email"]}); assert r.status_code == 200
    assert "reset_token" not in r.json()  # token never leaked in generic response
    r = fresh_client.post("/api/admin/password-reset/issue", json={"user_id": u["user"]["id"]}, headers=admin["headers"])
    assert r.status_code == 200; token = r.json()["reset_token"]
    r = fresh_client.post("/api/auth/password-reset/confirm", json={"token": token, "new_password": "NewPassword123"}); assert r.status_code == 200
    r = fresh_client.post("/api/auth/login", json={"email": u["email"], "password": "NewPassword123"}); assert r.status_code == 200
    r = fresh_client.post("/api/auth/password-reset/confirm", json={"token": token, "new_password": "Another12345"}); assert r.status_code == 400  # single use

def test_organization_pending_then_approved(fresh_client):
    admin = make_admin(fresh_client)
    org_user = register(fresh_client, role="organization", organization_name="Test Hospital", organization_type="hospital")
    assert org_user["raw"]["organization"]["approval_status"] == "pending"
    # Pending org cannot submit institutional missing report
    from conftest import missing_payload
    r = fresh_client.post("/api/missing", json=missing_payload(), headers=org_user["headers"]); assert r.status_code == 403
    org_id = org_user["raw"]["organization"]["id"]
    r = fresh_client.post(f"/api/admin/organizations/{org_id}/decision", json={"decision": "approve"}, headers=admin["headers"]); assert r.status_code == 200
    r = fresh_client.post("/api/missing", json=missing_payload(), headers=org_user["headers"]); assert r.status_code == 201, r.text

def test_profile_update_and_role_promotion(fresh_client):
    admin = make_admin(fresh_client)
    u = register(fresh_client)
    r = fresh_client.patch("/api/auth/me", json={"full_name": "Updated Name", "preferred_language": "ur"}, headers=u["headers"])
    assert r.status_code == 200 and r.json()["full_name"] == "Updated Name"
    r = fresh_client.patch(f"/api/admin/users/{u['user']['id']}/role", json={"role": "family_guardian"}, headers=admin["headers"])
    assert r.status_code == 200 and r.json()["role"] == "family_guardian"
