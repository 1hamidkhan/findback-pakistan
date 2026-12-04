"""Phases 3-4: Missing & Found case systems + Section 18 search + photo storage.

Contacts go to contact_numbers (encrypted). Public responses never include
contact values, reporter name, or exact care locations. Creation/update runs
the Phase 5 matching engine automatically (both directions).
"""
import os, uuid
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models.models import MissingCase, FoundCase, ConsentRecord, CaseUpdate, CasePhoto
from ..schemas.schemas import MissingIn, FoundIn, CaseUpdateIn, ClosureRequestIn, CaseStatusIn
from ..core.deps import get_current_user, get_optional_user, require_admin, approved_organization_for, user_organization_ids
from ..core.config import settings
from ..matching.normalization import normalize_text
from ..services.case_id import generate_case_id
from ..services.contacts import create_contact
from ..services.audit import audit, notify, notify_admins
from ..services.serializers import serialize_case
from ..services.matching_service import run_for_missing, run_for_found, matches_payload

router = APIRouter(prefix="/api", tags=["cases"])
MODELS = {"missing": MissingCase, "found": FoundCase}
CASE_FIELDS = ["full_name","father_name","mother_name","gender","date_of_birth","nationality","marital_status","nicknames",
    "height_cm","weight_kg","skin_tone","hair_colour","hair_description","eye_colour","identifying_marks","clothing",
    "other_physical","description","province","district","tehsil","city","town","village","union_council",
    "location_detail","circumstances","event_date","event_time","reporter_name","reporter_relationship",
    "preferred_contact_method","additional_details","safety_info","language","field_status"]

def _apply_normalized(case):
    case.normalized_name = normalize_text(case.full_name) or None
    case.normalized_father_name = normalize_text(case.father_name) or None
    case.normalized_mother_name = normalize_text(case.mother_name) or None
    case.normalized_description = normalize_text(" ".join(x for x in [case.description, case.clothing, case.other_physical, case.identifying_marks] if x)) or None
    for f in ("province","district","tehsil","city","town","village"):
        setattr(case, f"normalized_{f}", normalize_text(getattr(case, f)) or None)

def _can_view_full(db, user, case, kind):
    if user is None: return False
    if user.role == "admin_verifier": return True
    if case.created_by == user.id: return True
    org_ids = set(user_organization_ids(db, user))
    if kind == "missing" and case.organization_id in org_ids: return True
    if kind == "found" and (case.finder_organization_id in org_ids or case.responsible_organization_id in org_ids): return True
    return False

def _can_edit(db, user, case, kind):
    return _can_view_full(db, user, case, kind)

def _get_case(db, kind, case_uuid):
    model = MODELS[kind]
    case = db.get(model, case_uuid)
    if not case or case.is_deleted:
        raise HTTPException(status_code=404, detail="Case not found")
    return case

