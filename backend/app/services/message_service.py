from datetime import timezone
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.channel import ChannelMember
from app.models.message import Message
from app.models.user import User
from app.services.channel_service import get_channel_for_user


def serialize_message(msg: Message) -> dict:
    """Serialize a Message ORM row into the canonical API/WebSocket payload."""
    created = msg.created_at
    if created is not None and created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    return {
        "id": msg.id,
        "channel_id": msg.channel_id,
        "sender_id": msg.sender_id,
        "text": "" if msg.deleted else msg.text,
        "created_at": created.isoformat() if created else "",
        "edited": msg.edited,
        "deleted": msg.deleted,
    }


def create_message(db: Session, user: User, channel_id: int, text: str) -> Message:
    """Persist a new message after verifying channel access and non-empty text."""
    channel = get_channel_for_user(db, channel_id, user)

    if channel.type == "public":
        existing_member = db.scalar(
            select(ChannelMember.id).where(
                ChannelMember.channel_id == channel.id,
                ChannelMember.user_id == user.id,
            )
        )
        if existing_member is None:
            db.add(ChannelMember(channel_id=channel.id, user_id=user.id))

    clean_text = text.strip()
    if not clean_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message text cannot be empty",
        )

    msg = Message(
        channel_id=channel.id,
        sender_id=user.id,
        text=clean_text,
        edited=False,
        deleted=False,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


def list_messages(
    db: Session,
    user: User,
    channel_id: int,
    *,
    before_id: int | None = None,
    after_id: int | None = None,
    limit: int = 50,
) -> dict:
    """Fetch paginated message history (before_id) or missed reconnect messages (after_id)."""
    channel = get_channel_for_user(db, channel_id, user)
    clamped_limit = max(1, min(limit, 100))

    if after_id is not None:
        stmt = (
            select(Message)
            .where(Message.channel_id == channel.id, Message.id > after_id)
            .order_by(Message.id.asc())
            .limit(clamped_limit + 1)
        )
        rows = list(db.scalars(stmt).all())
        has_more = len(rows) > clamped_limit
        items = rows[:clamped_limit]
        return {
            "messages": [serialize_message(m) for m in items],
            "has_more": has_more,
        }

    stmt = select(Message).where(Message.channel_id == channel.id)
    if before_id is not None:
        stmt = stmt.where(Message.id < before_id)
    stmt = stmt.order_by(Message.id.desc()).limit(clamped_limit + 1)

    rows = list(db.scalars(stmt).all())
    has_more = len(rows) > clamped_limit
    items = list(reversed(rows[:clamped_limit]))
    return {
        "messages": [serialize_message(m) for m in items],
        "has_more": has_more,
    }


def edit_message(db: Session, user: User, message_id: int, new_text: str) -> Message:
    """Edit a message owned by the current user."""
    msg = db.get(Message, message_id)
    if msg is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    if msg.sender_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own messages",
        )
    if msg.deleted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot edit a deleted message",
        )

    clean_text = new_text.strip()
    if not clean_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message text cannot be empty",
        )

    if msg.text != clean_text:
        msg.text = clean_text
        msg.edited = True
        db.commit()
        db.refresh(msg)
    return msg


def delete_message(db: Session, user: User, message_id: int) -> Message:
    """Soft-delete a message (allowed for the sender or an admin)."""
    msg = db.get(Message, message_id)
    if msg is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    if msg.sender_id != user.id and user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own messages",
        )

    if not msg.deleted:
        msg.deleted = True
        db.commit()
        db.refresh(msg)
    return msg
