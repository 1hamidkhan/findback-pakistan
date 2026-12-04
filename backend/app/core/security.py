"""Argon2 password hashing, JWT, Fernet contact encryption (Phase 2/9).

Contact numbers/emails are encrypted at rest with Fernet. Key: ENCRYPTION_KEY env
(urlsafe-base64 32-byte Fernet key). If unset in development, a key is derived
from SECRET_KEY via SHA-256 — documented in README; production MUST set ENCRYPTION_KEY.
Passwords are never stored in plaintext (Argon2id via argon2-cffi).
"""
import base64, hashlib, uuid
from datetime import datetime, timedelta, timezone
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError
from cryptography.fernet import Fernet, InvalidToken
from .config import settings

_hasher = PasswordHasher()

def hash_password(password: str) -> str:
    return _hasher.hash(password)

def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except (VerifyMismatchError, VerificationError):
        return False

def _fernet() -> Fernet:
    key = settings.encryption_key.strip()
    if key:
        return Fernet(key.encode())
    derived = base64.urlsafe_b64encode(hashlib.sha256(settings.secret_key.encode()).digest())
    return Fernet(derived)

def encrypt_value(value: str) -> str:
    return _fernet().encrypt(value.encode()).decode()

def decrypt_value(token: str) -> str:
    try:
        return _fernet().decrypt(token.encode()).decode()
    except (InvalidToken, Exception):
        return ""

def mask_value(value: str) -> str:
    v = (value or "").strip()
    if len(v) <= 3:
        return "***"
    return "***" + v[-3:]

def create_access_token(user_id, role: str) -> tuple[str, str, datetime]:
    jti = uuid.uuid4().hex
    exp = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    payload = {"sub": str(user_id), "role": role, "jti": jti, "exp": exp, "iat": datetime.now(timezone.utc)}
    return jwt.encode(payload, settings.secret_key, algorithm="HS256"), jti, exp

def decode_access_token(token: str) -> dict:
    return jwt.decode(token, settings.secret_key, algorithms=["HS256"])

def hash_reset_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