def _create_case(db, user, kind, body):
    # Role rules: missing -> family_guardian or approved organization; found -> citizen_finder, family, approved org
    org = approved_organization_for(db, user)
    if kind == "missing":
        if user.role == "organization" and org is None:
            raise HTTPException(status_code=403, detail="Organization must be approved by an administrator before submitting institutional reports")
        if user.role not in ("family_guardian", "organization", "admin_verifier"):
            raise HTTPException(status_code=403, detail="Only families/guardians and approved organizations can submit missing reports")
    else:
        if user.role == "organization" and org is None:
            raise HTTPException(status_code=403, detail="Organization must be approved by an administrator before submitting institutional reports")
    model = MODELS[kind]
    case = model()
    for f in CASE_FIELDS:
        setattr(case, f, getattr(body, f, None))
    case.estimated_age = body.resolved_age()
    case.case_id = generate_case_id(db, "M" if kind == "missing" else "F")
    case.created_by = user.id
    case.status = "active"
    if kind == "missing":
        case.last_seen_location = body.last_seen_location
        if org is not None: case.organization_id = org.id
    else:
        case.finder_type = body.finder_type
        case.current_safety_status = body.current_safety_status
        case.care_arrangement = body.care_arrangement
        case.general_care_location = body.general_care_location
        if org is not None:
            case.finder_organization_id = org.id
            case.responsible_organization_id = org.id
    _apply_normalized(case)
    db.add(case); db.flush()
    for c in body.contacts:
        create_contact(db, value=c.value, contact_type=c.contact_type, user_id=user.id,
                       missing_case_id=case.id if kind == "missing" else None,
                       found_case_id=case.id if kind == "found" else None, is_primary=c.is_primary)
    db.add(ConsentRecord(user_id=user.id, missing_case_id=case.id if kind == "missing" else None,
                         found_case_id=case.id if kind == "found" else None,
                         consent_given=body.consent_given, accuracy_declaration=body.accuracy_declaration))
    db.add(CaseUpdate(missing_case_id=case.id if kind == "missing" else None,
                      found_case_id=case.id if kind == "found" else None,
                      updated_by=user.id, summary="Report submitted"))
    audit(db, user.id, f"{kind}_case_created", f"{kind}_case", case.id, case.case_id)
    notify(db, user.id, "Report submitted", f"Your {kind} report {case.case_id} has been saved successfully.", f"{kind}_case", case.id)
    db.flush()
    matches = run_for_missing(db, case, user.id) if kind == "missing" else run_for_found(db, case, user.id)
    db.commit(); db.refresh(case)
    out = serialize_case(db, case, kind, viewer=user, reveal_contacts=True)
    out.update(matches_payload(db, matches))
    return out

