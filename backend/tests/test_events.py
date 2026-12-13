"""TDD tests for Event CRUD, search/filtering, and seat management."""

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def future_iso(days: int = 10, hours: int = 0) -> str:
    dt = datetime.now(timezone.utc) + timedelta(days=days, hours=hours)
    return dt.replace(microsecond=0).isoformat()


def past_iso(days: int = 2) -> str:
    dt = datetime.now(timezone.utc) - timedelta(days=days)
    return dt.replace(microsecond=0).isoformat()


def make_event_payload(**overrides) -> dict:
    base = {
        "event_code": "CON-2026-01",
        "name": "Neon Horizon Live",
        "venue": "Grand Arena",
        "category": "concert",
        "date_time": future_iso(10),
        "ticket_price": 75.0,
        "seats_available": 100,
    }
    base.update(overrides)
    return base


def test_admin_can_create_event(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    response = client.post(
        "/api/events", json=make_event_payload(), headers=admin_headers
    )
    assert response.status_code == 201
    data = response.json()
    assert data["id"] is not None
    assert data["event_code"] == "CON-2026-01"
    assert data["name"] == "Neon Horizon Live"
    assert data["venue"] == "Grand Arena"
    assert data["category"] == "concert"
    assert data["ticket_price"] == 75.0
    assert data["seats_available"] == 100


def test_regular_user_cannot_create_update_delete_or_add_seats(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    created = client.post(
        "/api/events", json=make_event_payload(), headers=admin_headers
    ).json()
    event_id = created["id"]

    assert (
        client.post(
            "/api/events",
            json=make_event_payload(event_code="NEW-01"),
            headers=user_headers,
        ).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/events/{event_id}",
            json={"name": "Hacked"},
            headers=user_headers,
        ).status_code
        == 403
    )
    assert (
        client.delete(f"/api/events/{event_id}", headers=user_headers).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/events/{event_id}/add-seats",
            json={"seats": 10},
            headers=user_headers,
        ).status_code
        == 403
    )


def test_events_endpoints_require_authentication(client: TestClient) -> None:
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401
    assert client.post("/api/events", json=make_event_payload()).status_code == 401


def test_duplicate_event_code_rejected_on_create(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    first = client.post(
        "/api/events",
        json=make_event_payload(event_code="EVT-100"),
        headers=admin_headers,
    )
    assert first.status_code == 201

    duplicate = client.post(
        "/api/events",
        json=make_event_payload(event_code="evt-100", name="Another Show"),
        headers=admin_headers,
    )
    assert duplicate.status_code == 409
    assert "event code" in duplicate.json()["detail"].lower()


def test_list_upcoming_events_excludes_past_events_and_sorts_chronologically(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    client.post(
        "/api/events",
        json=make_event_payload(
            event_code="PAST-01", name="Old Concert", date_time=past_iso(5)
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=make_event_payload(
            event_code="FUT-20", name="Later Event", date_time=future_iso(20)
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=make_event_payload(
            event_code="FUT-05", name="Soon Event", date_time=future_iso(5)
        ),
        headers=admin_headers,
    )

    response = client.get("/api/events", headers=user_headers)
    assert response.status_code == 200
    events = response.json()
    codes = [e["event_code"] for e in events]
    assert codes == ["FUT-05", "FUT-20"]


def test_admin_can_update_event_and_duplicate_code_is_rejected(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    e1 = client.post(
        "/api/events",
        json=make_event_payload(event_code="EVT-1", name="Event One"),
        headers=admin_headers,
    ).json()
    e2 = client.post(
        "/api/events",
        json=make_event_payload(event_code="EVT-2", name="Event Two"),
        headers=admin_headers,
    ).json()

    # Keeping same event_code on self succeeds
    same_code = client.put(
        f"/api/events/{e1['id']}",
        json={"event_code": "EVT-1", "name": "Event One Updated", "ticket_price": 90.0},
        headers=admin_headers,
    )
    assert same_code.status_code == 200
    assert same_code.json()["name"] == "Event One Updated"
    assert same_code.json()["ticket_price"] == 90.0

    # Changing to another event's code fails with 409
    conflict = client.put(
        f"/api/events/{e2['id']}",
        json={"event_code": "EVT-1"},
        headers=admin_headers,
    )
    assert conflict.status_code == 409
    assert "event code" in conflict.json()["detail"].lower()


def test_admin_can_delete_event(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    created = client.post(
        "/api/events",
        json=make_event_payload(event_code="DEL-01"),
        headers=admin_headers,
    ).json()

    deleted = client.delete(f"/api/events/{created['id']}", headers=admin_headers)
    assert deleted.status_code == 204

    events = client.get("/api/events", headers=user_headers).json()
    assert all(e["id"] != created["id"] for e in events)

    missing = client.delete(f"/api/events/{created['id']}", headers=admin_headers)
    assert missing.status_code == 404


def test_admin_can_add_seats_and_rejects_invalid_counts(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    created = client.post(
        "/api/events",
        json=make_event_payload(event_code="SEATS-01", seats_available=20),
        headers=admin_headers,
    ).json()

    added = client.post(
        f"/api/events/{created['id']}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )
    assert added.status_code == 200
    assert added.json()["seats_available"] == 70

    for bad_seats in (0, -5, 1.5):
        bad = client.post(
            f"/api/events/{created['id']}/add-seats",
            json={"seats": bad_seats},
            headers=admin_headers,
        )
        assert bad.status_code == 422


def test_search_events_by_name_venue_category_date_and_price(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    client.post(
        "/api/events",
        json=make_event_payload(
            event_code="SRCH-1",
            name="Tech Summit 2026",
            venue="Expo Center",
            category="conference",
            date_time=future_iso(5),
            ticket_price=120.0,
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=make_event_payload(
            event_code="SRCH-2",
            name="Jazz Night",
            venue="Blue Note Hall",
            category="concert",
            date_time=future_iso(15),
            ticket_price=45.0,
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=make_event_payload(
            event_code="SRCH-3",
            name="Championship Finals",
            venue="National Stadium",
            category="sports",
            date_time=future_iso(30),
            ticket_price=200.0,
        ),
        headers=admin_headers,
    )

    by_name = client.get("/api/events/search?name=summit", headers=user_headers).json()
    assert [e["event_code"] for e in by_name] == ["SRCH-1"]

    by_venue = client.get("/api/events/search?venue=blue", headers=user_headers).json()
    assert [e["event_code"] for e in by_venue] == ["SRCH-2"]

    by_category = client.get(
        "/api/events/search?category=sports", headers=user_headers
    ).json()
    assert [e["event_code"] for e in by_category] == ["SRCH-3"]

    by_price = client.get(
        "/api/events/search?min_price=40&max_price=130", headers=user_headers
    ).json()
    assert {e["event_code"] for e in by_price} == {"SRCH-1", "SRCH-2"}

    start = (datetime.now(timezone.utc) + timedelta(days=10)).date().isoformat()
    end = (datetime.now(timezone.utc) + timedelta(days=20)).date().isoformat()
    by_date = client.get(
        f"/api/events/search?start_date={start}&end_date={end}", headers=user_headers
    ).json()
    assert [e["event_code"] for e in by_date] == ["SRCH-2"]
