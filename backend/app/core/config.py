import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

# Load backend/.env (next to requirements.txt) so the Windows setup flow
# "copy .env.example to .env and set values" actually takes effect.
# Existing shell environment variables keep priority (override=False).
load_dotenv(Path(__file__).resolve().parents[2] / ".env")

@dataclass
class MatchingConfig:
    """Section 11-15 weights (configurable). Implemented in Phase 5 engine.

    Scoring method (documented in matching/engine.py): final = 100 * earned / available_weight,
    then multiplied by a coverage factor so sparse records cannot inflate to high scores.
    Unknown fields are never negative.
    """
    name: float = 20.0
    father_name: float = 25.0
    location: float = 25.0
    age: float = 10.0
    gender: float = 5.0
    date: float = 10.0
    description: float = 5.0
    threshold: float = float(os.getenv("MATCH_THRESHOLD", "50"))
    algorithm_version: str = "weighted-v1"
    no_match_message: str = "No possible match found at this time. Your report has been successfully saved. FindBack Pakistan will compare it again when relevant new reports are submitted."
    def total(self): return self.name+self.father_name+self.location+self.age+self.gender+self.date+self.description

def normalize_database_url(url: str) -> str:
    """Normalize DATABASE_URL for SQLAlchemy + psycopg2.

    - Neon/Heroku-style "postgres://" scheme -> "postgresql://"
    - Query params such as ?sslmode=require (required by Neon) are kept;
      SQLAlchemy passes them to psycopg2 as connect arguments.
    """
    url = (url or "").strip()
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    return url

def _database_url() -> str:
    return normalize_database_url(os.getenv("DATABASE_URL", "postgresql://findback:change-me@localhost:5432/findback"))

def _environment() -> str:
    return (os.getenv("ENVIRONMENT") or os.getenv("APP_ENV") or "development").strip().lower()

@dataclass
class Settings:
    app_name: str = "FindBack Pakistan"
    app_env: str = field(default_factory=_environment)
    environment: str = field(default_factory=_environment)
    database_url: str = field(default_factory=_database_url)
    secret_key: str = field(default_factory=lambda: os.getenv("SECRET_KEY", "dev-only-change-me"))
    encryption_key: str = field(default_factory=lambda: os.getenv("ENCRYPTION_KEY", ""))
    cors_origins: str = field(default_factory=lambda: os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"))
    jwt_expire_minutes: int = int(os.getenv("JWT_EXPIRE_MINUTES", "480"))
    upload_dir: str = field(default_factory=lambda: os.getenv("UPLOAD_DIR", "uploads"))
    # Photo storage: "file" (local disk, default for local dev) or "db"
    # (PostgreSQL bytea — use on Render free tier where disk is ephemeral).
    photo_storage: str = field(default_factory=lambda: os.getenv("PHOTO_STORAGE", "file").strip().lower())
    max_upload_bytes: int = int(os.getenv("MAX_UPLOAD_BYTES", str(5 * 1024 * 1024)))
    rate_limit_auth_per_minute: int = int(os.getenv("RATE_LIMIT_AUTH_PER_MINUTE", "10"))
    rate_limit_general_per_minute: int = int(os.getenv("RATE_LIMIT_GENERAL_PER_MINUTE", "120"))
    smtp_host: str = field(default_factory=lambda: os.getenv("SMTP_HOST", ""))
    smtp_port: int = int(os.getenv("SMTP_PORT", "587"))
    smtp_user: str = field(default_factory=lambda: os.getenv("SMTP_USER", ""))
    smtp_password: str = field(default_factory=lambda: os.getenv("SMTP_PASSWORD", ""))
    smtp_from: str = field(default_factory=lambda: os.getenv("SMTP_FROM", ""))
    matching: MatchingConfig = field(default_factory=MatchingConfig)

_INSECURE_SECRET_KEYS = {"", "dev-only-change-me", "change-me", "test-secret"}

def validate_production_settings(s: Settings) -> None:
    """Fail loudly in production if secrets are missing/default.

    Only enforced when ENVIRONMENT=production, so local dev and tests
    (which use their own test values) are unaffected.
    """
    if s.environment != "production":
        return
    problems = []
    if s.secret_key in _INSECURE_SECRET_KEYS or len(s.secret_key) < 16:
        problems.append("SECRET_KEY is missing, default, or shorter than 16 characters — set a long random SECRET_KEY")
    if not s.encryption_key:
        problems.append("ENCRYPTION_KEY is missing — generate one with: python -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\"")
    else:
        try:
            from cryptography.fernet import Fernet
            Fernet(s.encryption_key.encode())
        except Exception:
            problems.append("ENCRYPTION_KEY is not a valid Fernet key")
    if "change-me" in s.database_url:
        problems.append("DATABASE_URL still contains the placeholder password 'change-me'")
    if s.photo_storage not in ("file", "db"):
        problems.append("PHOTO_STORAGE must be 'file' or 'db'")
    if problems:
        raise RuntimeError("FindBack production configuration error: " + "; ".join(problems))

def get_settings() -> Settings:
    s = Settings()
    validate_production_settings(s)
    return s

settings = get_settings()
