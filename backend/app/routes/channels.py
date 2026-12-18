from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.models.user import User
from app.services.channel_service import (
    _is_member,
    create_channel,
    get_channel_for_user,
    get_channel_members,
    join_channel,
    leave_channel,
    list_accessible_channels,
    serialize_channel,
)
from app.utils.database import get_db
from app.utils.security import get_current_user

router = APIRouter(prefix="/api", tags=["channels"])


class CreateChannelRequest(BaseModel):
    name: str = Field(default="", max_length=100)
    description: str = Field(default="", max_length=500)
    pinned_note: str = Field(default="", max_length=500)
    type: str = Field(default="public")
    member_ids: list[int] = Field(default_factory=list)


@router.get("/channels")
def list_channels(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    return list_accessible_channels(db, current_user)


@router.post("/channels", status_code=status.HTTP_201_CREATED)
def create_new_channel(
    payload: CreateChannelRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return create_channel(
        db,
        current_user,
        name=payload.name,
        description=payload.description,
        pinned_note=payload.pinned_note,
        channel_type=payload.type,
        member_ids=payload.member_ids,
    )


@router.get("/channels/{channel_id}")
def get_channel_detail(
    channel_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    channel = get_channel_for_user(db, channel_id, current_user)
    return serialize_channel(db, channel, is_member=_is_member(db, channel.id, current_user.id))


@router.post("/channels/{channel_id}/join")
def join_existing_channel(
    channel_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return join_channel(db, channel_id, current_user)


@router.post("/channels/{channel_id}/leave")
def leave_existing_channel(
    channel_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return leave_channel(db, channel_id, current_user)


@router.get("/channels/{channel_id}/members")
def list_channel_members(
    channel_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    return get_channel_members(db, channel_id, current_user)
