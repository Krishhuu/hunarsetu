"""Pydantic schemas for HunarSetu API."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


ALLOWED_CATEGORIES = (
    "Programming",
    "Design",
    "Data & AI",
    "Communication",
    "Productivity",
    "Career",
)


class HealthResponse(BaseModel):
    status: str
    app: str
    database: str
    environment: str
    demo_reset_enabled: bool
    timestamp: datetime


class DemoResetOut(BaseModel):
    status: str
    members_count: int
    offers_count: int
    slots_count: int
    message: str


class MemberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    starting_credits: int
    balance: int
    created_at: datetime


class SlotOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    offer_id: int
    start_at: datetime
    end_at: datetime
    is_active: bool
    is_available: bool


class OfferCreate(BaseModel):
    mentor_id: int = Field(..., gt=0, description="ID of the mentor creating the offer")
    title: str = Field(..., min_length=3, max_length=150, description="Skill offer title")
    category: str = Field(..., min_length=2, max_length=80, description="Skill category")
    level: Literal["Beginner", "Intermediate", "Advanced"]
    duration_minutes: Literal[30, 60]
    credit_cost: int = Field(..., ge=1, le=5)
    slot_starts: list[datetime] = Field(..., min_length=1, description="Future ISO-8601 slot start timestamps")

    @field_validator("title")
    @classmethod
    def validate_title_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Skill title must be at least 3 non-whitespace characters.")
        return cleaned

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        cleaned = value.strip()
        if cleaned not in ALLOWED_CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(ALLOWED_CATEGORIES)}.")
        return cleaned


class OfferOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    mentor_id: int
    mentor_name: str
    title: str
    category: str
    level: str
    duration_minutes: int
    credit_cost: int
    average_rating: float | None
    rating_count: int
    open_slots_count: int
    slots: list[SlotOut]
    created_at: datetime


class BookingCreate(BaseModel):
    member_id: int = Field(..., gt=0, description="ID of the learner booking the session")
    slot_id: int = Field(..., gt=0, description="ID of the selected future slot")
    offer_id: int | None = Field(default=None, gt=0, description="Optional offer ID cross-check")


class BookingActionRequest(BaseModel):
    member_id: int = Field(..., gt=0, description="ID of the acting demo member")


class RatingCreate(BaseModel):
    member_id: int = Field(..., gt=0, description="ID of the learner submitting the rating")
    score: int = Field(..., ge=1, le=5, description="Rating score from 1 to 5")


class CancelPreviewOut(BaseModel):
    booking_id: int
    booking_code: str
    offer_title: str
    slot_start_at: datetime
    credits_paid: int
    refund_amount: int
    non_refunded_amount: int
    current_balance: int
    balance_after_refund: int
    policy_note: str


class BookingCancelOut(BaseModel):
    booking_id: int
    booking_code: str
    status: str
    credits_paid: int
    refund_amount: int
    non_refunded_amount: int
    remaining_balance: int
    cancelled_at: datetime


class BookingCompleteOut(BaseModel):
    booking_id: int
    booking_code: str
    status: str
    mentor_id: int
    credits_earned: int
    mentor_balance: int
    completed_at: datetime


class RatingOut(BaseModel):
    id: int
    booking_id: int
    offer_id: int
    learner_id: int
    score: int
    offer_average_rating: float
    offer_rating_count: int
    created_at: datetime


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_code: str
    offer_id: int
    offer_title: str
    slot_id: int
    learner_id: int
    learner_name: str
    mentor_id: int
    mentor_name: str
    duration_minutes: int
    credit_cost: int
    status: str
    slot_start_at: datetime
    slot_end_at: datetime
    is_completable: bool = False
    remaining_balance: int | None = None
    rating_score: int | None = None
    cancelled_at: datetime | None = None
    completed_at: datetime | None = None
    created_at: datetime


class LedgerEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    member_id: int
    booking_id: int | None
    booking_code: str | None = None
    transaction_type: str
    amount: int
    description: str
    created_at: datetime


class WalletOut(BaseModel):
    member_id: int
    member_name: str
    starting_credits: int
    current_balance: int
    total_earned: int
    total_spent: int
    ledger: list[LedgerEntryOut]
