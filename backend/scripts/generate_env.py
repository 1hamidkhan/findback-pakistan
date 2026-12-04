"""Generate backend/.env with fresh secrets (used by SETUP_WINDOWS.bat).

Usage: python scripts/generate_env.py <db-password> [db-user] [db-name]

Writes .env next to requirements.txt only if it does not already exist.
Prints the path written, or "exists" when an .env is already present.
"""
import secrets
import sys
from pathlib import Path
from urllib.parse import quote

from cryptography.fernet import Fernet

BACKEND_DIR = Path(__file__).resolve().parents[1]


def main() -> int:
    db_password = sys.argv[1] if len(sys.argv) > 1 else "change-me"
    db_user = sys.argv[2] if len(sys.argv) > 2 else "findback"
    db_name = sys.argv[3] if len(sys.argv) > 3 else "findback"
    env_path = BACKEND_DIR / ".env"
    database_url = f"postgresql://{db_user}:{quote(db_password, safe='')}@localhost:5432/{db_name}"
    if env_path.exists():
        # Keep existing secrets; only sync DATABASE_URL so a setup re-run
        # with a corrected database password stays consistent.
        lines = env_path.read_text(encoding="utf-8").splitlines()
        lines = [f"DATABASE_URL={database_url}" if line.startswith("DATABASE_URL=") else line for line in lines]
        if not any(line.startswith("DATABASE_URL=") for line in lines):
            lines.insert(0, f"DATABASE_URL={database_url}")
        env_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        print("updated")
        return 0
    lines = [
        f"DATABASE_URL={database_url}",
        f"SECRET_KEY={secrets.token_urlsafe(32)}",
        f"ENCRYPTION_KEY={Fernet.generate_key().decode()}",
        "CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        "MATCH_THRESHOLD=50",
        "JWT_EXPIRE_MINUTES=480",
        "RATE_LIMIT_AUTH_PER_MINUTE=10",
        "RATE_LIMIT_GENERAL_PER_MINUTE=120",
        "APP_ENV=development",
    ]
    env_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(str(env_path))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
