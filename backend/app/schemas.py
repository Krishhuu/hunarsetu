"""Pydantic schemas for HunarSetu API."""

from datetime import datetime
from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    status: str
    app: str
    database: str
    timestamp: datetime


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
