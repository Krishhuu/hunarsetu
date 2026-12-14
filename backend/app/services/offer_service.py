"""Atomic offer and slot creation service."""

from datetime import datetime, timedelta, timezone
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models import Member, Offer, Slot
from app.schemas import OfferCreate, OfferOut, SlotOut


def _begin_immediate(db: Session) -> None:
    """Acquire an immediate SQLite write lock to serialize offer + slot creation."""
    if db.bind is not None and db.bind.dialect.name == "sqlite":
        if db.in_transaction():
            db.rollback()
        db.execute(text("BEGIN IMMEDIATE"))


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def create_offer(db: Session, payload: OfferCreate) -> OfferOut:
    """Atomically validate mentor, offer fields, and future slots, then persist offer and slots."""
    _begin_immediate(db)

    try:
        mentor = db.query(Member).filter(Member.id == payload.mentor_id).first()
        if not mentor:
            raise HTTPException(status_code=404, detail="Selected mentor member does not exist.")

        now = datetime.now(timezone.utc)
        normalized_starts: list[datetime] = []
        seen_starts: set[datetime] = set()

        for raw_start in payload.slot_starts:
            if raw_start.tzinfo is None:
                raise HTTPException(
                    status_code=422,
                    detail="All slot timestamps must include a timezone offset (ISO-8601 UTC).",
                )
            start_utc = raw_start.astimezone(timezone.utc)
            if start_utc <= now:
                raise HTTPException(
                    status_code=400,
                    detail="All availability slots must be in the future.",
                )
            if start_utc in seen_starts:
                raise HTTPException(
                    status_code=400,
                    detail="Duplicate availability slot timestamps are not allowed.",
                )
            seen_starts.add(start_utc)
            normalized_starts.append(start_utc)

        normalized_starts.sort()

        offer = Offer(
            mentor_id=mentor.id,
            title=payload.title,
            category=payload.category,
            level=payload.level,
            duration_minutes=payload.duration_minutes,
            credit_cost=payload.credit_cost,
            created_at=now,
        )
        db.add(offer)
        db.flush()

        created_slots: list[Slot] = []
        for start_utc in normalized_starts:
            end_utc = start_utc + timedelta(minutes=payload.duration_minutes)
            slot = Slot(
                offer_id=offer.id,
                start_at=start_utc,
                end_at=end_utc,
                is_active=True,
            )
            db.add(slot)
            created_slots.append(slot)

        db.commit()
        db.refresh(offer)
        for slot in created_slots:
            db.refresh(slot)

        slot_items = [
            SlotOut(
                id=slot.id,
                offer_id=slot.offer_id,
                start_at=_ensure_utc(slot.start_at),
                end_at=_ensure_utc(slot.end_at),
                is_active=slot.is_active,
                is_available=True,
            )
            for slot in created_slots
        ]

        return OfferOut(
            id=offer.id,
            mentor_id=offer.mentor_id,
            mentor_name=mentor.name,
            title=offer.title,
            category=offer.category,
            level=offer.level,
            duration_minutes=offer.duration_minutes,
            credit_cost=offer.credit_cost,
            average_rating=None,
            rating_count=0,
            open_slots_count=len(slot_items),
            slots=slot_items,
            created_at=_ensure_utc(offer.created_at),
        )
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to create skill offer.") from exc
