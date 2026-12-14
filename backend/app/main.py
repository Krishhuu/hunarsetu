"""HunarSetu FastAPI application entrypoint."""

import os
import threading
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.database import SessionLocal, init_db
from app.routers import bookings, demo, health, members, offers, wallet
from app.seed import seed_database

_init_lock = threading.Lock()
_db_initialized = False


def ensure_db_ready() -> None:
    """Idempotently initialize tables and seed initial demo data once per worker."""
    global _db_initialized
    if _db_initialized:
        return
    with _init_lock:
        if _db_initialized:
            return
        init_db()
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
        _db_initialized = True


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database tables and seed demo data on startup."""
    ensure_db_ready()
    yield


is_production = os.getenv("ENVIRONMENT", "development").strip().lower() == "production"

app = FastAPI(
    title="HunarSetu API",
    description="Peer-to-peer student skill exchange & time-credit platform",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None if is_production else "/docs",
    redoc_url=None if is_production else "/redoc",
    openapi_url=None if is_production else "/openapi.json",
)


@app.middleware("http")
async def _serverless_init_middleware(request: Request, call_next):
    """Guarantee DB initialization even on serverless runtimes that skip ASGI lifespan."""
    ensure_db_ready()
    return await call_next(request)


raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in raw_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(members.router)
app.include_router(offers.router)
app.include_router(bookings.router)
app.include_router(wallet.router)
app.include_router(demo.router)


@app.get("/", tags=["health"])
def read_root():
    """Root endpoint for basic deployment verification."""
    return {"app": "HunarSetu API", "status": "ok", "health": "/api/health"}
