"""Contact numbers: encrypted at rest, masked in lists, manual verification only (Phase 7). No OTP."""
from sqlalchemy.orm import Session
from ..models.models import ContactNumber, AdminVerification, VerificationLog
from ..core.security import encrypt_value, decrypt_value, mask_value

def create_contact(db: Session, *, value: str, contact_type: str, user_id=None, missing_case_id=None, found_case_id=None, is_primary=False) -> ContactNumber:
    c = ContactNumber(user_id=user_id, missing_case_id=missing_case_id, found_case_id=found_case_id,
                      contact_type=contact_type, value=encrypt_value(value.strip()),
                      masked_value=mask_value(value), verification_status="Pending", is_primary=is_primary)
    db.add(c); db.flush()
    av = AdminVerification(contact_number_id=c.id, status="Pending", notes="Awaiting manual administrator verification")
    db.add(av); db.flush()
    db.add(VerificationLog(admin_verification_id=av.id, actor_id=user_id, action="verification_requested",
                           detail="Contact saved with Pending status for manual admin verification. No OTP is used."))
    return c

def serialize_contact(c: ContactNumber, *, reveal: bool = False) -> dict:
    return {
        "id": str(c.id), "contact_type": c.contact_type,
        "value": decrypt_value(c.value) if reveal else (c.masked_value or "***"),
        "masked_value": c.masked_value, "verification_status": c.verification_status,
        "is_primary": c.is_primary, "missing_case_id": str(c.missing_case_id) if c.missing_case_id else None,
        "found_case_id": str(c.found_case_id) if c.found_case_id else None,
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }

def contacts_for_case(db: Session, *, missing_case_id=None, found_case_id=None, reveal=False) -> list:
    q = db.query(ContactNumber)
    if missing_case_id: q = q.filter_by(missing_case_id=missing_case_id)
    if found_case_id: q = q.filter_by(found_case_id=found_case_id)
    return [serialize_contact(c, reveal=reveal) for c in q.order_by(ContactNumber.created_at).all()]
