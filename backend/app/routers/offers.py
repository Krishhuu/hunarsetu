"""Offers read endpoint with search, filtering, and sorting."""

from datetime import datetime, timezone
from typing import Literal
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Booking, Member, Offer
from app.schemas import OfferCreate, OfferOut, SlotOut
from app.services.offer_service import create_offer

router = APIRouter(prefix="/api/offers", tags=["offers"])


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.get("", response_model=list[OfferOut])
def list_offers(
    search: str | None = Query(default=None, max_length=100, description="Search by skill title or mentor name"),
    category: str | None = Query(default=None, max_length=80, description="Filter by category"),
    level: Literal["Beginner", "Intermediate", "Advanced"] | None = Query(
        default=None, description="Filter by skill level"
    ),
    mentor_id: int | None = Query(default=None, gt=0, description="Filter by mentor member ID"),
    sort: Literal["default", "cost_asc", "rating_desc"] = Query(
        default="default", description="Sort order: default, cost_asc, or rating_desc"
    ),
    db: Session = Depends(get_db),
):
    """Return offers filtered by search, category, and level, and sorted by cost or rating."""
    now = datetime.now(timezone.utc)

    query = (
        db.query(Offer)
        .join(Offer.mentor)
        .options(
            joinedload(Offer.mentor),
            joinedload(Offer.slots),
            joinedload(Offer.ratings),
        )
    )

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Offer.title.ilike(term),
                Member.name.ilike(term),
            )
        )

    if category and category.strip():
        query = query.filter(Offer.category == category.strip())

    if level:
        query = query.filter(Offer.level == level)

    if mentor_id is not None:
        query = query.filter(Offer.mentor_id == mentor_id)

    offers = query.order_by(Offer.id.asc()).all()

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

    if sort == "cost_asc":
        result.sort(key=lambda o: (o.credit_cost, o.id))
    elif sort == "rating_desc":
        result.sort(
            key=lambda o: (
                o.average_rating is None,
                -(o.average_rating or 0.0),
                -o.rating_count,
                o.credit_cost,
                o.id,
            )
        )

    return result


@router.post("", response_model=OfferOut, status_code=status.HTTP_201_CREATED)
def publish_offer(payload: OfferCreate, db: Session = Depends(get_db)):
    """Create a new skill offer with validated future availability slots."""
    return create_offer(db=db, payload=payload)
