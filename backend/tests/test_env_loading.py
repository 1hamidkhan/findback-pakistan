"""Regression test: backend/.env must actually be loaded by config.

The Windows setup flow tells the user to copy .env.example to backend/.env.
python-dotenv was in requirements but load_dotenv was never called, so the
.env file was silently ignored. These tests pin the fix.
"""
import importlib
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]


def test_config_loads_backend_dotenv(tmp_path, monkeypatch):
    env_file = BACKEND_DIR / ".env"
    backup = env_file.read_bytes() if env_file.exists() else None
    monkeypatch.delenv("FINDBACK_ENV_PROBE", raising=False)
    try:
        env_file.write_text("FINDBACK_ENV_PROBE=loaded-from-dotenv\n", encoding="utf-8")
        sys.modules.pop("app.core.config", None)
        importlib.import_module("app.core.config")
        assert os.getenv("FINDBACK_ENV_PROBE") == "loaded-from-dotenv"
    finally:
        if backup is None:
            env_file.unlink(missing_ok=True)
        else:
            env_file.write_bytes(backup)
        os.environ.pop("FINDBACK_ENV_PROBE", None)
        sys.modules.pop("app.core.config", None)
        importlib.import_module("app.core.config")


def test_shell_env_wins_over_dotenv(tmp_path, monkeypatch):
    env_file = BACKEND_DIR / ".env"
    backup = env_file.read_bytes() if env_file.exists() else None
    monkeypatch.setenv("FINDBACK_ENV_PROBE", "from-shell")
    try:
        env_file.write_text("FINDBACK_ENV_PROBE=from-dotenv\n", encoding="utf-8")
        sys.modules.pop("app.core.config", None)
        importlib.import_module("app.core.config")
        assert os.getenv("FINDBACK_ENV_PROBE") == "from-shell"
    finally:
        if backup is None:
            env_file.unlink(missing_ok=True)
        else:
            env_file.write_bytes(backup)
        sys.modules.pop("app.core.config", None)
        importlib.import_module("app.core.config")
