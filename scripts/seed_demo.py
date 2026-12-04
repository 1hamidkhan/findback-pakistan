"""Seed SYNTHETIC demo data (Phase 10). Refuses to run in production.

Run from backend/ (venv active, DB migrated):
  python ../scripts/seed_demo.py
Creates: admin, family, finder, approved organization, one matching
missing/found pair (synthetic names), and runs matching. Demo passwords are
printed once and must be changed before any real use.
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
from app.core.config import settings

if settings.app_env == "production":
    print("Refusing to seed demo data when APP_ENV=production"); raise SystemExit(2)

from app.database.session import SessionLocal, Base, engine
from app.models.models import User, Organization, OrganizationMember
from app.core.security import hash_password
from app import models  # noqa
from datetime import date

DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "DemoPass123")

def get_or_create_user(db, email, name, role):
    u = db.query(User).filter_by(email=email).first()
    if u: return u
    u = User(full_name=name, email=email, password_hash=hash_password(DEMO_PASSWORD), role=role, is_active=True)
    db.add(u); db.flush(); return u

def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    admin = get_or_create_user(db, "admin@findback.demo", "Demo Admin", "admin_verifier")
    family = get_or_create_user(db, "family@findback.demo", "Demo Family", "family_guardian")
    finder = get_or_create_user(db, "finder@findback.demo", "Demo Finder", "citizen_finder")
    org_user = get_or_create_user(db, "hospital@findback.demo", "Demo Hospital Staff", "organization")
    org = db.query(Organization).filter_by(name="Demo Hospital Peshawar").first()
    if not org:
        org = Organization(name="Demo Hospital Peshawar", org_type="hospital", approval_status="approved",
                           city="Peshawar", province="Khyber Pakhtunkhwa", created_by=org_user.id)
        db.add(org); db.flush()
        db.add(OrganizationMember(organization_id=org.id, user_id=org_user.id, member_role="org_admin", is_approved=True))
    db.commit()

    from app.schemas.schemas import MissingIn, FoundIn
    from app.api.cases import _create_case
    from app.models.models import MissingCase
    existing = db.query(MissingCase).filter_by(full_name="Demo Ahmad Khan").first()
    if existing:
        print("Demo cases already exist; skipping case creation.")
    else:
        m = _create_case(db, family, "missing", MissingIn(
            full_name="Demo Ahmad Khan", father_name="Demo Muhammad Khan", gender="male", estimated_age=12,
            clothing="blue shirt black trousers", description="synthetic demo child slim build",
            province="Khyber Pakhtunkhwa", district="Peshawar", city="Peshawar", town="Hayatabad",
            event_date=date(2026, 11, 1), reporter_name="Demo Father", reporter_relationship="father",
            contacts=[{"value": "03000000001", "contact_type": "primary_mobile", "is_primary": True}],
            consent_given=True, accuracy_declaration=True))
        f = _create_case(db, finder, "found", FoundIn(
            full_name="Demo Ahmed Khan", father_name="Demo Mohammad Khan", gender="male", estimated_age=13,
            clothing="blue shirt black trousers", description="synthetic demo child slim build",
            province="Khyber Pakhtunkhwa", district="Peshawar", city="Peshawar", town="Hayatabad",
            event_date=date(2026, 11, 3), finder_type="Hospital", current_safety_status="Safe",
            general_care_location="Peshawar (general area)",
            contacts=[{"value": "03000000002", "contact_type": "primary_mobile", "is_primary": True}],
            consent_given=True, accuracy_declaration=True))
        print(f"Missing case: {m['case_id']} | Found case: {f['case_id']} | Matches: {f['count']}")
    print("Demo logins (synthetic, change before real use):")
    for email in ("admin@findback.demo", "family@findback.demo", "finder@findback.demo", "hospital@findback.demo"):
        print(f"  {email} / {DEMO_PASSWORD}")
    db.close()

if __name__ == "__main__":
    main()
