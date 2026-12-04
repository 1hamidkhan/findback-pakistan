import io
from conftest import register, make_admin, missing_payload, found_payload
from app.matching.evaluation import generate_pairs, evaluate, performance_check

PNG_1PX = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000000020001e221bc330000000049454e44ae426082")

def test_rate_limit_429(fresh_client):
    fresh_client.app.state.rate_limit_auth = 3
    try:
        codes = []
        for _ in range(8):
            r = fresh_client.post("/api/auth/login", json={"email": "nobody@test.pk", "password": "whatever123"})
            codes.append(r.status_code)
        assert 429 in codes, codes
    finally:
        fresh_client.app.state.rate_limit_auth = 1000

def test_sql_injection_search_safe(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    fresh_client.post("/api/missing", json=missing_payload(full_name="Inject Test", father_name="Inject Father", city="Tank", district="Tank"), headers=fam["headers"])
    r = fresh_client.get("/api/search/missing", params={"q": "'; DROP TABLE users; --"})
    assert r.status_code == 200
    r = fresh_client.get("/api/auth/me", headers=fam["headers"]); assert r.status_code == 200  # users table intact

def test_photo_upload_validation_and_privacy(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    other = register(fresh_client)
    r = fresh_client.post("/api/missing", json=missing_payload(full_name="Photo Kid", father_name="Photo Father", city="Lakki", district="Lakki"), headers=fam["headers"])
    cid = r.json()["id"]
    bad = fresh_client.post(f"/api/cases/missing/{cid}/photos", files={"file": ("evil.txt", io.BytesIO(b"not an image"), "text/plain")}, headers=fam["headers"])
    assert bad.status_code == 415
    big = fresh_client.post(f"/api/cases/missing/{cid}/photos", files={"file": ("big.png", io.BytesIO(PNG_1PX + b"\x00" * (5 * 1024 * 1024)), "image/png")}, headers=fam["headers"])
    assert big.status_code == 413
    ok = fresh_client.post(f"/api/cases/missing/{cid}/photos", files={"file": ("kid.png", io.BytesIO(PNG_1PX), "image/png")}, headers=fam["headers"])
    assert ok.status_code == 201, ok.text
    pid = ok.json()["id"]
    assert fresh_client.get(f"/api/photos/{pid}/download", headers=other["headers"]).status_code == 403
    dl = fresh_client.get(f"/api/photos/{pid}/download", headers=fam["headers"])
    assert dl.status_code == 200 and dl.content == PNG_1PX

def test_no_contact_exposure_anywhere_public(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    finder = register(fresh_client, role="citizen_finder")
    fresh_client.post("/api/missing", json=missing_payload(full_name="Exposure Kid", father_name="Exposure Father", city="Karak", district="Karak"), headers=fam["headers"])
    fresh_client.post("/api/found", json=found_payload(full_name="Exposure Kid", father_name="Exposure Father", city="Karak", district="Karak"), headers=finder["headers"])
    for url in ("/api/missing", "/api/found", "/api/search/missing?q=Exposure", "/api/search/found?q=Exposure"):
        body = fresh_client.get(url).text
        assert "03001234567" not in body and "03009876543" not in body, url

def test_security_headers_and_clean_errors(fresh_client):
    r = fresh_client.get("/api/health")
    assert r.headers.get("x-content-type-options") == "nosniff"
    r = fresh_client.get("/api/missing/00000000-0000-0000-0000-000000000000")
    assert r.status_code == 404 and "Traceback" not in r.text

def test_cross_user_case_access(fresh_client):
    fam = register(fresh_client, role="family_guardian")
    other = register(fresh_client, role="family_guardian")
    r = fresh_client.post("/api/missing", json=missing_payload(full_name="Cross Kid", father_name="Cross Father", city="Hangu", district="Hangu"), headers=fam["headers"])
    cid = r.json()["id"]
    assert fresh_client.put(f"/api/missing/{cid}", json={"city": "X"}, headers=other["headers"]).status_code == 403
    assert fresh_client.post(f"/api/missing/{cid}/request-closure", json={"reason": "not mine"}, headers=other["headers"]).status_code == 403

def test_evaluation_metrics_actual():
    pairs = generate_pairs()
    assert len(pairs) == 360 and sum(p["label"] for p in pairs) == 120
    res = evaluate(pairs)
    assert res["weighted_at_50"]["recall"] > res["exact_baseline"]["recall"]
    assert res["weighted_best"]["f1"] >= res["weighted_at_50"]["f1"]
    cm = res["weighted_at_50"]["confusion_matrix"]
    assert sum(sum(row) for row in cm) == 360
    # deterministic generation
    assert generate_pairs()[0]["label"] == pairs[0]["label"]

def test_performance_200x200():
    perf = performance_check(200)
    assert perf["pairs_compared"] == 40000
    assert perf["seconds"] < 120, perf
    print(f"200x200 matching seconds: {perf['seconds']}")
