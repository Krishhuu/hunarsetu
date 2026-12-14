"""Health check endpoint."""

import os
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import HealthResponse
from app.services.demo_service import is_demo_reset_enabled

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)):
    """Verify API and SQLite database connectivity."""
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc

    return HealthResponse(
        status="ok",
        app="HunarSetu",
        database="connected",
        environment=os.getenv("ENVIRONMENT", "development"),
        demo_reset_enabled=is_demo_reset_enabled(),
        timestamp=datetime.now(timezone.utc),
    )
