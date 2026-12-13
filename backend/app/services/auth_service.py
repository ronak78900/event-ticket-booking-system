"""Authentication and user registration business logic."""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import Settings
from app.models import User
from app.schemas import AuthResponse, UserCreate, UserLogin, UserOut
from app.security import create_access_token, hash_password, verify_password


class AuthService:
    """Handles user registration and credential verification."""

    def __init__(self, db: Session, settings: Settings) -> None:
        self.db = db
        self.settings = settings

    def register_user(self, payload: UserCreate) -> AuthResponse:
        """Create a new user account and issue an access token."""
        normalized_email = payload.email.lower()
        existing = self.db.scalar(
            select(User).where(User.email == normalized_email)
        )
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        role = "user"
        if payload.admin_secret is not None:
            if payload.admin_secret != self.settings.admin_registration_secret:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Invalid administrator registration secret.",
                )
            role = "admin"

        user = User(
            name=payload.name,
            email=normalized_email,
            hashed_password=hash_password(payload.password),
            role=role,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)

        token = create_access_token(user, self.settings)
        return AuthResponse(access_token=token, user=UserOut.model_validate(user))

    def authenticate_user(self, payload: UserLogin) -> AuthResponse:
        """Verify email and password and issue an access token."""
        normalized_email = payload.email.lower()
        user = self.db.scalar(select(User).where(User.email == normalized_email))
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        token = create_access_token(user, self.settings)
        return AuthResponse(access_token=token, user=UserOut.model_validate(user))
