"""TDD tests for ticket booking, price snapshotting, and cancellation rules."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from threading import Barrier

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from tests.conftest import register_and_get_headers


def future_iso(days: int = 7) -> str:
    dt = datetime.now(timezone.utc) + timedelta(days=days)
    return dt.replace(microsecond=0).isoformat()


def past_iso(days: int = 1) -> str:
    dt = datetime.now(timezone.utc) - timedelta(days=days)
    return dt.replace(microsecond=0).isoformat()


def create_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    event_code: str = "BOOK-01",
    date_time: str | None = None,
    ticket_price: float = 49.5,
    seats_available: int = 10,
) -> dict:
    response = client.post(
        "/api/events",
        json={
            "event_code": event_code,
            "name": "Symphony Gala",
            "venue": "Royal Hall",
            "category": "theatre",
            "date_time": date_time or future_iso(7),
            "ticket_price": ticket_price,
            "seats_available": seats_available,
        },
        headers=admin_headers,
    )
    assert response.status_code == 201
    return response.json()


def test_book_tickets_creates_record_and_decrements_seats(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    event = create_event(client, admin_headers, ticket_price=40.0, seats_available=10)

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=user_headers,
    )
    assert response.status_code == 201
    booking = response.json()
    assert booking["event_id"] == event["id"]
    assert booking["tickets"] == 3
    assert booking["total_price"] == 120.0
    assert booking["status"] == "confirmed"
    assert booking["booked_at"] is not None
    assert booking["event"]["event_code"] == "BOOK-01"

    events = client.get("/api/events", headers=user_headers).json()
    updated_event = next(e for e in events if e["id"] == event["id"])
    assert updated_event["seats_available"] == 7


def test_booking_total_price_snapshots_price_at_booking_time(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    event = create_event(client, admin_headers, ticket_price=50.0, seats_available=10)

    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()
    assert booking["total_price"] == 100.0

    # Admin updates ticket price afterward; existing booking total_price must stay 100.0
    client.put(
        f"/api/events/{event['id']}",
        json={"ticket_price": 99.0},
        headers=admin_headers,
    )

    my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert my_bookings[0]["total_price"] == 100.0


def test_booking_invalid_ticket_counts_do_not_change_seats(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    event = create_event(client, admin_headers, seats_available=5)

    for bad_tickets in (0, -2, 1.5, True):
        bad_resp = client.post(
            f"/api/events/{event['id']}/book",
            json={"tickets": bad_tickets},
            headers=user_headers,
        )
        assert bad_resp.status_code == 422

    over_resp = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 6},
        headers=user_headers,
    )
    assert over_resp.status_code == 400
    assert "seats" in over_resp.json()["detail"].lower()

    events = client.get("/api/events", headers=user_headers).json()
    assert next(e for e in events if e["id"] == event["id"])["seats_available"] == 5


def test_cannot_book_past_event(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    past_event = create_event(
        client, admin_headers, event_code="PAST-BK", date_time=past_iso(2)
    )

    response = client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 1},
        headers=user_headers,
    )
    assert response.status_code == 400
    assert "past" in response.json()["detail"].lower() or "started" in response.json()["detail"].lower()


def test_my_bookings_only_returns_logged_in_users_bookings(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    other_headers = register_and_get_headers(
        client, "Other User", "other@example.com"
    )
    event = create_event(client, admin_headers, seats_available=20)

    client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=other_headers,
    )

    mine = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(mine) == 1
    assert mine[0]["tickets"] == 2

    theirs = client.get("/api/bookings/me", headers=other_headers).json()
    assert len(theirs) == 1
    assert theirs[0]["tickets"] == 4


def test_cancel_booking_restores_seats_and_cannot_cancel_twice(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    event = create_event(client, admin_headers, seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=user_headers,
    ).json()

    cancelled = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=user_headers
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"

    events = client.get("/api/events", headers=user_headers).json()
    assert next(e for e in events if e["id"] == event["id"])["seats_available"] == 10

    second_cancel = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=user_headers
    )
    assert second_cancel.status_code == 400
    assert "already cancelled" in second_cancel.json()["detail"].lower()


def test_other_user_cannot_cancel_someone_elses_booking(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    other_headers = register_and_get_headers(
        client, "Intruder", "intruder@example.com"
    )
    event = create_event(client, admin_headers, seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()

    forbidden = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=other_headers
    )
    assert forbidden.status_code == 403


def test_cannot_cancel_booking_after_event_has_started(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    event = create_event(client, admin_headers, seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()

    # Move the event's date_time to the past to simulate the event having started
    client.put(
        f"/api/events/{event['id']}",
        json={"date_time": past_iso(1)},
        headers=admin_headers,
    )

    late_cancel = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=user_headers
    )
    assert late_cancel.status_code == 400
    assert "started" in late_cancel.json()["detail"].lower()


def test_deleting_event_cascades_cleanly_without_server_error(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    event = create_event(client, admin_headers, seats_available=10)
    client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )

    deleted = client.delete(f"/api/events/{event['id']}", headers=admin_headers)
    assert deleted.status_code == 204
    assert client.get("/api/bookings/me", headers=user_headers).json() == []


def test_concurrent_bookings_cannot_oversell_available_seats(tmp_path: Path) -> None:
    """Two simultaneous bookings for 6 seats on a 10-seat event must allow only one."""
    db_file = tmp_path / "concurrent_booking.db"
    app = create_app(
        Settings(
            database_url=f"sqlite:///{db_file.as_posix()}",
            jwt_secret_key="concurrent-test-secret-key-32bytes!",
            admin_registration_secret="concurrent-admin-secret",
            seed_demo_data=False,
        )
    )

    with TestClient(app) as setup_client:
        admin_hdrs = register_and_get_headers(
            setup_client,
            "Admin",
            "admin-race@example.com",
            admin_secret="concurrent-admin-secret",
        )
        user1_hdrs = register_and_get_headers(
            setup_client, "User One", "u1-race@example.com"
        )
        user2_hdrs = register_and_get_headers(
            setup_client, "User Two", "u2-race@example.com"
        )
        event = create_event(
            setup_client,
            admin_hdrs,
            event_code="RACE-01",
            seats_available=10,
        )

        barrier = Barrier(2)

        def attempt_booking(headers: dict[str, str]) -> int:
            thread_client = TestClient(app)
            barrier.wait(timeout=5)
            resp = thread_client.post(
                f"/api/events/{event['id']}/book",
                json={"tickets": 6},
                headers=headers,
            )
            return resp.status_code

        with ThreadPoolExecutor(max_workers=2) as pool:
            statuses = list(pool.map(attempt_booking, [user1_hdrs, user2_hdrs]))

        assert sorted(statuses) == [201, 400]

        events = setup_client.get("/api/events", headers=user1_hdrs).json()
        remaining = next(e for e in events if e["id"] == event["id"])["seats_available"]
        assert remaining == 4
