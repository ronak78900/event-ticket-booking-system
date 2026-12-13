"""Event management and search HTTP endpoints."""

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import (
    AddSeatsRequest,
    BookingOut,
    BookTicketsRequest,
    EventCreate,
    EventOut,
    EventUpdate,
)
from app.security import get_current_user, require_admin
from app.services.booking_service import BookingService
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.get("", response_model=list[EventOut])
def list_events(
    include_past: bool = Query(default=False),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EventOut]:
    """List all upcoming events (or include past events when requested)."""
    events = EventService(db).list_upcoming_events(include_past=include_past)
    return [EventOut.model_validate(event) for event in events]


@router.get("/search", response_model=list[EventOut])
def search_events(
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    include_past: bool = Query(default=False),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EventOut]:
    """Search events by name, venue, category, date range, or price range."""
    events = EventService(db).search_events(
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
    )
    return [EventOut.model_validate(event) for event in events]


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventOut:
    """Create a new event (Admin only)."""
    event = EventService(db).create_event(payload)
    return EventOut.model_validate(event)


@router.put("/{event_id}", response_model=EventOut)
def update_event(
    event_id: int,
    payload: EventUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventOut:
    """Update an existing event's details (Admin only)."""
    event = EventService(db).update_event(event_id, payload)
    return EventOut.model_validate(event)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    """Delete an event (Admin only)."""
    EventService(db).delete_event(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventOut)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventOut:
    """Add seat capacity to an existing event (Admin only)."""
    event = EventService(db).add_seats(event_id, payload.seats)
    return EventOut.model_validate(event)


@router.post(
    "/{event_id}/book",
    response_model=BookingOut,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: int,
    payload: BookTicketsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    """Book one or more tickets for an upcoming event."""
    booking = BookingService(db).book_tickets(
        user_id=current_user.id, event_id=event_id, tickets=payload.tickets
    )
    return BookingOut.model_validate(booking)
