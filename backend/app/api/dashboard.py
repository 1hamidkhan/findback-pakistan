"""Phase 6/8: real DB-driven statistics (Section 21). Zeros when empty; never hardcoded."""
from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models.models import MissingCase, FoundCase, PossibleMatch, ContactNumber, Organization
from ..core.deps import require_admin, get_current_user, user_organization_ids

router = APIRouter(prefix="/api", tags=["dashboard"])

def _province_series(rows):
    c = Counter((r.province or "Unknown") for r in rows)
    return [{"province": k, "count": v} for k, v in sorted(c.items())]

def _monthly_series(rows):
    c = Counter()
    for r in rows:
        d = r.event_date or (r.created_at.date() if r.created_at else None)
        if d: c[f"{d.year:04d}-{d.month:02d}"] += 1
    return [{"month": k, "count": v} for k, v in sorted(c.items())]

def _status_series(rows, attr="status"):
    c = Counter(getattr(r, attr) for r in rows)
    return [{"status": k, "count": v} for k, v in sorted(c.items())]

@router.get("/dashboard/statistics")
def statistics(admin=Depends(require_admin), db: Session = Depends(get_db)):
    missing = db.query(MissingCase).filter_by(is_deleted=False).all()
    found = db.query(FoundCase).filter_by(is_deleted=False).all()
    matches = db.query(PossibleMatch).all()
    contacts = db.query(ContactNumber).all()
    matched_missing_ids = {m.missing_case_id for m in matches}
    matched_found_ids = {m.found_case_id for m in matches}
    cases_without = sum(1 for c in missing if c.id not in matched_missing_ids) + sum(1 for c in found if c.id not in matched_found_ids)
    return {
        "total_missing_reports": len(missing),
        "total_found_reports": len(found),
        "active_missing_cases": sum(1 for c in missing if c.status == "active"),
        "active_found_cases": sum(1 for c in found if c.status == "active"),
        "total_possible_matches": len(matches),
        "pending_match_reviews": sum(1 for m in matches if m.status in ("New Candidate", "Pending Admin Review", "Under Review")),
        "verified_matches": sum(1 for m in matches if m.status == "Verified by Authorized Reviewer"),
        "rejected_matches": sum(1 for m in matches if m.status == "Rejected"),
        "cases_without_matches": cases_without,
        "pending_mobile_verifications": sum(1 for c in contacts if c.verification_status in ("Pending", "Under Review")),
        "verified_mobile_numbers": sum(1 for c in contacts if c.verification_status == "Verified"),
        "registered_organizations": db.query(Organization).filter_by(is_deleted=False).count(),
        "charts": {
            "missing_by_province": _province_series(missing),
            "found_by_province": _province_series(found),
            "monthly_missing": _monthly_series(missing),
            "monthly_found": _monthly_series(found),
            "match_status_distribution": _status_series(matches),
            "case_status_distribution": _status_series(missing + found),
        },
    }

@router.get("/public/statistics")
def public_statistics(db: Session = Depends(get_db)):
    """Public-safe aggregate counts only (no personal data). Real DB queries."""
    missing = db.query(MissingCase).filter_by(is_deleted=False).all()
    found = db.query(FoundCase).filter_by(is_deleted=False).all()
    matches = db.query(PossibleMatch).all()
    return {
        "total_missing_reports": len(missing), "total_found_reports": len(found),
        "active_missing_cases": sum(1 for c in missing if c.status == "active"),
        "active_found_cases": sum(1 for c in found if c.status == "active"),
        "verified_matches": sum(1 for m in matches if m.status == "Verified by Authorized Reviewer"),
        "charts": {"missing_by_province": _province_series(missing), "found_by_province": _province_series(found),
                   "monthly_missing": _monthly_series(missing), "monthly_found": _monthly_series(found)},
    }

@router.get("/organizations/me/analytics")
def org_analytics(user=Depends(get_current_user), db: Session = Depends(get_db)):
    org_ids = user_organization_ids(db, user)
    if not org_ids:
        return {"organization_ids": [], "missing_reports": 0, "found_reports": 0, "possible_matches": 0,
                "active_cases": 0, "message": "No approved organization membership found for this account."}
    missing = db.query(MissingCase).filter(MissingCase.organization_id.in_(org_ids), MissingCase.is_deleted.is_(False)).all()
    found = db.query(FoundCase).filter(FoundCase.finder_organization_id.in_(org_ids), FoundCase.is_deleted.is_(False)).all()
    mids = {c.id for c in missing}; fids = {c.id for c in found}
    matches = [m for m in db.query(PossibleMatch).all() if m.missing_case_id in mids or m.found_case_id in fids]
    return {"organization_ids": [str(x) for x in org_ids], "missing_reports": len(missing), "found_reports": len(found),
            "possible_matches": len(matches), "active_cases": sum(1 for c in missing + found if c.status == "active"),
            "charts": {"case_status_distribution": _status_series(missing + found),
                       "match_status_distribution": _status_series(matches)}}
