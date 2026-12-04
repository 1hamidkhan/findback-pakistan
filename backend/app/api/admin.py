"""Admin: users, organizations, audit logs, reset-token issuing (Phases 2/6)."""
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models.models import User, Organization, OrganizationMember, AuditLog
from ..schemas.schemas import RoleUpdateIn, OrgDecisionIn, OrgMemberIn, AdminIssueResetIn
from ..core.deps import require_admin, get_current_user
from ..services.audit import audit, notify
from ..services.serializers import serialize_user
from .auth import issue_reset_token, _send_reset_email

router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/users")
def list_users(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), role: str = "",
               admin=Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(User).filter_by(is_deleted=False)
    if role: q = q.filter_by(role=role)
    total = q.count()
    rows = q.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [serialize_user(u) for u in rows], "total": total, "page": page, "page_size": page_size}

@router.patch("/users/{user_id}/role")
def update_role(user_id: uuid.UUID, body: RoleUpdateIn, admin=Depends(require_admin), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user: raise HTTPException(status_code=404, detail="User not found")
    old = user.role; user.role = body.role
    audit(db, admin.id, "user_role_changed", "user", user.id, f"{old} -> {body.role}")
    notify(db, user.id, "Account role updated", f"Your FindBack Pakistan role is now '{body.role}'.", "user", user.id)
    db.commit()
    return serialize_user(user)

@router.patch("/users/{user_id}/suspend")
def suspend_user(user_id: uuid.UUID, admin=Depends(require_admin), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user: raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id: raise HTTPException(status_code=400, detail="You cannot suspend your own account")
    user.is_active = False
    audit(db, admin.id, "user_suspended", "user", user.id, "")
    db.commit()
    return serialize_user(user)

@router.patch("/users/{user_id}/activate")
def activate_user(user_id: uuid.UUID, admin=Depends(require_admin), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user: raise HTTPException(status_code=404, detail="User not found")
    user.is_active = True
    audit(db, admin.id, "user_activated", "user", user.id, "")
    db.commit()
    return serialize_user(user)

@router.post("/password-reset/issue")
def issue_reset(body: AdminIssueResetIn, admin=Depends(require_admin), db: Session = Depends(get_db)):
    try: uid = uuid.UUID(body.user_id)
    except Exception: raise HTTPException(status_code=422, detail="user_id must be a UUID")
    user = db.get(User, uid)
    if not user: raise HTTPException(status_code=404, detail="User not found")
    raw = issue_reset_token(db, user, issued_by_admin_id=admin.id)
    sent = _send_reset_email(user.email, raw)
    audit(db, admin.id, "password_reset_issued_by_admin", "user", user.id, f"smtp_sent={sent}")
    db.commit()
    return {"detail": "Reset token issued. Share it with the user through an appropriate channel; it expires in 60 minutes.",
            "reset_token": raw, "smtp_sent": sent}

@router.get("/organizations")
def list_orgs(status: str = "", admin=Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(Organization).filter_by(is_deleted=False)
    if status: q = q.filter_by(approval_status=status)
    rows = q.order_by(Organization.created_at.desc()).all()
    return {"items": [{"id": str(o.id), "name": o.name, "org_type": o.org_type, "approval_status": o.approval_status,
                       "city": o.city, "province": o.province, "created_by": str(o.created_by),
                       "created_at": o.created_at.isoformat()} for o in rows], "count": len(rows)}

@router.post("/organizations/{org_id}/decision")
def org_decision(org_id: uuid.UUID, body: OrgDecisionIn, admin=Depends(require_admin), db: Session = Depends(get_db)):
    org = db.get(Organization, org_id)
    if not org: raise HTTPException(status_code=404, detail="Organization not found")
    org.approval_status = "approved" if body.decision == "approve" else "rejected"
    audit(db, admin.id, f"organization_{org.approval_status}", "organization", org.id, body.notes or "")
    members = db.query(OrganizationMember).filter_by(organization_id=org.id).all()
    for m in members:
        notify(db, m.user_id, "Organization verification updated",
               f"Organization '{org.name}' is now '{org.approval_status}'.", "organization", org.id)
    db.commit()
    return {"id": str(org.id), "name": org.name, "approval_status": org.approval_status}

@router.get("/audit-logs")
def audit_logs(page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200), action: str = "",
               admin=Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(AuditLog)
    if action: q = q.filter(AuditLog.action.ilike(f"%{action}%"))
    total = q.count()
    rows = q.order_by(AuditLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [{"id": str(r.id), "actor_id": str(r.actor_id) if r.actor_id else None, "action": r.action,
                       "entity_type": r.entity_type, "entity_id": r.entity_id, "detail": r.detail,
                       "created_at": r.created_at.isoformat()} for r in rows],
            "total": total, "page": page, "page_size": page_size}

# ---- Organization staff management (org admin or platform admin) ----
org_router = APIRouter(prefix="/api/organizations", tags=["organizations"])

def _org_admin_or_admin(db, user, org_id):
    if user.role == "admin_verifier": return True
    m = db.query(OrganizationMember).filter_by(organization_id=org_id, user_id=user.id, is_approved=True).first()
    return bool(m and m.member_role == "org_admin")

@org_router.get("/me")
def my_orgs(user=Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (db.query(Organization).join(OrganizationMember, OrganizationMember.organization_id == Organization.id)
            .filter(OrganizationMember.user_id == user.id).all())
    out = []
    for o in rows:
        members = db.query(OrganizationMember).filter_by(organization_id=o.id).all()
        out.append({"id": str(o.id), "name": o.name, "org_type": o.org_type, "approval_status": o.approval_status,
                    "city": o.city, "province": o.province,
                    "members": [{"user_id": str(m.user_id), "member_role": m.member_role, "is_approved": m.is_approved} for m in members]})
    return {"items": out}

@org_router.post("/{org_id}/members", status_code=201)
def add_member(org_id: uuid.UUID, body: OrgMemberIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    org = db.get(Organization, org_id)
    if not org: raise HTTPException(status_code=404, detail="Organization not found")
    if not _org_admin_or_admin(db, user, org_id):
        raise HTTPException(status_code=403, detail="Only an organization admin can manage staff")
    try: uid = uuid.UUID(body.user_id)
    except Exception: raise HTTPException(status_code=422, detail="user_id must be a UUID")
    member_user = db.get(User, uid)
    if not member_user: raise HTTPException(status_code=404, detail="User not found")
    if db.query(OrganizationMember).filter_by(organization_id=org_id, user_id=uid).first():
        raise HTTPException(status_code=409, detail="User is already a member")
    m = OrganizationMember(organization_id=org_id, user_id=uid, member_role=body.member_role, is_approved=True)
    db.add(m)
    audit(db, user.id, "org_member_added", "organization", org_id, str(uid))
    notify(db, uid, "Organization membership", f"You were added to organization '{org.name}'.", "organization", org_id)
    db.commit()
    return {"organization_id": str(org_id), "user_id": str(uid), "member_role": m.member_role, "is_approved": True}

@org_router.delete("/{org_id}/members/{member_user_id}")
def remove_member(org_id: uuid.UUID, member_user_id: uuid.UUID, user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not _org_admin_or_admin(db, user, org_id):
        raise HTTPException(status_code=403, detail="Only an organization admin can manage staff")
    m = db.query(OrganizationMember).filter_by(organization_id=org_id, user_id=member_user_id).first()
    if not m: raise HTTPException(status_code=404, detail="Member not found")
    db.delete(m)
    audit(db, user.id, "org_member_removed", "organization", org_id, str(member_user_id))
    db.commit()
    return {"detail": "Member removed"}
