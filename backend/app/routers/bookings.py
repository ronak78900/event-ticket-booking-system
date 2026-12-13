"""Booking retrieval and cancellation HTTP endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import BookingOut
from app.security import get_current_user
from app.services.booking_service import BookingService

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])


@router.get("/me", response_model=list[BookingOut])
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookingOut]:
    """Return all bookings belonging to the currently logged-in user."""
    bookings = BookingService(db).list_user_bookings(current_user.id)
    return [BookingOut.model_validate(booking) for booking in bookings]


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    """Cancel a confirmed booking owned by the logged-in user."""
    booking = BookingService(db).cancel_booking(
        user_id=current_user.id, booking_id=booking_id
    )
    return BookingOut.model_validate(booking)
