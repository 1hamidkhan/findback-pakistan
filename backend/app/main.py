from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .core.config import settings
from .core.ratelimit import RateLimitMiddleware, SecurityHeadersMiddleware
from .api.health import router as health_router
from .api.auth import router as auth_router
from .api.cases import router as cases_router
from .api.matching_api import router as matching_router
from .api.contacts_api import router as contacts_router
from .api.notifications_api import router as notifications_router
from .api.dashboard import router as dashboard_router
from .api.admin import router as admin_router, org_router
from . import models  # noqa: F401  (register all tables)

app = FastAPI(title="FindBack Pakistan API", version="1.0.0",
              description="AI-powered missing and found persons matching platform for Pakistan. "
                          "Matching uses personal data/descriptions only — never photos or facial recognition. "
                          "No OTP/SMS: manual administrator mobile verification only. "
                          "Only an authorized human reviewer can confirm a match.")
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    # Secure error handling: never leak stack traces (Phase 9).
    return JSONResponse(status_code=500, content={"detail": "An internal error occurred. Please try again later."})

app.include_router(health_router)
app.include_router(auth_router)
app.include_router(cases_router)
app.include_router(matching_router)
app.include_router(contacts_router)
app.include_router(notifications_router)
app.include_router(dashboard_router)
app.include_router(admin_router)
app.include_router(org_router)

@app.get("/")
def root():
    return {"service": settings.app_name, "docs": "/docs", "health": "/api/health"}
