"""Simple in-memory rate limiter (Phase 9). Auth endpoints stricter. Returns 429 JSON.
Limits are mutable on the middleware instance so tests can lower them."""
import time
from collections import defaultdict, deque
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from .config import settings

class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app):
        super().__init__(app)
        self.auth_limit = settings.rate_limit_auth_per_minute
        self.general_limit = settings.rate_limit_general_per_minute
        self._hits: dict = defaultdict(deque)

    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        if not path.startswith("/api/"):
            return await call_next(request)
        is_auth = path.startswith("/api/auth/")
        limit = getattr(request.app.state, "rate_limit_auth", self.auth_limit) if is_auth else getattr(request.app.state, "rate_limit_general", self.general_limit)
        ip = request.client.host if request.client else "unknown"
        key = (ip, "auth" if path.startswith("/api/auth/") else "general")
        now = time.time()
        q = self._hits[key]
        while q and q[0] <= now - 60:
            q.popleft()
        if len(q) >= limit:
            return JSONResponse(status_code=429, content={"detail": "Too many requests. Please wait and try again."})
        q.append(now)
        return await call_next(request)

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        resp = await call_next(request)
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Referrer-Policy"] = "no-referrer"
        resp.headers["Cache-Control"] = "no-store"
        return resp
