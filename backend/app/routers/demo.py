"""Demo reset endpoint protected by server-side demo-mode and optional token."""

from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import DemoResetOut
from app.services.demo_service import reset_demo_database

router = APIRouter(prefix="/api/demo", tags=["demo"])


@router.post("/reset", response_model=DemoResetOut)
def trigger_demo_reset(
    x_demo_reset_token: str | None = Header(default=None, alias="X-Demo-Reset-Token"),
    db: Session = Depends(get_db),
):
    """Restore the fictional demo dataset when demo reset is enabled."""
    return reset_demo_database(db=db, provided_token=x_demo_reset_token)
