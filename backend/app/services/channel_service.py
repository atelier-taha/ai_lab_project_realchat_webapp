import re
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.channel import Channel, ChannelMember
from app.models.user import User
from app.services.auth_service import serialize_user

ALLOWED_CHANNEL_TYPES = {"public", "private", "dm"}


def _slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")
    return slug or "channel"


def _unique_slug(db: Session, base_name: str) -> str:
    base = _slugify(base_name)
    candidate = base
    suffix = 2
    while db.scalar(select(Channel.id).where(Channel.slug == candidate)) is not None:
        candidate = f"{base}-{suffix}"
        suffix += 1
    return candidate


def _is_member(db: Session, channel_id: int, user_id: int) -> bool:
    row = db.scalar(
        select(ChannelMember.id).where(
            ChannelMember.channel_id == channel_id,
            ChannelMember.user_id == user_id,
        )
    )
    return row is not None


def serialize_channel(db: Session, channel: Channel, is_member: bool) -> dict:
    member_count = (
        db.scalar(
            select(func.count(ChannelMember.id)).where(ChannelMember.channel_id == channel.id)
        )
        or 0
    )
    created_label = (
        f"Created {channel.created_at.strftime('%b %d')}" if channel.created_at else "Created Today"
    )
    return {
        "id": channel.id,
        "slug": channel.slug,
        "name": channel.name,
        "desc": channel.description,
        "pinned": channel.pinned_note,
        "type": channel.type,
        "created": created_label,
        "unread": 0,
        "is_member": is_member,
        "member_count": member_count,
    }


def list_accessible_channels(db: Session, user: User) -> list[dict]:
    """Return all public channels plus private/DM channels where the user is a member."""
    member_channel_ids = set(
        db.scalars(
            select(ChannelMember.channel_id).where(ChannelMember.user_id == user.id)
        ).all()
    )

    channels = db.scalars(select(Channel).order_by(Channel.id.asc())).all()
    visible: list[dict] = []
    for ch in channels:
        is_member = ch.id in member_channel_ids
        if ch.type == "public" or is_member:
            visible.append(serialize_channel(db, ch, is_member=is_member))
    return visible


def _find_existing_dm(db: Session, user_a_id: int, user_b_id: int) -> Channel | None:
    dm_channels = db.scalars(select(Channel).where(Channel.type == "dm")).all()
    target_pair = {user_a_id, user_b_id}
    for dm in dm_channels:
        member_ids = set(
            db.scalars(
                select(ChannelMember.user_id).where(ChannelMember.channel_id == dm.id)
            ).all()
        )
        if member_ids == target_pair:
            return dm
    return None


def create_channel(
    db: Session,
    user: User,
    *,
    name: str,
    description: str = "",
    pinned_note: str = "",
    channel_type: str = "public",
    member_ids: list[int] | None = None,
) -> dict:
    if channel_type not in ALLOWED_CHANNEL_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Channel type must be 'public', 'private', or 'dm'",
        )

    requested_ids = [uid for uid in (member_ids or []) if uid != user.id]

    if channel_type == "dm":
        if len(requested_ids) != 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A DM must include exactly one other user",
            )
        other_user = db.get(User, requested_ids[0])
        if other_user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="DM target user not found",
            )
        existing_dm = _find_existing_dm(db, user.id, other_user.id)
        if existing_dm is not None:
            return serialize_channel(db, existing_dm, is_member=True)

        dm_name = name.strip() or f"{user.name} & {other_user.name}"
        channel = Channel(
            name=dm_name,
            slug=_unique_slug(db, f"dm-{user.id}-{other_user.id}"),
            description=description.strip() or f"Direct message between {user.name} and {other_user.name}",
            pinned_note=pinned_note.strip(),
            type="dm",
            created_by=user.id,
        )
        db.add(channel)
        db.flush()
        db.add(ChannelMember(channel_id=channel.id, user_id=user.id))
        db.add(ChannelMember(channel_id=channel.id, user_id=other_user.id))
        db.commit()
        db.refresh(channel)
        return serialize_channel(db, channel, is_member=True)

    clean_name = name.strip()
    channel = Channel(
        name=clean_name,
        slug=_unique_slug(db, clean_name),
        description=description.strip(),
        pinned_note=pinned_note.strip(),
        type=channel_type,
        created_by=user.id,
    )
    db.add(channel)
    db.flush()

    all_member_ids = {user.id}
    if requested_ids:
        valid_users = db.scalars(select(User.id).where(User.id.in_(requested_ids))).all()
        all_member_ids.update(valid_users)

    for uid in sorted(all_member_ids):
        db.add(ChannelMember(channel_id=channel.id, user_id=uid))

    db.commit()
    db.refresh(channel)
    return serialize_channel(db, channel, is_member=True)


def get_channel_for_user(db: Session, channel_id: int, user: User) -> Channel:
    channel = db.get(Channel, channel_id)
    if channel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Channel not found")

    if channel.type in {"private", "dm"} and not _is_member(db, channel.id, user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this private channel",
        )
    return channel


def join_channel(db: Session, channel_id: int, user: User) -> dict:
    channel = db.get(Channel, channel_id)
    if channel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Channel not found")

    already_member = _is_member(db, channel.id, user.id)
    if channel.type in {"private", "dm"} and not already_member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot join a private channel or DM without an invitation",
        )

    if not already_member:
        db.add(ChannelMember(channel_id=channel.id, user_id=user.id))
        db.commit()

    return serialize_channel(db, channel, is_member=True)


def leave_channel(db: Session, channel_id: int, user: User) -> dict:
    channel = db.get(Channel, channel_id)
    if channel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Channel not found")

    membership = db.scalar(
        select(ChannelMember).where(
            ChannelMember.channel_id == channel.id,
            ChannelMember.user_id == user.id,
        )
    )
    if membership is not None:
        db.delete(membership)
        db.commit()

    return serialize_channel(db, channel, is_member=False)


def get_channel_members(db: Session, channel_id: int, user: User) -> list[dict]:
    channel = get_channel_for_user(db, channel_id, user)
    users = db.scalars(
        select(User)
        .join(ChannelMember, ChannelMember.user_id == User.id)
        .where(ChannelMember.channel_id == channel.id)
        .order_by(User.id.asc())
    ).all()
    return [serialize_user(u) for u in users]
