from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.user import User
from app.utils.security import hash_password, verify_password

AVATAR_PALETTE = ["#FF7A59", "#E89B48", "#4CAF82", "#7A6F66", "#D97757", "#5B8E7D"]
ALLOWED_ROLES = {"user", "admin"}


def build_initials(name: str) -> str:
    parts = [p for p in name.strip().split() if p]
    if not parts:
        return "U"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def serialize_user(user: User) -> dict:
    short_name = user.name.strip().split()[0] if user.name.strip() else user.name
    return {
        "id": user.id,
        "name": user.name,
        "shortName": short_name,
        "email": user.email,
        "role": user.role,
        "title": user.title,
        "initials": build_initials(user.name),
        "bg": user.avatar_color,
        "fg": "#FFFFFF",
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def register_user(
    db: Session,
    *,
    name: str,
    email: str,
    password: str,
    title: str = "Member",
    role: str = "user",
    avatar_color: str | None = None,
) -> User:
    normalized_email = email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    clean_role = role if role in ALLOWED_ROLES else "user"
    existing_count = db.scalar(select(func.count(User.id))) or 0
    chosen_color = avatar_color or AVATAR_PALETTE[existing_count % len(AVATAR_PALETTE)]

    user = User(
        name=name.strip(),
        email=normalized_email,
        hashed_password=hash_password(password),
        role=clean_role,
        title=title.strip() or "Member",
        avatar_color=chosen_color,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, *, email: str, password: str) -> User:
    normalized_email = email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    return user


def update_user_profile(
    db: Session,
    user: User,
    *,
    name: str | None = None,
    title: str | None = None,
    avatar_color: str | None = None,
) -> User:
    if name is not None and name.strip():
        user.name = name.strip()
    if title is not None and title.strip():
        user.title = title.strip()
    if avatar_color is not None and avatar_color.strip():
        user.avatar_color = avatar_color.strip()
    db.commit()
    db.refresh(user)
    return user


def list_all_users(db: Session) -> list[User]:
    return list(db.scalars(select(User).order_by(User.id.asc())).all())
