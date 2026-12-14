"""Offers read endpoint for Phase 1 foundation."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Booking, Offer
from app.schemas import OfferOut, SlotOut

router = APIRouter(prefix="/api/offers", tags=["offers"])


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.get("", response_model=list[OfferOut])
def list_offers(db: Session = Depends(get_db)):
    """Return seeded and created offers with mentor info, ratings, and slot availability."""
    now = datetime.now(timezone.utc)
    offers = (
        db.query(Offer)
        .options(
            joinedload(Offer.mentor),
            joinedload(Offer.slots),
            joinedload(Offer.ratings),
        )
        .order_by(Offer.id.asc())
        .all()
    )

    occupied_slot_ids = {
        row[0]
        for row in db.query(Booking.slot_id)
        .filter(Booking.status.in_(["Booked", "Completed"]))
        .all()
    }

    result: list[OfferOut] = []
    for offer in offers:
        slot_items: list[SlotOut] = []
        open_count = 0
        for slot in sorted(offer.slots, key=lambda s: s.start_at):
            start_utc = _ensure_utc(slot.start_at)
            end_utc = _ensure_utc(slot.end_at)
            is_available = (
                slot.is_active
                and start_utc > now
                and slot.id not in occupied_slot_ids
            )
            if is_available:
                open_count += 1
            slot_items.append(
                SlotOut(
                    id=slot.id,
                    offer_id=slot.offer_id,
                    start_at=start_utc,
                    end_at=end_utc,
                    is_active=slot.is_active,
                    is_available=is_available,
                )
            )

        rating_scores = [r.score for r in offer.ratings]
        avg_rating = (
            round(sum(rating_scores) / len(rating_scores), 2)
            if rating_scores
            else None
        )

        result.append(
            OfferOut(
                id=offer.id,
                mentor_id=offer.mentor_id,
                mentor_name=offer.mentor.name,
                title=offer.title,
                category=offer.category,
                level=offer.level,
                duration_minutes=offer.duration_minutes,
                credit_cost=offer.credit_cost,
                average_rating=avg_rating,
                rating_count=len(rating_scores),
                open_slots_count=open_count,
                slots=slot_items,
                created_at=_ensure_utc(offer.created_at),
            )
        )

    return result
