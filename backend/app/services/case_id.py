from datetime import datetime, timezone
from sqlalchemy.orm import Session
from ..models.models import CaseIdSequence

def generate_case_id(db: Session, kind: str, year: int | None = None) -> str:
    """kind: 'M' missing or 'F' found -> FB-M-2026-000001. Increments counter in caller's transaction."""
    if kind not in ("M","F"):
        raise ValueError("kind must be M or F")
    y = year or datetime.now(timezone.utc).year
    seq = db.query(CaseIdSequence).filter_by(kind=kind, year=y).with_for_update().first() if db.bind and db.bind.dialect.name!="sqlite" else db.query(CaseIdSequence).filter_by(kind=kind, year=y).first()
    if not seq:
        seq = CaseIdSequence(kind=kind, year=y, last_value=0)
        db.add(seq); db.flush()
    seq.last_value += 1
    db.flush()
    return f"FB-{kind}-{y}-{seq.last_value:06d}"
