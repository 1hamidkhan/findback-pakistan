"""Phase 8 DB-backed in-app notifications."""
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models.models import Notification
from ..core.deps import get_current_user
from ..services.serializers import serialize_notification

router = APIRouter(prefix="/api/notifications", tags=["notifications"])

@router.get("")
def list_notifications(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), unread_only: bool = False,
                       user=Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(Notification).filter_by(user_id=user.id)
    if unread_only: q = q.filter_by(status="unread")
    total = q.count()
    rows = q.order_by(Notification.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [serialize_notification(n) for n in rows], "total": total, "page": page, "page_size": page_size}

@router.get("/unread-count")
def unread_count(user=Depends(get_current_user), db: Session = Depends(get_db)):
    return {"unread_count": db.query(Notification).filter_by(user_id=user.id, status="unread").count()}

@router.patch("/{notification_id}/read")
def mark_read(notification_id: uuid.UUID, user=Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.get(Notification, notification_id)
    if not n or n.user_id != user.id:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.status = "read"; n.read_at = datetime.now(timezone.utc)
    db.commit()
    return serialize_notification(n)

@router.patch("/read-all")
def mark_all_read(user=Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Notification).filter_by(user_id=user.id, status="unread").all()
    now = datetime.now(timezone.utc)
    for n in rows:
        n.status = "read"; n.read_at = now
    db.commit()
    return {"detail": f"{len(rows)} notifications marked as read", "unread_count": 0}
