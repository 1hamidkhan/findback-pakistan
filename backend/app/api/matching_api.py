"""Phase 5-6: matching results + human review. AI never auto-confirms (Section 16)."""
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models.models import PossibleMatch, MatchReview, MissingCase, FoundCase
from ..schemas.schemas import MatchReviewIn, MatchingRunIn
from ..core.deps import get_current_user, require_admin, user_organization_ids
from ..services.matching_service import run_all, matches_payload
from ..services.serializers import serialize_match, serialize_case
from ..services.audit import audit, notify
from ..core.config import settings

router = APIRouter(prefix="/api/matching", tags=["matching"])

def _visible_match_ids(db, user):
    if user.role == "admin_verifier":
        return None  # all
    org_ids = set(user_organization_ids(db, user))
    my_missing = {c.id for c in db.query(MissingCase).filter(or_(MissingCase.created_by == user.id,
                  MissingCase.organization_id.in_(org_ids) if org_ids else False)).all()}
    my_found = {c.id for c in db.query(FoundCase).filter(or_(FoundCase.created_by == user.id,
                FoundCase.finder_organization_id.in_(org_ids) if org_ids else False)).all()}
    return my_missing, my_found

def _can_view_match(db, user, m):
    if user.role == "admin_verifier": return True
    my_missing, my_found = _visible_match_ids(db, user)
    return m.missing_case_id in my_missing or m.found_case_id in my_found

@router.post("/run")
def run_matching(body: MatchingRunIn, admin=Depends(require_admin), db: Session = Depends(get_db)):
    matches = run_all(db, admin.id)
    db.commit()
    return matches_payload(db, matches)

@router.get("/results")
def results(status: str = "", page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
            user=Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(PossibleMatch)
    if user.role != "admin_verifier":
        my_missing, my_found = _visible_match_ids(db, user)
        q = q.filter(or_(PossibleMatch.missing_case_id.in_(my_missing) if my_missing else False,
                         PossibleMatch.found_case_id.in_(my_found) if my_found else False))
    if status: q = q.filter(PossibleMatch.status == status)
    total = q.count()
    rows = q.order_by(PossibleMatch.final_score.desc()).offset((page - 1) * page_size).limit(page_size).all()
    items = []
    for m in rows:
        mc = db.get(MissingCase, m.missing_case_id); fc = db.get(FoundCase, m.found_case_id)
        items.append(serialize_match(m, missing=mc, found=fc))
    payload = {"matches": items, "count": total, "page": page, "page_size": page_size, "threshold": settings.matching.threshold}
    if total == 0: payload["message"] = settings.matching.no_match_message
    return payload

@router.get("/{match_id}")
def match_detail(match_id: uuid.UUID, user=Depends(get_current_user), db: Session = Depends(get_db)):
    m = db.get(PossibleMatch, match_id)
    if not m: raise HTTPException(status_code=404, detail="Match not found")
    if not _can_view_match(db, user, m): raise HTTPException(status_code=403, detail="You cannot view this match")
    mc = db.get(MissingCase, m.missing_case_id); fc = db.get(FoundCase, m.found_case_id)
    is_admin = user.role == "admin_verifier"
    out = serialize_match(m, missing=mc, found=fc)
    out["missing_case"] = serialize_case(db, mc, "missing", viewer=user, reveal_contacts=is_admin or mc.created_by == user.id)
    out["found_case"] = serialize_case(db, fc, "found", viewer=user, reveal_contacts=is_admin or fc.created_by == user.id)
    reviews = db.query(MatchReview).filter_by(possible_match_id=m.id).order_by(MatchReview.reviewed_at).all()
    out["reviews"] = [{"id": str(r.id), "decision": r.decision, "notes": r.notes,
                       "reviewer_id": str(r.reviewer_id), "reviewed_at": r.reviewed_at.isoformat()} for r in reviews]
    out["human_verification_note"] = "Scores are similarity evidence only. Identity is confirmed only by an authorized human reviewer."
    return out

@router.post("/{match_id}/review")
def review_match(match_id: uuid.UUID, body: MatchReviewIn, admin=Depends(require_admin), db: Session = Depends(get_db)):
    m = db.get(PossibleMatch, match_id)
    if not m: raise HTTPException(status_code=404, detail="Match not found")
    mc = db.get(MissingCase, m.missing_case_id); fc = db.get(FoundCase, m.found_case_id)
    action = body.action
    status_map = {"start_review": "Under Review", "request_info": "More Information Required",
                  "approve": "Verified by Authorized Reviewer", "reject": "Rejected", "close": "Closed"}
    m.status = status_map[action]
    review = MatchReview(possible_match_id=m.id, reviewer_id=admin.id, decision=m.status, notes=body.notes,
                         reviewed_at=datetime.now(timezone.utc))
    db.add(review)
    audit(db, admin.id, f"match_{action}", "possible_match", m.id, body.notes or "")
    if action == "approve":
        mc.status = "matched"; fc.status = "matched"
        for owner, ref in ((mc.created_by, mc.case_id), (fc.created_by, fc.case_id)):
            notify(db, owner, "Match verified by authorized reviewer",
                   f"An authorized reviewer verified a match for case {ref}. The administration will contact you through official channels.", "possible_match", m.id)
    elif action == "reject":
        for owner, ref in ((mc.created_by, mc.case_id), (fc.created_by, fc.case_id)):
            notify(db, owner, "Match status changed", f"A candidate match for case {ref} was reviewed and rejected. Your report remains active.", "possible_match", m.id)
    elif action == "request_info":
        for owner, ref in ((mc.created_by, mc.case_id), (fc.created_by, fc.case_id)):
            notify(db, owner, "Additional information requested", f"A reviewer requested more information for case {ref}. Please update your report. {body.notes or ''}", "possible_match", m.id)
    else:
        for owner, ref in ((mc.created_by, mc.case_id), (fc.created_by, fc.case_id)):
            notify(db, owner, "Match status changed", f"Match status for case {ref} is now '{m.status}'.", "possible_match", m.id)
    db.commit(); db.refresh(m)
    return serialize_match(m, missing=mc, found=fc)
