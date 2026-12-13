"""Pydantic request and response schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StrictInt, field_validator


def _strip_non_empty(value: str, label: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{label} cannot be blank.")
    return cleaned


class UserCreate(BaseModel):
    """Payload for registering a new user account."""

    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    admin_secret: str | None = None

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        return _strip_non_empty(value, "Name")


class UserLogin(BaseModel):
    """Payload for user authentication."""

    email: EmailStr
    password: str = Field(..., min_length=1)


class UserOut(BaseModel):
    """Public representation of a user account."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str
    created_at: datetime


class AuthResponse(BaseModel):
    """JWT access token paired with authenticated user details."""

    access_token: str
    token_type: str = "bearer"
    user: UserOut


class EventCreate(BaseModel):
    """Payload for creating a new event."""

    event_code: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=200)
    venue: str = Field(..., min_length=1, max_length=200)
    category: str = Field(..., min_length=1, max_length=80)
    date_time: datetime
    ticket_price: float = Field(..., ge=0)
    seats_available: StrictInt = Field(..., ge=0)

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def clean_strings(cls, value: str) -> str:
        return _strip_non_empty(value, "Field")

    @field_validator("ticket_price")
    @classmethod
    def round_price(cls, value: float) -> float:
        return round(float(value), 2)


class EventUpdate(BaseModel):
    """Payload for updating an existing event."""

    event_code: str | None = Field(default=None, min_length=1, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    date_time: datetime | None = None
    ticket_price: float | None = Field(default=None, ge=0)
    seats_available: StrictInt | None = Field(default=None, ge=0)

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def clean_optional_strings(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _strip_non_empty(value, "Field")

    @field_validator("ticket_price")
    @classmethod
    def round_optional_price(cls, value: float | None) -> float | None:
        if value is None:
            return None
        return round(float(value), 2)


class AddSeatsRequest(BaseModel):
    """Payload for adding seats to an event."""

    seats: StrictInt = Field(..., ge=1)


class EventOut(BaseModel):
    """Public representation of an event."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float
    seats_available: int
    created_at: datetime


class BookTicketsRequest(BaseModel):
    """Payload for booking one or more tickets for an event."""

    tickets: StrictInt = Field(..., ge=1)


class BookingEventSummary(BaseModel):
    """Embedded event snapshot returned with booking records."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float


class BookingOut(BaseModel):
    """Public representation of a ticket booking."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str
    event: BookingEventSummary
