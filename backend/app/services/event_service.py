"""Event management, search/filtering, and seat inventory logic."""

from datetime import datetime, time
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Event, normalize_utc, utc_now
from app.schemas import EventCreate, EventUpdate


def _parse_date_bound(raw_value: str, *, end_of_day: bool) -> datetime:
    """Parse an ISO date or datetime query parameter into naive UTC."""
    trimmed = raw_value.strip()
    try:
        if len(trimmed) == 10:
            parsed_date = datetime.fromisoformat(trimmed).date()
            bound_time = time.max if end_of_day else time.min
            return datetime.combine(parsed_date, bound_time)
        return normalize_utc(datetime.fromisoformat(trimmed))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Invalid date format '{raw_value}'. Use ISO-8601 format.",
        ) from exc


class EventService:
    """Handles CRUD, search, and seat management for events."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def _ensure_unique_event_code(
        self, event_code: str, *, exclude_event_id: int | None = None
    ) -> None:
        """Reject duplicate event codes (case-insensitive) with HTTP 409."""
        stmt = select(Event).where(func.lower(Event.event_code) == event_code.lower())
        if exclude_event_id is not None:
            stmt = stmt.where(Event.id != exclude_event_id)
        existing = self.db.scalar(stmt)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"An event with event code '{event_code}' already exists.",
            )

    def get_event_or_404(self, event_id: int) -> Event:
        """Fetch an event by primary key or raise HTTP 404."""
        event = self.db.get(Event, event_id)
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Event with ID {event_id} was not found.",
            )
        return event

    def create_event(self, payload: EventCreate) -> Event:
        """Create a new event after verifying event code uniqueness."""
        self._ensure_unique_event_code(payload.event_code)
        event = Event(
            event_code=payload.event_code,
            name=payload.name,
            venue=payload.venue,
            category=payload.category.lower(),
            date_time=normalize_utc(payload.date_time),
            ticket_price=payload.ticket_price,
            seats_available=payload.seats_available,
        )
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def list_upcoming_events(self, *, include_past: bool = False) -> list[Event]:
        """List upcoming events ordered chronologically."""
        stmt = select(Event)
        if not include_past:
            stmt = stmt.where(Event.date_time > utc_now())
        stmt = stmt.order_by(Event.date_time.asc(), Event.id.asc())
        return list(self.db.scalars(stmt).all())

    def search_events(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
        include_past: bool = False,
    ) -> list[Event]:
        """Search events using optional text, category, date, and price filters."""
        stmt = select(Event)
        if not include_past:
            stmt = stmt.where(Event.date_time > utc_now())
        if name:
            stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
        if venue:
            stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
        if category:
            stmt = stmt.where(func.lower(Event.category) == category.strip().lower())
        if start_date:
            stmt = stmt.where(
                Event.date_time >= _parse_date_bound(start_date, end_of_day=False)
            )
        if end_date:
            stmt = stmt.where(
                Event.date_time <= _parse_date_bound(end_date, end_of_day=True)
            )
        if min_price is not None:
            stmt = stmt.where(Event.ticket_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(Event.ticket_price <= max_price)

        stmt = stmt.order_by(Event.date_time.asc(), Event.id.asc())
        return list(self.db.scalars(stmt).all())

    def update_event(self, event_id: int, payload: EventUpdate) -> Event:
        """Update an event's mutable attributes while enforcing code uniqueness."""
        event = self.get_event_or_404(event_id)
        updates = payload.model_dump(exclude_unset=True)

        if "event_code" in updates and updates["event_code"] is not None:
            self._ensure_unique_event_code(
                updates["event_code"], exclude_event_id=event_id
            )
        if "date_time" in updates and updates["date_time"] is not None:
            updates["date_time"] = normalize_utc(updates["date_time"])
        if "category" in updates and updates["category"] is not None:
            updates["category"] = updates["category"].lower()

        for field, value in updates.items():
            setattr(event, field, value)

        self.db.commit()
        self.db.refresh(event)
        return event

    def delete_event(self, event_id: int) -> None:
        """Delete an event by ID."""
        event = self.get_event_or_404(event_id)
        self.db.delete(event)
        self.db.commit()

    def add_seats(self, event_id: int, seats: int) -> Event:
        """Increase available seat inventory for an event."""
        event = self.get_event_or_404(event_id)
        event.seats_available += seats
        self.db.commit()
        self.db.refresh(event)
        return event
