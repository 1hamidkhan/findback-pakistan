"""Phase 7 manual contact verification. NO OTP/SMS anywhere (Section 17)."""
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models.models import ContactNumber, AdminVerification, VerificationLog
from ..schemas.schemas import ContactIn, VerificationReviewIn
from ..core.deps import get_current_user, require_admin
from ..core.security import decrypt_value
from ..services.contacts import create_contact, serialize_contact
from ..services.audit import audit, notify, notify_admins

router = APIRouter(prefix="/api", tags=["contacts"])

@router.post("/contacts", status_code=201)
def add_contact(body: ContactIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    c = create_contact(db, value=body.value, contact_type=body.contact_type, user_id=user.id, is_primary=body.is_primary)
    audit(db, user.id, "contact_added", "contact_number", c.id, "Pending manual verification")
    notify_admins(db, "Mobile verification pending", f"A new contact number ({c.masked_value}) awaits manual verification.", "contact_number", c.id)
    db.commit(); db.refresh(c)
    return serialize_contact(c, reveal=True)

@router.get("/contacts/me")
def my_contacts(user=Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(ContactNumber).filter_by(user_id=user.id).order_by(ContactNumber.created_at.desc()).all()
    return {"items": [serialize_contact(c, reveal=True) for c in rows]}

@router.post("/contacts/{contact_id}/request-manual-verification")
def request_verification(contact_id: uuid.UUID, user=Depends(get_current_user), db: Session = Depends(get_db)):
    c = db.get(ContactNumber, contact_id)
    if not c: raise HTTPException(status_code=404, detail="Contact not found")
    if c.user_id != user.id and user.role != "admin_verifier":
        raise HTTPException(status_code=403, detail="You cannot request verification for this contact")
    c.verification_status = "Pending"
    av = AdminVerification(contact_number_id=c.id, status="Pending", notes="Manual verification requested by owner")
    db.add(av); db.flush()
    db.add(VerificationLog(admin_verification_id=av.id, actor_id=user.id, action="verification_requested", detail="Owner requested manual admin verification"))
    notify_admins(db, "Mobile verification requested", f"Manual verification requested for {c.masked_value}.", "contact_number", c.id)
    db.commit()
    return serialize_contact(c, reveal=True)

@router.get("/admin/contact-verifications")
def verification_queue(admin=Depends(require_admin), db: Session = Depends(get_db)):
    rows = (db.query(AdminVerification).filter(AdminVerification.status.in_(("Pending", "Under Review", "Reverification Required")))
            .order_by(AdminVerification.created_at).all())
    items = []
    for av in rows:
        c = db.get(ContactNumber, av.contact_number_id)
        items.append({"id": str(av.id), "contact_number_id": str(av.contact_number_id), "status": av.status,
                      "notes": av.notes, "created_at": av.created_at.isoformat(),
                      "contact": serialize_contact(c) if c else None})  # masked in list
    return {"items": items, "count": len(items)}

@router.get("/admin/contact-verifications/{verification_id}")
def verification_detail(verification_id: uuid.UUID, admin=Depends(require_admin), db: Session = Depends(get_db)):
    av = db.get(AdminVerification, verification_id)
    if not av: raise HTTPException(status_code=404, detail="Verification not found")
    c = db.get(ContactNumber, av.contact_number_id)
    logs = db.query(VerificationLog).filter_by(admin_verification_id=av.id).order_by(VerificationLog.created_at).all()
    return {"id": str(av.id), "status": av.status, "notes": av.notes,
            "verified_at": av.verified_at.isoformat() if av.verified_at else None,
            "contact": serialize_contact(c, reveal=True) if c else None,  # full value only in admin review detail
            "history": [{"action": l.action, "detail": l.detail, "created_at": l.created_at.isoformat()} for l in logs]}

@router.post("/admin/contact-verifications/{verification_id}/review")
def verification_review(verification_id: uuid.UUID, body: VerificationReviewIn, admin=Depends(require_admin), db: Session = Depends(get_db)):
    av = db.get(AdminVerification, verification_id)
    if not av: raise HTTPException(status_code=404, detail="Verification not found")
    c = db.get(ContactNumber, av.contact_number_id)
    status_map = {"start_review": "Under Review", "approve": "Verified", "reject": "Rejected", "request_reverification": "Reverification Required"}
    av.status = status_map[body.action]; av.verifier_id = admin.id; av.notes = body.notes
    if body.action == "approve": av.verified_at = datetime.now(timezone.utc)
    if c: c.verification_status = av.status
    db.add(VerificationLog(admin_verification_id=av.id, actor_id=admin.id, action=f"admin_{body.action}", detail=body.notes or ""))
    audit(db, admin.id, f"contact_verification_{body.action}", "admin_verification", av.id, body.notes or "")
    if c and c.user_id:
        notify(db, c.user_id, "Mobile verification completed" if body.action == "approve" else "Mobile verification updated",
               f"Your contact number {c.masked_value} verification status is now '{av.status}'. A verified number is not proof of identity.", "contact_number", c.id)
    db.commit()
    return {"id": str(av.id), "status": av.status, "contact": serialize_contact(c, reveal=True) if c else None}
