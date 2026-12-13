"""Shared pytest fixtures for backend API tests."""

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


@pytest.fixture()
def test_settings(tmp_path: Path) -> Settings:
    """Provide isolated SQLite database settings per test."""
    db_file = tmp_path / "test_booking.db"
    return Settings(
        database_url=f"sqlite:///{db_file.as_posix()}",
        jwt_secret_key="test-secret-key-for-unit-tests-only-32bytes",
        admin_registration_secret="super-secret-admin-key",
        seed_demo_data=False,
    )


@pytest.fixture()
def client(test_settings: Settings) -> Generator[TestClient, None, None]:
    """Create a FastAPI TestClient wired to an isolated test database."""
    app = create_app(test_settings)
    with TestClient(app) as test_client:
        yield test_client


def register_and_get_headers(
    client: TestClient,
    name: str,
    email: str,
    password: str = "Password123!",
    admin_secret: str | None = None,
) -> dict[str, str]:
    """Register a user via the API and return Authorization headers."""
    payload: dict[str, str] = {"name": name, "email": email, "password": password}
    if admin_secret is not None:
        payload["admin_secret"] = admin_secret
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def user_headers(client: TestClient) -> dict[str, str]:
    """Authorization headers for a standard authenticated user."""
    return register_and_get_headers(client, "Standard User", "user@example.com")


@pytest.fixture()
def admin_headers(client: TestClient, test_settings: Settings) -> dict[str, str]:
    """Authorization headers for an authenticated administrator."""
    return register_and_get_headers(
        client,
        "Admin User",
        "admin@example.com",
        admin_secret=test_settings.admin_registration_secret,
    )
