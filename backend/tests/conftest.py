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
