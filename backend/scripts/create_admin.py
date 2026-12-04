"""Create the first administrator (admin_verifier). No hardcoded password.

Usage (Windows PowerShell, from backend/ with venv active):
  $env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="choose-a-strong-password"; $env:ADMIN_NAME="Platform Admin"
  python scripts/create_admin.py
Or pass args: python scripts/create_admin.py --email ... --password ... --name "..."
"""
import argparse, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.database.session import SessionLocal, Base, engine
from app.models.models import User
from app.core.security import hash_password
from app.services.audit import audit
from app import models  # noqa

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--email", default=os.getenv("ADMIN_EMAIL", ""))
    p.add_argument("--password", default=os.getenv("ADMIN_PASSWORD", ""))
    p.add_argument("--name", default=os.getenv("ADMIN_NAME", "Platform Admin"))
    a = p.parse_args()
    if not a.email or not a.password:
        print("ERROR: provide --email/--password or ADMIN_EMAIL/ADMIN_PASSWORD env vars"); raise SystemExit(2)
    if len(a.password) < 8:
        print("ERROR: password must be at least 8 characters"); raise SystemExit(2)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    existing = db.query(User).filter_by(email=a.email.lower()).first()
    if existing:
        existing.role = "admin_verifier"; existing.is_active = True
        existing.password_hash = hash_password(a.password)
        audit(db, existing.id, "admin_promoted_via_cli", "user", existing.id, "")
        db.commit(); print(f"Existing user promoted to admin_verifier: {a.email}"); return
    u = User(full_name=a.name, email=a.email.lower(), password_hash=hash_password(a.password), role="admin_verifier", is_active=True)
    db.add(u); db.flush()
    audit(db, u.id, "admin_created_via_cli", "user", u.id, "")
    db.commit(); print(f"Admin created: {a.email} (id={u.id})")

if __name__ == "__main__":
    main()
