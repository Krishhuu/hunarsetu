"""Safe, atomic demo dataset reset service."""

import hmac
import os
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models import Booking, LedgerEntry, Member, Offer, Rating, Slot
from app.schemas import DemoResetOut
from app.seed import seed_database


def is_demo_reset_enabled() -> bool:
    """Return whether demo reset is enabled by server configuration."""
    env = os.getenv("ENVIRONMENT", "development").strip().lower()
    raw_flag = os.getenv("ENABLE_DEMO_RESET")
    if raw_flag is not None:
        return raw_flag.strip().lower() in ("1", "true", "yes", "on")
    return env != "production"


def verify_demo_reset_access(provided_token: str | None) -> None:
    """Enforce server-side demo-mode and optional secret token protection."""
    if not is_demo_reset_enabled():
        raise HTTPException(
            status_code=403,
            detail="Demo reset is disabled in this environment.",
        )

    expected_token = os.getenv("DEMO_RESET_TOKEN", "").strip()
    if expected_token:
        if not provided_token or not hmac.compare_digest(provided_token.strip(), expected_token):
            raise HTTPException(
                status_code=403,
                detail="Invalid or missing demo reset token.",
            )


def reset_demo_database(db: Session, provided_token: str | None = None) -> DemoResetOut:
    """Atomically clear demo tables and restore the 6 members and 14 seeded offers."""
    verify_demo_reset_access(provided_token)

    if db.bind is not None and db.bind.dialect.name == "sqlite":
        if db.in_transaction():
            db.rollback()
        db.execute(text("BEGIN IMMEDIATE"))

    try:
        # Delete in FK-safe order
        db.query(Rating).delete()
        db.query(LedgerEntry).delete()
        db.query(Booking).delete()
        db.query(Slot).delete()
        db.query(Offer).delete()
        db.query(Member).delete()
        db.flush()

        seed_database(db)

        members_count = db.query(Member).count()
        offers_count = db.query(Offer).count()
        slots_count = db.query(Slot).count()

        return DemoResetOut(
            status="reset",
            members_count=members_count,
            offers_count=offers_count,
            slots_count=slots_count,
            message="Demo data restored to initial state (6 members with 10 credits each, 14 offers).",
        )
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to reset demo data.") from exc
