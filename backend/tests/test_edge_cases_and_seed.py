"""Tests for edge cases, health check, and idempotent demo data seeding."""

from pathlib import Path

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def test_health_check_and_missing_resource_errors(
    client: TestClient, admin_headers: dict[str, str], user_headers: dict[str, str]
) -> None:
    assert client.get("/api/health").json() == {"status": "ok"}

    assert (
        client.post(
            "/api/events/9999/book", json={"tickets": 1}, headers=user_headers
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/api/events/9999/add-seats", json={"seats": 10}, headers=admin_headers
        ).status_code
        == 404
    )
    assert (
        client.post("/api/bookings/9999/cancel", headers=user_headers).status_code
        == 404
    )
    assert (
        client.get(
            "/api/events/search?start_date=not-a-date", headers=user_headers
        ).status_code
        == 422
    )


def test_demo_seeding_creates_default_admin_user_and_events_idempotently(
    tmp_path: Path,
) -> None:
    db_file = tmp_path / "seeded.db"
    settings = Settings(
        database_url=f"sqlite:///{db_file.as_posix()}",
        jwt_secret_key="seed-test-secret-key-32-bytes-long",
        seed_demo_data=True,
    )
    app = create_app(settings)

    with TestClient(app) as seeded_client:
        admin_login = seeded_client.post(
            "/api/auth/login",
            json={"email": "admin@eventhub.com", "password": "Admin@123"},
        )
        assert admin_login.status_code == 200
        assert admin_login.json()["user"]["role"] == "admin"

        user_login = seeded_client.post(
            "/api/auth/login",
            json={"email": "alex@eventhub.com", "password": "User@123"},
        )
        assert user_login.status_code == 200
        user_token = user_login.json()["access_token"]

        events_resp = seeded_client.get(
            "/api/events", headers={"Authorization": f"Bearer {user_token}"}
        )
        assert events_resp.status_code == 200
        first_count = len(events_resp.json())
        assert first_count >= 6

    # Re-opening app should not duplicate seeded records
    app_again = create_app(settings)
    with TestClient(app_again) as second_client:
        login = second_client.post(
            "/api/auth/login",
            json={"email": "alex@eventhub.com", "password": "User@123"},
        )
        token = login.json()["access_token"]
        events_resp = second_client.get(
            "/api/events", headers={"Authorization": f"Bearer {token}"}
        )
        assert len(events_resp.json()) == first_count
