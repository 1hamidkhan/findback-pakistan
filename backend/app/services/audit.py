"""Audit logging + in-app notifications (Phases 6/8). Notifications are DB rows only."""
from sqlalchemy.orm import Session
from ..models.models import AuditLog, Notification, User

def audit(db: Session, actor_id, action: str, entity_type: str, entity_id, detail: str = "") -> AuditLog:
    row = AuditLog(actor_id=actor_id, action=action, entity_type=entity_type, entity_id=str(entity_id), detail=detail[:2000])
    db.add(row)
    return row

def notify(db: Session, user_id, title: str, body: str, entity_type: str = "", entity_id="") -> Notification:
    n = Notification(user_id=user_id, title=title[:200], body=body, status="unread",
                     related_entity_type=entity_type or None, related_entity_id=str(entity_id) if entity_id else None)
    db.add(n)
    return n

def notify_admins(db: Session, title: str, body: str, entity_type: str = "", entity_id="") -> int:
    admins = db.query(User).filter_by(role="admin_verifier", is_active=True, is_deleted=False).all()
    for a in admins:
        notify(db, a.id, title, body, entity_type, entity_id)
    return len(admins)
