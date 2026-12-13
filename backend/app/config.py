"""Application configuration settings."""

from dataclasses import dataclass
import os


@dataclass(frozen=True)
class Settings:
    """Runtime settings for the Event Ticket Booking API."""

    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./event_booking.db")
    jwt_secret_key: str = os.getenv(
        "JWT_SECRET_KEY", "dev-secret-change-in-production-32bytes!"
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440")
    )
    admin_registration_secret: str = os.getenv(
        "ADMIN_REGISTRATION_SECRET", "incubyte-admin-secret"
    )
    seed_demo_data: bool = os.getenv("SEED_DEMO_DATA", "true").lower() == "true"
    cors_origins: tuple[str, ...] = (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    )
