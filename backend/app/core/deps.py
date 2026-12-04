"""Backend-enforced RBAC dependencies (Section 6). Frontend guards are cosmetic only."""
import uuid
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models.models import User, TokenDenylist, Organization, OrganizationMember
from .security import decode_access_token
import jwt as pyjwt

_bearer = HTTPBearer(auto_error=False)

def _user_from_token(db: Session, token: str) -> User:
    try:
        payload = decode_access_token(token)
    except pyjwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    jti = payload.get("jti")
    if jti and db.query(TokenDenylist).filter_by(jti=jti).first():
        raise HTTPException(status_code=401, detail="Token has been logged out")
    try:
        uid = uuid.UUID(payload.get("sub", ""))
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token subject")
    user = db.get(User, uid)
    if not user or user.is_deleted:
        raise HTTPException(status_code=401, detail="User not found")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is suspended")
    return user

def get_current_user(request: Request, credentials: HTTPAuthorizationCredentials | None = Depends(_bearer), db: Session = Depends(get_db)) -> User:
    token = credentials.credentials if credentials else None
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required")
    user = _user_from_token(db, token)
    request.state.jti = decode_access_token(token).get("jti")
    return user

def get_optional_user(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer), db: Session = Depends(get_db)) -> User | None:
    if not credentials:
        return None
    try:
        return _user_from_token(db, credentials.credentials)
    except HTTPException:
        return None

def require_roles(*roles: str):
    def dep(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return dep

def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin_verifier":
        raise HTTPException(status_code=403, detail="Administrator access required")
    return user

def approved_organization_for(db: Session, user: User) -> Organization | None:
    """Return an approved organization the user is an approved member of, else None."""
    row = (db.query(Organization).join(OrganizationMember, OrganizationMember.organization_id == Organization.id)
           .filter(OrganizationMember.user_id == user.id, OrganizationMember.is_approved.is_(True),
                   Organization.approval_status == "approved", Organization.is_deleted.is_(False)).first())
    return row

def user_organization_ids(db: Session, user: User) -> list:
    rows = db.query(OrganizationMember.organization_id).filter_by(user_id=user.id, is_approved=True).all()
    return [r[0] for r in rows]