def _list_cases(db, kind, user, page, page_size, status_filter=None, mine=False):
    model = MODELS[kind]
    q = db.query(model).filter(model.is_deleted.is_(False))
    if status_filter: q = q.filter(model.status == status_filter)
    if mine:
        org_ids = user_organization_ids(db, user)
        if kind == "missing":
            q = q.filter(or_(model.created_by == user.id, model.organization_id.in_(org_ids) if org_ids else False))
        else:
            q = q.filter(or_(model.created_by == user.id, model.finder_organization_id.in_(org_ids) if org_ids else False))
    total = q.count()
    rows = q.order_by(model.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    items = [serialize_case(db, c, kind, viewer=user, reveal_contacts=_can_view_full(db, user, c, kind)) for c in rows]
    return {"items": items, "total": total, "page": page, "page_size": page_size}

def _search(db, kind, user, *, q="", case_number="", name="", father_name="", age_min=None, age_max=None, gender="",
            province="", district="", tehsil="", city="", village="", date_from=None, date_to=None, status_filter="",
            sort="newest", page=1, page_size=20):
    model = MODELS[kind]
    query = db.query(model).filter(model.is_deleted.is_(False))
    if case_number: query = query.filter(model.case_id.ilike(f"%{case_number}%"))
    if name: query = query.filter(model.normalized_name.ilike(f"%{normalize_text(name)}%"))
    if father_name: query = query.filter(model.normalized_father_name.ilike(f"%{normalize_text(father_name)}%"))
    if q:
        nq = f"%{normalize_text(q)}%"
        query = query.filter(or_(model.case_id.ilike(f"%{q}%"), model.normalized_name.ilike(nq),
                                 model.normalized_father_name.ilike(nq), model.normalized_description.ilike(nq),
                                 model.normalized_city.ilike(nq), model.normalized_district.ilike(nq)))
    if age_min is not None: query = query.filter(model.estimated_age >= age_min)
    if age_max is not None: query = query.filter(model.estimated_age <= age_max)
    if gender: query = query.filter(model.gender == gender)
    for field, val in (("province", province), ("district", district), ("tehsil", tehsil), ("city", city), ("village", village)):
        if val: query = query.filter(getattr(model, f"normalized_{field}").ilike(f"%{normalize_text(val)}%"))
    if date_from: query = query.filter(model.event_date >= date_from)
    if date_to: query = query.filter(model.event_date <= date_to)
    if status_filter: query = query.filter(model.status == status_filter)
    total = query.count()
    order = model.created_at.asc() if sort == "oldest" else model.created_at.desc()
    if sort == "name": order = model.normalized_name.asc()
    rows = query.order_by(order).offset((page - 1) * page_size).limit(page_size).all()
    items = [serialize_case(db, c, kind, viewer=user, reveal_contacts=_can_view_full(db, user, c, kind)) for c in rows]
    return {"items": items, "total": total, "page": page, "page_size": page_size}

# ---- Missing ----
@router.post("/missing", status_code=201)
def create_missing(body: MissingIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return _create_case(db, user, "missing", body)

@router.get("/missing")
def list_missing(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), status: str = "", mine: bool = False,
                 user=Depends(get_optional_user), db: Session = Depends(get_db)):
    if mine and user is None: raise HTTPException(status_code=401, detail="Authentication required")
    return _list_cases(db, "missing", user, page, page_size, status or None, mine)

@router.get("/missing/{case_id}")
def get_missing(case_id: uuid.UUID, user=Depends(get_optional_user), db: Session = Depends(get_db)):
    case = _get_case(db, "missing", case_id)
    return serialize_case(db, case, "missing", viewer=user, reveal_contacts=_can_view_full(db, user, case, "missing"))

@router.put("/missing/{case_id}")
def update_missing(case_id: uuid.UUID, body: CaseUpdateIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return _update_case(db, user, "missing", case_id, body)

@router.post("/missing/{case_id}/request-closure")
def closure_missing(case_id: uuid.UUID, body: ClosureRequestIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return _request_closure(db, user, "missing", case_id, body)

# ---- Found ----
@router.post("/found", status_code=201)
def create_found(body: FoundIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return _create_case(db, user, "found", body)

@router.get("/found")
def list_found(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), status: str = "", mine: bool = False,
               user=Depends(get_optional_user), db: Session = Depends(get_db)):
    if mine and user is None: raise HTTPException(status_code=401, detail="Authentication required")
    return _list_cases(db, "found", user, page, page_size, status or None, mine)

@router.get("/found/{case_id}")
def get_found(case_id: uuid.UUID, user=Depends(get_optional_user), db: Session = Depends(get_db)):
    case = _get_case(db, "found", case_id)
    return serialize_case(db, case, "found", viewer=user, reveal_contacts=_can_view_full(db, user, case, "found"))

@router.put("/found/{case_id}")
def update_found(case_id: uuid.UUID, body: CaseUpdateIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return _update_case(db, user, "found", case_id, body)

@router.post("/found/{case_id}/request-closure")
def closure_found(case_id: uuid.UUID, body: ClosureRequestIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return _request_closure(db, user, "found", case_id, body)

def _update_case(db, user, kind, case_id, body):
    case = _get_case(db, kind, case_id)
    if not _can_edit(db, user, case, kind):
        raise HTTPException(status_code=403, detail="You cannot update this case")
    data = body.model_dump(exclude_unset=True)
    summary = data.pop("summary", "Case updated")
    for f, v in data.items():
        if hasattr(case, f): setattr(case, f, v)
    _apply_normalized(case)
    db.add(CaseUpdate(missing_case_id=case.id if kind == "missing" else None,
                      found_case_id=case.id if kind == "found" else None, updated_by=user.id, summary=summary))
    audit(db, user.id, f"{kind}_case_updated", f"{kind}_case", case.id, summary)
    notify(db, case.created_by, "Report updated", f"Case {case.case_id} was updated. Matching has been re-run.", f"{kind}_case", case.id)
    db.flush()
    matches = run_for_missing(db, case, user.id) if kind == "missing" else run_for_found(db, case, user.id)
    db.commit(); db.refresh(case)
    out = serialize_case(db, case, kind, viewer=user, reveal_contacts=True)
    out.update(matches_payload(db, matches))
    return out

def _request_closure(db, user, kind, case_id, body):
    case = _get_case(db, kind, case_id)
    if not _can_edit(db, user, case, kind):
        raise HTTPException(status_code=403, detail="You cannot request closure for this case")
    case.closure_requested = True
    db.add(CaseUpdate(missing_case_id=case.id if kind == "missing" else None,
                      found_case_id=case.id if kind == "found" else None, updated_by=user.id, summary=f"Closure requested: {body.reason}"))
    audit(db, user.id, "closure_requested", f"{kind}_case", case.id, body.reason)
    notify_admins(db, "Case closure requested", f"Closure requested for {case.case_id}: {body.reason}", f"{kind}_case", case.id)
    db.commit()
    return {"detail": "Closure request submitted for administrator review", "case_id": case.case_id, "closure_requested": True}

# ---- Admin case status / soft delete ----
@router.patch("/admin/cases/{kind}/{case_id}/status")
def admin_case_status(kind: str, case_id: uuid.UUID, body: CaseStatusIn, admin=Depends(require_admin), db: Session = Depends(get_db)):
    if kind not in MODELS: raise HTTPException(status_code=404, detail="Unknown case type")
    case = _get_case(db, kind, case_id)
    case.status = body.status
    if body.status == "closed": case.closure_requested = False
    db.add(CaseUpdate(missing_case_id=case.id if kind == "missing" else None,
                      found_case_id=case.id if kind == "found" else None, updated_by=admin.id, summary=f"Status changed to {body.status} by administrator"))
    audit(db, admin.id, "case_status_changed", f"{kind}_case", case.id, body.status)
    notify(db, case.created_by, "Case status updated", f"Case {case.case_id} status is now '{body.status}'.", f"{kind}_case", case.id)
    db.commit()
    return serialize_case(db, case, kind, viewer=admin, reveal_contacts=True)

@router.delete("/admin/cases/{kind}/{case_id}")
def admin_soft_delete(kind: str, case_id: uuid.UUID, admin=Depends(require_admin), db: Session = Depends(get_db)):
    if kind not in MODELS: raise HTTPException(status_code=404, detail="Unknown case type")
    case = _get_case(db, kind, case_id)
    from datetime import datetime, timezone
    case.is_deleted = True; case.deleted_at = datetime.now(timezone.utc)
    audit(db, admin.id, "case_soft_deleted", f"{kind}_case", case.id, case.case_id)
    db.commit()
    return {"detail": "Case soft-deleted (retained for audit per retention policy)", "case_id": case.case_id}

# ---- Search (Section 18) ----
@router.get("/search/missing")
def search_missing(q: str = "", case_number: str = "", name: str = "", father_name: str = "",
                   age_min: int | None = None, age_max: int | None = None, gender: str = "",
                   province: str = "", district: str = "", tehsil: str = "", city: str = "", village: str = "",
                   date_from: date | None = None, date_to: date | None = None, status: str = "",
                   sort: str = "newest", page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
                   user=Depends(get_optional_user), db: Session = Depends(get_db)):
    return _search(db, "missing", user, q=q, case_number=case_number, name=name, father_name=father_name, age_min=age_min,
                   age_max=age_max, gender=gender, province=province, district=district, tehsil=tehsil, city=city,
                   village=village, date_from=date_from, date_to=date_to, status_filter=status, sort=sort, page=page, page_size=page_size)

@router.get("/search/found")
def search_found(q: str = "", case_number: str = "", name: str = "", father_name: str = "",
                 age_min: int | None = None, age_max: int | None = None, gender: str = "",
                 province: str = "", district: str = "", tehsil: str = "", city: str = "", village: str = "",
                 date_from: date | None = None, date_to: date | None = None, status: str = "",
                 sort: str = "newest", page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
                 user=Depends(get_optional_user), db: Session = Depends(get_db)):
    return _search(db, "found", user, q=q, case_number=case_number, name=name, father_name=father_name, age_min=age_min,
                   age_max=age_max, gender=gender, province=province, district=district, tehsil=tehsil, city=city,
                   village=village, date_from=date_from, date_to=date_to, status_filter=status, sort=sort, page=page, page_size=page_size)

# ---- Photos: storage only, NEVER used for matching ----
ALLOWED_PHOTO_TYPES = {"image/jpeg": b"\xff\xd8\xff", "image/png": b"\x89PNG", "image/webp": b"RIFF"}

@router.post("/cases/{kind}/{case_id}/photos", status_code=201)
async def upload_photo(kind: str, case_id: uuid.UUID, file: UploadFile = File(...), user=Depends(get_current_user), db: Session = Depends(get_db)):
    if kind not in MODELS: raise HTTPException(status_code=404, detail="Unknown case type")
    case = _get_case(db, kind, case_id)
    if not _can_edit(db, user, case, kind):
        raise HTTPException(status_code=403, detail="You cannot upload photos to this case")
    content = await file.read()
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Photo exceeds the 5 MB limit")
    magic_ok = any(content.startswith(sig) for sig in ALLOWED_PHOTO_TYPES.values())
    if file.content_type not in ALLOWED_PHOTO_TYPES or not magic_ok:
        raise HTTPException(status_code=415, detail="Only JPEG, PNG or WebP images are allowed")
    ext = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}[file.content_type]
    stored = f"{uuid.uuid4().hex}{ext}"
    photo_data = None
    if settings.photo_storage == "db":
        # PostgreSQL bytea storage (PHOTO_STORAGE=db) — survives ephemeral
        # container disks on free hosts such as Render. Storage only.
        photo_data = content
    else:
        upload_dir = os.path.join(os.path.dirname(__file__), "..", "..", settings.upload_dir)
        os.makedirs(upload_dir, exist_ok=True)
        path = os.path.join(upload_dir, stored)
        with open(path, "wb") as fh: fh.write(content)
    photo = CasePhoto(missing_case_id=case.id if kind == "missing" else None, found_case_id=case.id if kind == "found" else None,
                      storage_path=stored, data=photo_data, uploaded_by=user.id, content_type=file.content_type,
                      size_bytes=len(content), original_filename=file.filename)
    db.add(photo); db.flush()
    audit(db, user.id, "photo_uploaded", "case_photo", photo.id, "Stored only; never used for matching")
    db.commit()
    return {"id": str(photo.id), "content_type": photo.content_type, "size_bytes": photo.size_bytes,
            "note": "Photo stored for authorized viewing only. Photos are never used for matching."}

@router.get("/cases/{kind}/{case_id}/photos")
def list_photos(kind: str, case_id: uuid.UUID, user=Depends(get_current_user), db: Session = Depends(get_db)):
    if kind not in MODELS: raise HTTPException(status_code=404, detail="Unknown case type")
    case = _get_case(db, kind, case_id)
    if not _can_view_full(db, user, case, kind):
        raise HTTPException(status_code=403, detail="Photos are visible to authorized users only")
    q = db.query(CasePhoto).filter(CasePhoto.missing_case_id == case.id) if kind == "missing" else db.query(CasePhoto).filter(CasePhoto.found_case_id == case.id)
    return {"items": [{"id": str(p.id), "content_type": p.content_type, "size_bytes": p.size_bytes,
                       "original_filename": p.original_filename, "created_at": p.created_at.isoformat()} for p in q.all()]}

@router.get("/photos/{photo_id}/download")
def download_photo(photo_id: uuid.UUID, user=Depends(get_current_user), db: Session = Depends(get_db)):
    photo = db.get(CasePhoto, photo_id)
    if not photo: raise HTTPException(status_code=404, detail="Photo not found")
    kind = "missing" if photo.missing_case_id else "found"
    case = _get_case(db, kind, photo.missing_case_id or photo.found_case_id)
    if not _can_view_full(db, user, case, kind):
        raise HTTPException(status_code=403, detail="Photos are visible to authorized users only")
    if photo.data is not None:
        from fastapi.responses import Response
        return Response(content=photo.data, media_type=photo.content_type or "application/octet-stream",
                        headers={"Content-Disposition": f'attachment; filename="{photo.original_filename or photo.storage_path}"'})
    upload_dir = os.path.join(os.path.dirname(__file__), "..", "..", settings.upload_dir)
    path = os.path.join(upload_dir, photo.storage_path)
    if not os.path.exists(path): raise HTTPException(status_code=404, detail="Photo file missing")
    return FileResponse(path, media_type=photo.content_type or "application/octet-stream", filename=photo.original_filename or photo.storage_path)
