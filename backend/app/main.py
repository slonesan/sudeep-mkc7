from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import Base, SessionLocal, engine
from .routers import admin, ai, alerts, auth, learning, scans
from .services.seed_data import seed_database

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="CyberShield API",
    description="AI-Powered Cyber Security Awareness & Threat Detection Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "CyberShield Backend",
        "llm_provider": settings.llm_provider,
        "google_oauth_enabled": settings.google_auth_enabled,
    }


app.include_router(auth.router)
app.include_router(scans.router)
app.include_router(ai.router)
app.include_router(learning.router)
app.include_router(alerts.router)
app.include_router(admin.router)
