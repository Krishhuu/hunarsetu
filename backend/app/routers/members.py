"""Demo members endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import LedgerEntry, Member
from app.schemas import MemberOut

router = APIRouter(prefix="/api/members", tags=["members"])


@router.get("", response_model=list[MemberOut])
def list_members(db: Session = Depends(get_db)):
    """Return all fictional demo members with ledger-reconciled balances."""
    members = db.query(Member).order_by(Member.id.asc()).all()

    ledger_sums = dict(
        db.query(LedgerEntry.member_id, func.coalesce(func.sum(LedgerEntry.amount), 0))
        .group_by(LedgerEntry.member_id)
        .all()
    )

    return [
        MemberOut(
            id=m.id,
            name=m.name,
            starting_credits=m.starting_credits,
            balance=m.starting_credits + int(ledger_sums.get(m.id, 0)),
            created_at=m.created_at,
        )
        for m in members
    ]
