"""Wallet balance and ledger query service."""

from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models import Booking, LedgerEntry, Member
from app.schemas import LedgerEntryOut, WalletOut


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def get_member_balance(db: Session, member_id: int) -> int:
    """Compute member balance strictly as starting_credits + SUM(ledger_entries.amount)."""
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    ledger_sum = (
        db.query(func.coalesce(func.sum(LedgerEntry.amount), 0))
        .filter(LedgerEntry.member_id == member_id)
        .scalar()
    )
    return int(member.starting_credits) + int(ledger_sum or 0)


def get_member_ledger(db: Session, member_id: int) -> list[LedgerEntryOut]:
    """Return ordered ledger entries for a member."""
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    entries = (
        db.query(LedgerEntry)
        .filter(LedgerEntry.member_id == member_id)
        .order_by(LedgerEntry.created_at.desc(), LedgerEntry.id.desc())
        .all()
    )

    booking_ids = [e.booking_id for e in entries if e.booking_id is not None]
    booking_code_map: dict[int, str] = {}
    if booking_ids:
        rows = (
            db.query(Booking.id, Booking.booking_code)
            .filter(Booking.id.in_(booking_ids))
            .all()
        )
        booking_code_map = {bid: code for bid, code in rows}

    return [
        LedgerEntryOut(
            id=entry.id,
            member_id=entry.member_id,
            booking_id=entry.booking_id,
            booking_code=booking_code_map.get(entry.booking_id) if entry.booking_id else None,
            transaction_type=entry.transaction_type,
            amount=entry.amount,
            description=entry.description,
            created_at=_ensure_utc(entry.created_at),
        )
        for entry in entries
    ]


def get_member_wallet(db: Session, member_id: int) -> WalletOut:
    """Return full wallet summary and ledger reconciled from database records."""
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    ledger = get_member_ledger(db, member_id)
    net_change = sum(item.amount for item in ledger)
    total_earned = sum(
        item.amount
        for item in ledger
        if item.transaction_type in ("earning", "mentor_earning") and item.amount > 0
    )
    total_spent = sum(-item.amount for item in ledger if item.amount < 0)

    return WalletOut(
        member_id=member.id,
        member_name=member.name,
        starting_credits=member.starting_credits,
        current_balance=member.starting_credits + net_change,
        total_earned=total_earned,
        total_spent=total_spent,
        ledger=ledger,
    )
