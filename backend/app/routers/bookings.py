"""Booking, cancellation, completion, and rating endpoints."""

from typing import Literal
from fastapi import APIRouter, Depends, Path, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import (
    BookingActionRequest,
    BookingCancelOut,
    BookingCompleteOut,
    BookingCreate,
    BookingOut,
    CancelPreviewOut,
    RatingCreate,
    RatingOut,
)
from app.services.booking_service import (
    cancel_booking,
    complete_booking,
    create_booking,
    list_member_bookings,
    preview_cancellation,
    rate_booking,
)

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book_slot(payload: BookingCreate, db: Session = Depends(get_db)):
    """Atomically book an available future slot and deduct learner credits."""
    return create_booking(
        db=db,
        member_id=payload.member_id,
        slot_id=payload.slot_id,
        offer_id=payload.offer_id,
    )


@router.get("", response_model=list[BookingOut])
def get_bookings(
    member_id: int = Query(..., gt=0, description="Member ID"),
    role: Literal["learner", "mentor"] = Query(default="learner", description="Filter by learner or mentor role"),
    db: Session = Depends(get_db),
):
    """List bookings for the specified learner or mentor."""
    return list_member_bookings(db=db, member_id=member_id, role=role)


@router.get("/{booking_id}/cancel-preview", response_model=CancelPreviewOut)
def get_cancel_preview(
    booking_id: int = Path(..., gt=0),
    member_id: int = Query(..., gt=0),
    db: Session = Depends(get_db),
):
    """Calculate refund preview using server UTC time."""
    return preview_cancellation(db=db, booking_id=booking_id, member_id=member_id)


@router.post("/{booking_id}/cancel", response_model=BookingCancelOut)
def cancel_session(
    payload: BookingActionRequest,
    booking_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
):
    """Cancel a Booked session, release its slot, and issue applicable refund."""
    return cancel_booking(db=db, booking_id=booking_id, member_id=payload.member_id)


@router.post("/{booking_id}/complete", response_model=BookingCompleteOut)
def complete_session(
    payload: BookingActionRequest,
    booking_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
):
    """Mark a Booked session as Completed after its start time and credit the mentor."""
    return complete_booking(db=db, booking_id=booking_id, member_id=payload.member_id)


@router.post("/{booking_id}/rating", response_model=RatingOut, status_code=status.HTTP_201_CREATED)
def submit_rating(
    payload: RatingCreate,
    booking_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
):
    """Submit a one-time 1-5 rating for a Completed booking."""
    return rate_booking(
        db=db,
        booking_id=booking_id,
        member_id=payload.member_id,
        score=payload.score,
    )
