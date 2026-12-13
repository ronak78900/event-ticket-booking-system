"""Ticket booking and cancellation business logic."""

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.models import Booking, Event, utc_now


class BookingService:
    """Handles ticket reservations, user booking history, and cancellations."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def book_tickets(self, user_id: int, event_id: int, tickets: int) -> Booking:
        """Reserve tickets atomically for an upcoming event."""
        event = self.db.get(Event, event_id)
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Event with ID {event_id} was not found.",
            )

        if event.date_time <= utc_now():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot book tickets for past events or events that have already started.",
            )

        # Atomic conditional seat deduction prevents overselling under concurrency
        result = self.db.execute(
            update(Event)
            .where(Event.id == event_id, Event.seats_available >= tickets)
            .values(seats_available=Event.seats_available - tickets)
        )
        if result.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Not enough seats available. Requested {tickets}, available {event.seats_available}.",
            )

        total_price = round(float(event.ticket_price) * tickets, 2)
        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price=total_price,
            status="confirmed",
        )
        self.db.add(booking)
        self.db.commit()
        self.db.refresh(booking)
        # Ensure relationship is populated
        _ = booking.event
        return booking

    def list_user_bookings(self, user_id: int) -> list[Booking]:
        """Return all bookings belonging to the given user, newest first."""
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        return list(self.db.scalars(stmt).all())

    def cancel_booking(self, user_id: int, booking_id: int) -> Booking:
        """Cancel a confirmed booking before the event starts and restore seats."""
        booking = self.db.scalar(
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.id == booking_id)
        )
        if booking is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Booking with ID {booking_id} was not found.",
            )

        if booking.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not allowed to cancel another user's booking.",
            )

        if booking.status == "cancelled":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This booking is already cancelled.",
            )

        if booking.event.date_time <= utc_now():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot cancel a booking after the event has started.",
            )

        updated = self.db.execute(
            update(Booking)
            .where(Booking.id == booking_id, Booking.status == "confirmed")
            .values(status="cancelled")
        )
        if updated.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This booking is already cancelled.",
            )

        self.db.execute(
            update(Event)
            .where(Event.id == booking.event_id)
            .values(seats_available=Event.seats_available + booking.tickets)
        )
        self.db.commit()
        self.db.refresh(booking)
        _ = booking.event
        return booking
