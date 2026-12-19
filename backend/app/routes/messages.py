from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.models.user import User
from app.services.message_service import (
    create_message,
    delete_message,
    edit_message,
    list_messages,
    serialize_message,
)
from app.services.ws_manager import ws_manager
from app.utils.database import get_db
from app.utils.security import get_current_user

router = APIRouter(prefix="/api", tags=["messages"])


class CreateMessageRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


class EditMessageRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


@router.get("/channels/{channel_id}/messages")
def get_channel_messages(
    channel_id: int,
    before_id: int | None = Query(default=None),
    after_id: int | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return list_messages(
        db,
        current_user,
        channel_id,
        before_id=before_id,
        after_id=after_id,
        limit=limit,
    )


@router.post("/channels/{channel_id}/messages", status_code=status.HTTP_201_CREATED)
async def post_channel_message(
    channel_id: int,
    payload: CreateMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    msg = create_message(db, current_user, channel_id, payload.text)
    serialized = serialize_message(msg)
    await ws_manager.broadcast_to_room(
        channel_id,
        {"type": "message.new", "message": serialized},
    )
    return serialized


@router.patch("/messages/{message_id}")
async def patch_message(
    message_id: int,
    payload: EditMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    msg = edit_message(db, current_user, message_id, payload.text)
    serialized = serialize_message(msg)
    await ws_manager.broadcast_to_room(
        msg.channel_id,
        {"type": "message.updated", "message": serialized},
    )
    return serialized


@router.delete("/messages/{message_id}")
async def remove_message(
    message_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    msg = delete_message(db, current_user, message_id)
    serialized = serialize_message(msg)
    await ws_manager.broadcast_to_room(
        msg.channel_id,
        {"type": "message.deleted", "message": serialized},
    )
    return serialized
