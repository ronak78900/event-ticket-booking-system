"""TDD tests for user registration, login, and JWT authentication."""

from fastapi.testclient import TestClient


def test_register_user_succeeds_and_returns_token(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Alice Johnson",
            "email": "alice@example.com",
            "password": "Password123!",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["name"] == "Alice Johnson"
    assert data["user"]["role"] == "user"
    assert "password" not in data["user"]
    assert "hashed_password" not in data["user"]


def test_register_duplicate_email_is_rejected(client: TestClient) -> None:
    payload = {
        "name": "Alice",
        "email": "alice@example.com",
        "password": "Password123!",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/api/auth/register", json=payload)
    assert second.status_code == 409
    assert "already" in second.json()["detail"].lower()


def test_register_invalid_payload_returns_422(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={"name": "", "email": "not-an-email", "password": "123"},
    )
    assert response.status_code == 422


def test_register_admin_with_valid_secret(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Admin User",
            "email": "admin@example.com",
            "password": "AdminPassword123!",
            "admin_secret": "super-secret-admin-key",
        },
    )
    assert response.status_code == 201
    assert response.json()["user"]["role"] == "admin"


def test_register_admin_with_invalid_secret_is_forbidden(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Fake Admin",
            "email": "fakeadmin@example.com",
            "password": "Password123!",
            "admin_secret": "wrong-secret",
        },
    )
    assert response.status_code == 403


def test_login_succeeds_with_valid_credentials(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "name": "Bob Smith",
            "email": "bob@example.com",
            "password": "SecurePass99!",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={"email": "bob@example.com", "password": "SecurePass99!"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["access_token"]
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "bob@example.com"


def test_login_fails_with_wrong_password(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "name": "Bob Smith",
            "email": "bob@example.com",
            "password": "SecurePass99!",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={"email": "bob@example.com", "password": "WrongPassword"},
    )
    assert response.status_code == 401


def test_login_fails_for_unknown_email(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "Password123!"},
    )
    assert response.status_code == 401


def test_protected_endpoint_requires_valid_jwt(client: TestClient) -> None:
    no_auth = client.get("/api/auth/me")
    assert no_auth.status_code == 401

    bad_auth = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert bad_auth.status_code == 401
