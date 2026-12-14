"""Atomic booking creation, cancellation, completion, rating, and query service."""

import math
import secrets
from collections.abc import Callable
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.models import Booking, LedgerEntry, Member, Offer, Rating, Slot
from app.schemas import (
    BookingCancelOut,
    BookingCompleteOut,
    BookingOut,
    CancelPreviewOut,
    RatingOut,
)
from app.services.wallet_service import get_member_balance


def utc_now() -> datetime:
    """Return current timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _begin_immediate(db: Session) -> None:
    """Acquire an immediate SQLite write lock to serialize concurrent state changes."""
    if db.bind is not None and db.bind.dialect.name == "sqlite":
        if db.in_transaction():
            db.rollback()
        db.execute(text("BEGIN IMMEDIATE"))


def _lock_row(query, db: Session):
    """Apply SELECT ... FOR UPDATE on PostgreSQL; no-op on SQLite."""
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        return query.with_for_update()
    return query


def _generate_booking_code(db: Session) -> str:
    """Generate a unique human-readable booking ID like HS-A1B2C3."""
    for _ in range(10):
        code = f"HS-{secrets.token_hex(3).upper()}"
        exists = db.query(Booking.id).filter(Booking.booking_code == code).first()
        if not exists:
            return code
    raise HTTPException(status_code=500, detail="Could not generate unique booking ID.")


def _calculate_refund(credit_cost: int, slot_start: datetime, now: datetime) -> tuple[int, str]:
    """Apply SkillSwap refund rules using server UTC time."""
    if slot_start - now >= timedelta(hours=2):
        return credit_cost, "Full refund (cancelled at least 2 hours before session start)."
    refund = math.floor(credit_cost / 2)
    return refund, "50% refund rounded down (cancelled less than 2 hours before session start)."


def create_booking(
    db: Session,
    member_id: int,
    slot_id: int,
    offer_id: int | None = None,
) -> BookingOut:
    """Atomically validate, reserve slot, create booking, and deduct learner credits."""
    _begin_immediate(db)

    try:
        learner = _lock_row(db.query(Member).filter(Member.id == member_id), db).first()
        if not learner:
            raise HTTPException(status_code=404, detail="Selected member does not exist.")

        slot = (
            _lock_row(
                db.query(Slot)
                .options(joinedload(Slot.offer).joinedload(Offer.mentor))
                .filter(Slot.id == slot_id),
                db,
            )
            .first()
        )
        if not slot:
            raise HTTPException(status_code=404, detail="Selected time slot does not exist.")

        offer = slot.offer
        if not offer:
            raise HTTPException(status_code=404, detail="Associated skill offer does not exist.")

        if offer_id is not None and slot.offer_id != offer_id:
            raise HTTPException(
                status_code=400,
                detail="Selected time slot does not belong to the chosen skill offer.",
            )

        if not slot.is_active:
            raise HTTPException(status_code=400, detail="Selected time slot is not active.")

        if offer.mentor_id == learner.id:
            raise HTTPException(
                status_code=400,
                detail="You cannot book your own skill offer.",
            )

        now = utc_now()
        slot_start = _ensure_utc(slot.start_at)
        slot_end = _ensure_utc(slot.end_at)

        if slot_start <= now:
            raise HTTPException(
                status_code=400,
                detail="Cannot book a time slot in the past.",
            )

        occupied = (
            db.query(Booking.id)
            .filter(
                Booking.slot_id == slot.id,
                Booking.status.in_(["Booked", "Completed"]),
            )
            .first()
        )
        if occupied:
            raise HTTPException(
                status_code=409,
                detail="This time slot is already occupied.",
            )

        active_bookings = (
            db.query(Booking)
            .options(joinedload(Booking.slot))
            .filter(
                Booking.learner_id == learner.id,
                Booking.status == "Booked",
            )
            .all()
        )

        if len(active_bookings) >= 3:
            raise HTTPException(
                status_code=400,
                detail="Maximum of 3 active bookings reached. Complete or cancel an existing session first.",
            )

        for existing in active_bookings:
            ex_start = _ensure_utc(existing.slot.start_at)
            ex_end = _ensure_utc(existing.slot.end_at)
            if slot_start < ex_end and ex_start < slot_end:
                raise HTTPException(
                    status_code=409,
                    detail=f"Requested slot overlaps with your active booking {existing.booking_code}.",
                )

        current_balance = get_member_balance(db, learner.id)
        if current_balance < offer.credit_cost:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Insufficient credits. Your balance is {current_balance} credits, "
                    f"but this session costs {offer.credit_cost} credits."
                ),
            )

        booking_code = _generate_booking_code(db)
        booking = Booking(
            booking_code=booking_code,
            offer_id=offer.id,
            slot_id=slot.id,
            learner_id=learner.id,
            mentor_id=offer.mentor_id,
            credit_cost=offer.credit_cost,
            status="Booked",
            created_at=now,
        )
        db.add(booking)
        db.flush()

        ledger_entry = LedgerEntry(
            member_id=learner.id,
            booking_id=booking.id,
            transaction_type="booking",
            amount=-offer.credit_cost,
            created_at=now,
            description=f"Booked {offer.title}",
        )
        db.add(ledger_entry)

        db.commit()
        db.refresh(booking)

        remaining_balance = current_balance - offer.credit_cost
        return BookingOut(
            id=booking.id,
            booking_code=booking.booking_code,
            offer_id=offer.id,
            offer_title=offer.title,
            slot_id=slot.id,
            learner_id=learner.id,
            learner_name=learner.name,
            mentor_id=offer.mentor_id,
            mentor_name=offer.mentor.name,
            duration_minutes=offer.duration_minutes,
            credit_cost=booking.credit_cost,
            status=booking.status,
            slot_start_at=slot_start,
            slot_end_at=slot_end,
            remaining_balance=remaining_balance,
            rating_score=None,
            cancelled_at=None,
            completed_at=None,
            created_at=_ensure_utc(booking.created_at),
        )
    except HTTPException:
        db.rollback()
        raise
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This time slot is already occupied or violates a booking constraint.",
        ) from exc
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to complete booking transaction.",
        ) from exc


def preview_cancellation(
    db: Session,
    booking_id: int,
    member_id: int,
    now_provider: Callable[[], datetime] = utc_now,
) -> CancelPreviewOut:
    """Compute cancellation refund preview using server UTC time."""
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.slot))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if booking.learner_id != member_id:
        raise HTTPException(status_code=403, detail="Only the learner who booked this session can cancel it.")
    if booking.status == "Cancelled":
        raise HTTPException(status_code=400, detail="This booking is already cancelled.")
    if booking.status == "Completed":
        raise HTTPException(status_code=400, detail="Completed sessions cannot be cancelled.")

    now = _ensure_utc(now_provider())
    slot_start = _ensure_utc(booking.slot.start_at)
    if now >= slot_start:
        raise HTTPException(status_code=400, detail="Cannot cancel a session that has already started.")

    offer = db.query(Offer).filter(Offer.id == booking.offer_id).first()
    refund_amount, policy_note = _calculate_refund(booking.credit_cost, slot_start, now)
    current_balance = get_member_balance(db, member_id)

    return CancelPreviewOut(
        booking_id=booking.id,
        booking_code=booking.booking_code,
        offer_title=offer.title if offer else "Skill Session",
        slot_start_at=slot_start,
        credits_paid=booking.credit_cost,
        refund_amount=refund_amount,
        non_refunded_amount=booking.credit_cost - refund_amount,
        current_balance=current_balance,
        balance_after_refund=current_balance + refund_amount,
        policy_note=policy_note,
    )


def cancel_booking(
    db: Session,
    booking_id: int,
    member_id: int,
    now_provider: Callable[[], datetime] = utc_now,
) -> BookingCancelOut:
    """Atomically cancel a Booked session, release its slot, and issue refund ledger entry."""
    _begin_immediate(db)

    try:
        booking = (
            db.query(Booking)
            .options(joinedload(Booking.slot))
            .filter(Booking.id == booking_id)
            .first()
        )
        if not booking:
            raise HTTPException(status_code=404, detail="Booking not found.")
        if booking.learner_id != member_id:
            raise HTTPException(
                status_code=403,
                detail="Only the learner who booked this session can cancel it.",
            )
        if booking.status == "Cancelled":
            raise HTTPException(status_code=400, detail="This booking is already cancelled.")
        if booking.status == "Completed":
            raise HTTPException(status_code=400, detail="Completed sessions cannot be cancelled.")

        now = _ensure_utc(now_provider())
        slot_start = _ensure_utc(booking.slot.start_at)
        if now >= slot_start:
            raise HTTPException(
                status_code=400,
                detail="Cannot cancel a session that has already started.",
            )

        refund_amount, _ = _calculate_refund(booking.credit_cost, slot_start, now)
        offer = db.query(Offer).filter(Offer.id == booking.offer_id).first()
        offer_title = offer.title if offer else "Skill Session"

        booking.status = "Cancelled"
        booking.cancelled_at = now

        if refund_amount > 0:
            db.add(
                LedgerEntry(
                    member_id=booking.learner_id,
                    booking_id=booking.id,
                    transaction_type="refund",
                    amount=refund_amount,
                    created_at=now,
                    description=f"Refund for cancelled {offer_title}",
                )
            )

        db.commit()
        remaining_balance = get_member_balance(db, booking.learner_id)

        return BookingCancelOut(
            booking_id=booking.id,
            booking_code=booking.booking_code,
            status=booking.status,
            credits_paid=booking.credit_cost,
            refund_amount=refund_amount,
            non_refunded_amount=booking.credit_cost - refund_amount,
            remaining_balance=remaining_balance,
            cancelled_at=now,
        )
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to cancel booking.") from exc


def complete_booking(
    db: Session,
    booking_id: int,
    member_id: int,
    now_provider: Callable[[], datetime] = utc_now,
) -> BookingCompleteOut:
    """Atomically mark a Booked session Completed after start time and credit the mentor."""
    _begin_immediate(db)

    try:
        booking = (
            db.query(Booking)
            .options(joinedload(Booking.slot))
            .filter(Booking.id == booking_id)
            .first()
        )
        if not booking:
            raise HTTPException(status_code=404, detail="Booking not found.")
        if booking.mentor_id != member_id:
            raise HTTPException(
                status_code=403,
                detail="Only the designated mentor can complete this session.",
            )
        if booking.status == "Cancelled":
            raise HTTPException(status_code=400, detail="Cancelled sessions cannot be completed.")
        if booking.status == "Completed":
            raise HTTPException(status_code=400, detail="This session is already completed.")

        now = _ensure_utc(now_provider())
        slot_start = _ensure_utc(booking.slot.start_at)
        if now < slot_start:
            raise HTTPException(
                status_code=400,
                detail="Cannot complete a session before its scheduled start time.",
            )

        offer = db.query(Offer).filter(Offer.id == booking.offer_id).first()
        offer_title = offer.title if offer else "Skill Session"

        booking.status = "Completed"
        booking.completed_at = now

        db.add(
            LedgerEntry(
                member_id=booking.mentor_id,
                booking_id=booking.id,
                transaction_type="earning",
                amount=booking.credit_cost,
                created_at=now,
                description=f"Earned from mentoring {offer_title}",
            )
        )

        db.commit()
        mentor_balance = get_member_balance(db, booking.mentor_id)

        return BookingCompleteOut(
            booking_id=booking.id,
            booking_code=booking.booking_code,
            status=booking.status,
            mentor_id=booking.mentor_id,
            credits_earned=booking.credit_cost,
            mentor_balance=mentor_balance,
            completed_at=now,
        )
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to complete session.") from exc


def rate_booking(
    db: Session,
    booking_id: int,
    member_id: int,
    score: int,
) -> RatingOut:
    """Atomically record a one-time 1-5 rating for a Completed booking."""
    _begin_immediate(db)

    try:
        booking = db.query(Booking).filter(Booking.id == booking_id).first()
        if not booking:
            raise HTTPException(status_code=404, detail="Booking not found.")
        if booking.learner_id != member_id:
            raise HTTPException(
                status_code=403,
                detail="Only the learner who booked this session can rate it.",
            )
        if booking.status != "Completed":
            raise HTTPException(
                status_code=400,
                detail="Only completed sessions can be rated.",
            )

        existing = db.query(Rating.id).filter(Rating.booking_id == booking.id).first()
        if existing:
            raise HTTPException(
                status_code=409,
                detail="You have already submitted a rating for this session.",
            )

        now = utc_now()
        rating = Rating(
            booking_id=booking.id,
            offer_id=booking.offer_id,
            learner_id=booking.learner_id,
            score=score,
            created_at=now,
        )
        db.add(rating)
        db.commit()
        db.refresh(rating)

        offer_ratings = db.query(Rating.score).filter(Rating.offer_id == booking.offer_id).all()
        scores = [r[0] for r in offer_ratings]
        avg_rating = round(sum(scores) / len(scores), 2)

        return RatingOut(
            id=rating.id,
            booking_id=rating.booking_id,
            offer_id=rating.offer_id,
            learner_id=rating.learner_id,
            score=rating.score,
            offer_average_rating=avg_rating,
            offer_rating_count=len(scores),
            created_at=_ensure_utc(rating.created_at),
        )
    except HTTPException:
        db.rollback()
        raise
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="You have already submitted a rating for this session.",
        ) from exc
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to submit rating.") from exc


def list_member_bookings(db: Session, member_id: int, role: str = "learner") -> list[BookingOut]:
    """Return bookings for a learner or mentor, with upcoming/mentor sessions sorted by start time."""
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    filter_col = Booking.mentor_id if role == "mentor" else Booking.learner_id
    bookings = (
        db.query(Booking)
        .options(joinedload(Booking.slot), joinedload(Booking.rating))
        .filter(filter_col == member_id)
        .all()
    )

    offer_ids = {b.offer_id for b in bookings}
    participant_ids = {b.mentor_id for b in bookings} | {b.learner_id for b in bookings}

    offers_map = (
        {o.id: o for o in db.query(Offer).filter(Offer.id.in_(offer_ids)).all()}
        if offer_ids
        else {}
    )
    members_map = (
        {m.id: m.name for m in db.query(Member).filter(Member.id.in_(participant_ids)).all()}
        if participant_ids
        else {}
    )

    if role == "mentor":
        bookings.sort(key=lambda b: _ensure_utc(b.slot.start_at).timestamp())
    else:
        bookings.sort(
            key=lambda b: (
                0 if b.status == "Booked" else 1,
                _ensure_utc(b.slot.start_at).timestamp()
                if b.status == "Booked"
                else -_ensure_utc(b.slot.start_at).timestamp(),
            )
        )

    now = utc_now()
    result: list[BookingOut] = []
    for b in bookings:
        offer = offers_map.get(b.offer_id)
        slot_start = _ensure_utc(b.slot.start_at)
        slot_end = _ensure_utc(b.slot.end_at)
        result.append(
            BookingOut(
                id=b.id,
                booking_code=b.booking_code,
                offer_id=b.offer_id,
                offer_title=offer.title if offer else "Skill Session",
                slot_id=b.slot_id,
                learner_id=b.learner_id,
                learner_name=members_map.get(b.learner_id, "Learner"),
                mentor_id=b.mentor_id,
                mentor_name=members_map.get(b.mentor_id, "Mentor"),
                duration_minutes=offer.duration_minutes if offer else 30,
                credit_cost=b.credit_cost,
                status=b.status,
                slot_start_at=slot_start,
                slot_end_at=slot_end,
                is_completable=(b.status == "Booked" and now >= slot_start),
                rating_score=b.rating.score if b.rating else None,
                cancelled_at=_ensure_utc(b.cancelled_at) if b.cancelled_at else None,
                completed_at=_ensure_utc(b.completed_at) if b.completed_at else None,
                created_at=_ensure_utc(b.created_at),
            )
        )
    return result
