"""Phase 2 authentication & roles. Argon2 + JWT + server-side logout denylist.

Password reset (no email claims): request creates a hashed expiring token.
If SMTP env vars are configured, the token is emailed (guarded try/except);
otherwise an administrator issues the token via /api/admin/password-reset/issue
and shares it through an appropriate channel. The request endpoint always
returns a generic message. No OTP exists anywhere.
"""
import secrets, smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models.models import User, Organization, OrganizationMember, TokenDenylist, PasswordResetToken
from ..schemas.schemas import RegisterIn, LoginIn, ProfileUpdateIn, PasswordResetRequestIn, PasswordResetConfirmIn
from ..core.security import hash_password, verify_password, create_access_token, hash_reset_token
from ..core.deps import get_current_user
from ..core.config import settings
from ..services.audit import audit, notify, notify_admins
from ..services.serializers import serialize_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

def _token_response(user):
    token, jti, exp = create_access_token(user.id, user.role)
    return {"access_token": token, "token_type": "bearer", "expires_at": exp.isoformat(), "user": serialize_user(user)}

@router.post("/register", status_code=201)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    if db.query(User).filter_by(email=body.email.lower()).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(full_name=body.full_name, email=body.email.lower(), password_hash=hash_password(body.password),
                role=body.role, preferred_language=body.preferred_language or "en", is_active=True)
    db.add(user); db.flush()
    org_payload = None
    if body.role == "organization":
        org = Organization(name=body.organization_name.strip(), org_type=body.organization_type or "other",
                           approval_status="pending", city=body.organization_city, province=body.organization_province,
                           created_by=user.id)
        db.add(org); db.flush()
        db.add(OrganizationMember(organization_id=org.id, user_id=user.id, member_role="org_admin", is_approved=True))
        audit(db, user.id, "organization_registered", "organization", org.id, "Pending manual admin approval")
        notify_admins(db, "Organization verification required", f"Organization '{org.name}' registered and awaits manual approval.", "organization", org.id)
        org_payload = {"id": str(org.id), "name": org.name, "approval_status": org.approval_status}
    audit(db, user.id, "user_registered", "user", user.id, f"role={user.role}")
    db.commit(); db.refresh(user)
    out = _token_response(user)
    if org_payload: out["organization"] = org_payload
    return out

@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(email=body.email.lower()).first()
    if not user or user.is_deleted or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is suspended. Contact an administrator.")
    audit(db, user.id, "user_login", "user", user.id, "")
    db.commit()
    return _token_response(user)

@router.post("/logout")
def logout(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    jti = getattr(request.state, "jti", None)
    if jti and not db.query(TokenDenylist).filter_by(jti=jti).first():
        db.add(TokenDenylist(jti=jti, user_id=user.id, expires_at=datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)))
    audit(db, user.id, "user_logout", "user", user.id, "")
    db.commit()
    return {"detail": "Logged out successfully"}

@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    out = serialize_user(user)
    orgs = (db.query(Organization).join(OrganizationMember, OrganizationMember.organization_id == Organization.id)
            .filter(OrganizationMember.user_id == user.id).all())
    out["organizations"] = [{"id": str(o.id), "name": o.name, "org_type": o.org_type, "approval_status": o.approval_status} for o in orgs]
    return out

@router.patch("/me")
def update_me(body: ProfileUpdateIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body.full_name: user.full_name = body.full_name
    if body.preferred_language in ("en", "ur"): user.preferred_language = body.preferred_language
    audit(db, user.id, "profile_updated", "user", user.id, "")
    db.commit(); db.refresh(user)
    return serialize_user(user)

def _send_reset_email(email: str, token: str) -> bool:
    if not (settings.smtp_host and settings.smtp_from):
        return False
    try:
        msg = EmailMessage()
        msg["Subject"] = "FindBack Pakistan password reset"
        msg["From"] = settings.smtp_from; msg["To"] = email
        msg.set_content(f"Your FindBack Pakistan password reset token is:\n\n{token}\n\nIt expires in 60 minutes. If you did not request this, ignore this email.")
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as s:
            s.starttls()
            if settings.smtp_user: s.login(settings.smtp_user, settings.smtp_password)
            s.send_message(msg)
        return True
    except Exception:
        return False

def issue_reset_token(db: Session, user: User, issued_by_admin_id=None) -> str:
    raw = secrets.token_urlsafe(32)
    db.add(PasswordResetToken(user_id=user.id, token_hash=hash_reset_token(raw),
                              expires_at=datetime.now(timezone.utc) + timedelta(minutes=60),
                              issued_by_admin_id=issued_by_admin_id))
    db.flush()
    return raw

@router.post("/password-reset/request")
def reset_request(body: PasswordResetRequestIn, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(email=body.email.lower()).first()
    if user and not user.is_deleted:
        raw = issue_reset_token(db, user)
        sent = _send_reset_email(user.email, raw)
        audit(db, None, "password_reset_requested", "user", user.id, f"smtp_sent={sent}")
        notify_admins(db, "Password reset requested", f"A password reset was requested for {user.email}. Issue a token from Admin if email is not configured.", "user", user.id)
        db.commit()
    return {"detail": "If an account exists for this email, password reset instructions have been prepared. Contact an administrator if you do not receive them."}

@router.post("/password-reset/confirm")
def reset_confirm(body: PasswordResetConfirmIn, db: Session = Depends(get_db)):
    row = db.query(PasswordResetToken).filter_by(token_hash=hash_reset_token(body.token)).first()
    now = datetime.now(timezone.utc)
    exp = row.expires_at if row else None
    if exp is not None and exp.tzinfo is None: exp = exp.replace(tzinfo=timezone.utc)
    if not row or row.used_at is not None or (exp and exp < now):
        raise HTTPException(status_code=400, detail="Reset token is invalid or expired")
    user = db.get(User, row.user_id)
    if not user: raise HTTPException(status_code=400, detail="Reset token is invalid or expired")
    user.password_hash = hash_password(body.new_password)
    row.used_at = now
    audit(db, user.id, "password_reset_completed", "user", user.id, "")
    notify(db, user.id, "Password changed", "Your FindBack Pakistan password was changed successfully.", "user", user.id)
    db.commit()
    return {"detail": "Password updated successfully. Please log in again."}
