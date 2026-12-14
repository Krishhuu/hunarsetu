"""SQLAlchemy ORM models for HunarSetu."""

from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    """Return current timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class Member(Base):
    """Fictional demo member participating in skill exchange."""

    __tablename__ = "members"
    __table_args__ = (
        CheckConstraint("starting_credits >= 0", name="ck_members_starting_credits_non_negative"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    starting_credits: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

    offers: Mapped[list["Offer"]] = relationship("Offer", back_populates="mentor", cascade="all, delete-orphan")
    ledger_entries: Mapped[list["LedgerEntry"]] = relationship("LedgerEntry", back_populates="member")


class Offer(Base):
    """Skill teaching offer published by a mentor."""

    __tablename__ = "offers"
    __table_args__ = (
        CheckConstraint("level IN ('Beginner', 'Intermediate', 'Advanced')", name="ck_offers_level"),
        CheckConstraint("duration_minutes IN (30, 60)", name="ck_offers_duration"),
        CheckConstraint("credit_cost >= 1 AND credit_cost <= 5", name="ck_offers_credit_cost"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    mentor_id: Mapped[int] = mapped_column(ForeignKey("members.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    level: Mapped[str] = mapped_column(String(30), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    credit_cost: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

    mentor: Mapped["Member"] = relationship("Member", back_populates="offers")
    slots: Mapped[list["Slot"]] = relationship("Slot", back_populates="offer", cascade="all, delete-orphan")
    ratings: Mapped[list["Rating"]] = relationship("Rating", back_populates="offer")


class Slot(Base):
    """Bookable future time slot belonging to an offer."""

    __tablename__ = "slots"
    __table_args__ = (
        CheckConstraint("end_at > start_at", name="ck_slots_end_after_start"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    offer_id: Mapped[int] = mapped_column(ForeignKey("offers.id", ondelete="CASCADE"), nullable=False, index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    offer: Mapped["Offer"] = relationship("Offer", back_populates="slots")
    bookings: Mapped[list["Booking"]] = relationship("Booking", back_populates="slot")


class Booking(Base):
    """Session booking linking a learner, mentor, offer, and slot."""

    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("credit_cost >= 1 AND credit_cost <= 5", name="ck_bookings_credit_cost"),
        CheckConstraint("status IN ('Booked', 'Completed', 'Cancelled')", name="ck_bookings_status"),
        CheckConstraint("learner_id != mentor_id", name="ck_bookings_no_self_booking"),
        Index(
            "uq_active_slot_booking",
            "slot_id",
            unique=True,
            sqlite_where=text("status IN ('Booked', 'Completed')"),
            postgresql_where=text("status IN ('Booked', 'Completed')"),
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    booking_code: Mapped[str] = mapped_column(String(32), nullable=False, unique=True, index=True)
    offer_id: Mapped[int] = mapped_column(ForeignKey("offers.id", ondelete="RESTRICT"), nullable=False, index=True)
    slot_id: Mapped[int] = mapped_column(ForeignKey("slots.id", ondelete="RESTRICT"), nullable=False, index=True)
    learner_id: Mapped[int] = mapped_column(ForeignKey("members.id", ondelete="RESTRICT"), nullable=False, index=True)
    mentor_id: Mapped[int] = mapped_column(ForeignKey("members.id", ondelete="RESTRICT"), nullable=False, index=True)
    credit_cost: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="Booked")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    slot: Mapped["Slot"] = relationship("Slot", back_populates="bookings")
    rating: Mapped["Rating | None"] = relationship("Rating", back_populates="booking", uselist=False)


class LedgerEntry(Base):
    """Immutable signed credit ledger entry."""

    __tablename__ = "ledger_entries"
    __table_args__ = (
        CheckConstraint("transaction_type IN ('booking', 'refund', 'earning')", name="ck_ledger_transaction_type"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    member_id: Mapped[int] = mapped_column(ForeignKey("members.id", ondelete="RESTRICT"), nullable=False, index=True)
    booking_id: Mapped[int | None] = mapped_column(ForeignKey("bookings.id", ondelete="RESTRICT"), nullable=True, index=True)
    transaction_type: Mapped[str] = mapped_column(String(20), nullable=False)
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)
    description: Mapped[str] = mapped_column(String(255), nullable=False)

    member: Mapped["Member"] = relationship("Member", back_populates="ledger_entries")


class Rating(Base):
    """Learner rating for a completed booking (one rating per booking)."""

    __tablename__ = "ratings"
    __table_args__ = (
        CheckConstraint("score >= 1 AND score <= 5", name="ck_ratings_score"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    booking_id: Mapped[int] = mapped_column(ForeignKey("bookings.id", ondelete="RESTRICT"), nullable=False, unique=True)
    offer_id: Mapped[int] = mapped_column(ForeignKey("offers.id", ondelete="RESTRICT"), nullable=False, index=True)
    learner_id: Mapped[int] = mapped_column(ForeignKey("members.id", ondelete="RESTRICT"), nullable=False, index=True)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

    booking: Mapped["Booking"] = relationship("Booking", back_populates="rating")
    offer: Mapped["Offer"] = relationship("Offer", back_populates="ratings")
