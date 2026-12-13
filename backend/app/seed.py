"""Idempotent startup seeding for local development and evaluation."""

from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Event, User, utc_now
from app.security import hash_password


def seed_demo_data(db: Session) -> None:
    """Populate initial demo accounts and upcoming events if the database is empty."""
    has_users = db.scalar(select(func.count(User.id))) or 0
    if has_users == 0:
        db.add_all(
            [
                User(
                    name="EventHub Admin",
                    email="admin@eventhub.com",
                    hashed_password=hash_password("Admin@123"),
                    role="admin",
                ),
                User(
                    name="Alex Rivera",
                    email="alex@eventhub.com",
                    hashed_password=hash_password("User@123"),
                    role="user",
                ),
            ]
        )
        db.commit()

    has_events = db.scalar(select(func.count(Event.id))) or 0
    if has_events == 0:
        now = utc_now()
        demo_events = [
            Event(
                event_code="CON-2027-01",
                name="Aurora Synthwave World Tour",
                venue="Skyline Amphitheatre",
                category="concert",
                date_time=now + timedelta(days=5, hours=3),
                ticket_price=85.00,
                seats_available=120,
            ),
            Event(
                event_code="CNF-2027-02",
                name="AI & Distributed Systems Summit",
                venue="Metro Convention Center",
                category="conference",
                date_time=now + timedelta(days=9, hours=2),
                ticket_price=199.00,
                seats_available=65,
            ),
            Event(
                event_code="SPT-2027-03",
                name="Premier City Derby Finals",
                venue="National Olympic Stadium",
                category="sports",
                date_time=now + timedelta(days=12, hours=5),
                ticket_price=110.00,
                seats_available=250,
            ),
            Event(
                event_code="THT-2027-04",
                name="The Midnight Clockwork Musical",
                venue="Grand Lyric Theatre",
                category="theatre",
                date_time=now + timedelta(days=16, hours=4),
                ticket_price=68.50,
                seats_available=42,
            ),
            Event(
                event_code="CON-2027-05",
                name="Acoustic Sunset Sessions",
                venue="Harbor Pavilion",
                category="concert",
                date_time=now + timedelta(days=21, hours=1),
                ticket_price=45.00,
                seats_available=0,
            ),
            Event(
                event_code="CNF-2027-06",
                name="Cloud Native Craftsmanship Day",
                venue="Innovation Hub Hall B",
                category="conference",
                date_time=now + timedelta(days=28, hours=3),
                ticket_price=149.00,
                seats_available=18,
            ),
        ]
        db.add_all(demo_events)
        db.commit()
