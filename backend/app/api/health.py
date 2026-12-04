from fastapi import APIRouter
from sqlalchemy import inspect
from ..database.session import db_status, engine
from ..core.config import settings

router = APIRouter(prefix="/api", tags=["health"])

@router.get("/health")
def health():
    return {"status": "ok", "service": settings.app_name, "phase": 1}

@router.get("/health/db")
def health_db():
    st = db_status()
    tables = []
    if st["database"] == "connected":
        tables = sorted(inspect(engine).get_table_names())
    return {**st, "tables": tables, "table_count": len(tables)}
