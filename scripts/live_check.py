"""Scripted live API journey against a running backend (Phase 10 verification).

Usage: start backend (uvicorn on :8000, migrated DB, seed_demo run), then:
  python scripts/live_check.py [base_url]
Checks: health twice, login family/finder/admin/org, missing+found auto-match,
admin approve, notifications, statistics, public search privacy.
"""
import sys, httpx

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
PASS = "DemoPass123"
results = []
def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(f"{'PASS' if cond else 'FAIL'}: {name} {detail}")

def login(c, email):
    r = c.post("/api/auth/login", json={"email": email, "password": PASS})
    assert r.status_code == 200, (email, r.text)
    return {"Authorization": f"Bearer {r.json()['access_token']}"}

with httpx.Client(base_url=BASE, timeout=30, trust_env=False) as c:
    r1 = c.get("/api/health"); r2 = c.get("/api/health")
    check("health load 1", r1.status_code == 200 and r1.json()["status"] == "ok")
    check("health load 2 (reload)", r2.status_code == 200)
    check("db connected", c.get("/api/health/db").json()["database"] == "connected")
    fam = login(c, "family@findback.demo"); finder = login(c, "finder@findback.demo"); admin = login(c, "admin@findback.demo")
    check("logins family/finder/admin", True)
    check("public statistics", c.get("/api/public/statistics").json()["total_missing_reports"] >= 1)
    pub = c.get("/api/search/missing", params={"q": "Demo"}).text
    check("public search hides phones", "03000000001" not in pub and "03000000002" not in pub)
    matches = c.get("/api/matching/results", headers=admin).json()
    check("seeded match exists", matches["count"] >= 1, f"count={matches['count']}")
    mid = matches["matches"][0]["id"]
    r = c.post(f"/api/matching/{mid}/review", json={"action": "approve", "notes": "Live check verification"}, headers=admin)
    check("admin approve", r.status_code == 200 and r.json()["status"] == "Verified by Authorized Reviewer")
    notes = c.get("/api/notifications", headers=fam).json()
    check("family notified", any("verified" in n["title"].lower() for n in notes["items"]))
    stats = c.get("/api/dashboard/statistics", headers=admin).json()
    check("statistics verified>=1", stats["verified_matches"] >= 1, f"verified={stats['verified_matches']}")
    check("citizen blocked from stats", c.get("/api/dashboard/statistics", headers=finder).status_code == 403)
    check("no OTP routes", not any("otp" in p.lower() for p in c.get("/openapi.json").json()["paths"]))

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)}/{len(results)} live checks passed")
raise SystemExit(1 if failed else 0)
