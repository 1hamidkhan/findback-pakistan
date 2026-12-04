"""Public-safe serializers. Contact data and exact care locations NEVER appear publicly."""
from sqlalchemy.orm import Session
from .contacts import contacts_for_case

PUBLIC_CASE_FIELDS = ["case_id","full_name","father_name","mother_name","gender","estimated_age","date_of_birth","nationality",
    "marital_status","nicknames","height_cm","weight_kg","skin_tone","hair_colour","hair_description","eye_colour",
    "identifying_marks","clothing","other_physical","description","province","district","tehsil","city","town","village",
    "union_council","location_detail","circumstances","event_date","event_time","language","field_status","status",
    "closure_requested","created_at","updated_at"]
MISSING_PUBLIC_EXTRA = ["last_seen_location"]
FOUND_PUBLIC_EXTRA = ["finder_type","current_safety_status","care_arrangement","general_care_location"]
# Deliberately excluded publicly: reporter_name is shown as relationship only? Reporter name stays private.
PRIVATE_CASE_FIELDS = ["reporter_name","reporter_relationship","preferred_contact_method","additional_details","safety_info","created_by"]

def _val(v):
    if v is None: return None
    if hasattr(v, "isoformat"): return v.isoformat()
    return v

def serialize_case(db: Session, case, kind: str, *, viewer=None, reveal_contacts=False) -> dict:
    fields = PUBLIC_CASE_FIELDS + (MISSING_PUBLIC_EXTRA if kind == "missing" else FOUND_PUBLIC_EXTRA)
    out = {"id": str(case.id), "case_type": kind}
    for f in fields:
        out[f] = _val(getattr(case, f, None))
    out["is_deleted"] = case.is_deleted
    if reveal_contacts:
        for f in PRIVATE_CASE_FIELDS:
            out[f] = _val(getattr(case, f, None))
        out["contacts"] = contacts_for_case(db, missing_case_id=case.id if kind=="missing" else None,
                                           found_case_id=case.id if kind=="found" else None, reveal=True)
        if kind == "found":
            out["finder_organization_id"] = str(case.finder_organization_id) if case.finder_organization_id else None
            out["responsible_organization_id"] = str(case.responsible_organization_id) if case.responsible_organization_id else None
        else:
            out["organization_id"] = str(case.organization_id) if case.organization_id else None
    return out

def serialize_user(u, *, include_email=True) -> dict:
    out = {"id": str(u.id), "full_name": u.full_name, "role": u.role,
           "preferred_language": u.preferred_language, "is_active": u.is_active,
           "created_at": u.created_at.isoformat() if u.created_at else None}
    if include_email: out["email"] = u.email
    return out

def serialize_match(m, *, missing=None, found=None) -> dict:
    out = {"id": str(m.id), "missing_case_id": str(m.missing_case_id), "found_case_id": str(m.found_case_id),
           "final_score": round(m.final_score, 2), "per_field_scores": m.per_field_scores,
           "available_fields": m.available_fields, "missing_fields": m.missing_fields,
           "conflicting_fields": m.conflicting_fields, "algorithm_version": m.algorithm_version,
           "version": m.version, "status": m.status,
           "calculated_at": m.calculated_at.isoformat() if m.calculated_at else None}
    if missing is not None: out["missing_case_ref"] = missing.case_id
    if found is not None: out["found_case_ref"] = found.case_id
    return out

def serialize_notification(n) -> dict:
    return {"id": str(n.id), "title": n.title, "body": n.body, "status": n.status,
            "related_entity_type": n.related_entity_type, "related_entity_id": n.related_entity_id,
            "read_at": n.read_at.isoformat() if n.read_at else None,
            "created_at": n.created_at.isoformat() if n.created_at else None}
