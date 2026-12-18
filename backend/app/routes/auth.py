from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.models.user import User
from app.services.auth_service import (
    authenticate_user,
    list_all_users,
    register_user,
    serialize_user,
    update_user_profile,
)
from app.utils.database import get_db
from app.utils.security import create_access_token, get_current_user

router = APIRouter(prefix="/api", tags=["auth"])


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=6, max_length=128)
    title: str = Field(default="Member", max_length=120)
    role: str = Field(default="user")


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    title: str | None = Field(default=None, max_length=120)
    avatar_color: str | None = Field(default=None, max_length=16)


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> dict:
    user = register_user(
        db,
        name=payload.name,
        email=payload.email,
        password=payload.password,
        title=payload.title,
        role=payload.role,
    )
    token = create_access_token(user.id, user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.post("/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> dict:
    user = authenticate_user(db, email=payload.email, password=payload.password)
    token = create_access_token(user.id, user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.get("/auth/me")
def get_me(current_user: User = Depends(get_current_user)) -> dict:
    return serialize_user(current_user)


@router.patch("/auth/me")
def patch_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    updated = update_user_profile(
        db,
        current_user,
        name=payload.name,
        title=payload.title,
        avatar_color=payload.avatar_color,
    )
    return serialize_user(updated)


@router.get("/users")
def get_users(
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    return [serialize_user(u) for u in list_all_users(db)]
