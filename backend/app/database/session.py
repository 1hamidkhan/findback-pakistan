from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from ..core.config import settings

_connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
# pool_pre_ping + pool_recycle keep connections healthy against Neon
# (free-tier Postgres may close idle connections). Neon URLs carry
# ?sslmode=require, which psycopg2 accepts via SQLAlchemy query params.
_engine_kwargs = {"connect_args": _connect_args, "pool_pre_ping": True}
if not settings.database_url.startswith("sqlite"):
    _engine_kwargs.update(pool_recycle=300, pool_size=5, max_overflow=5)
engine = create_engine(settings.database_url, **_engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def db_status() -> dict:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        dialect = engine.dialect.name
        return {"database": "connected", "dialect": dialect}
    except Exception as e:
        return {"database": "disconnected", "error": str(e)[:300]}
