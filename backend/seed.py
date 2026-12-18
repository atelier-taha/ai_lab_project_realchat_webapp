"""Idempotent database seed script with demo users, channels, and sample messages."""

from sqlalchemy import select

from app.models.channel import Channel, ChannelMember
from app.models.message import Message
from app.models.user import User
from app.utils.database import SessionLocal, init_db
from app.utils.security import hash_password

DEMO_USERS = [
    {
        "name": "Zara Malik",
        "email": "zara@hearth.edu",
        "password": "password123",
        "role": "admin",
        "title": "Product & Frontend",
        "avatar_color": "#FF7A59",
    },
    {
        "name": "Ali Raza",
        "email": "ali@hearth.edu",
        "password": "password123",
        "role": "user",
        "title": "Backend & Sockets",
        "avatar_color": "#E89B48",
    },
    {
        "name": "Sana Tariq",
        "email": "sana@hearth.edu",
        "password": "password123",
        "role": "user",
        "title": "UI / UX Design",
        "avatar_color": "#4CAF82",
    },
    {
        "name": "Bilal Ahmed",
        "email": "bilal@hearth.edu",
        "password": "password123",
        "role": "user",
        "title": "QA & Research",
        "avatar_color": "#7A6F66",
    },
]

DEMO_CHANNELS = [
    {
        "slug": "capstone-general",
        "name": "capstone-general",
        "description": "Main coordination room for our Smart Campus Study Spaces capstone project.",
        "pinned_note": "Mid-semester demo with Dr. Farooq is this Friday at 2:00 PM in Lab 4.",
        "type": "public",
    },
    {
        "slug": "ui-design",
        "name": "ui-design",
        "description": "Wireframes, color tokens, and warm visual polish for the student web app.",
        "pinned_note": "Finalizing light & dark cream-charcoal palette before sprint freeze.",
        "type": "public",
    },
    {
        "slug": "backend-api",
        "name": "backend-api",
        "description": "Room occupancy sensors, WebSocket sync, and PostgreSQL schema discussions.",
        "pinned_note": "Staging server restarts automatically at 3:00 AM PKT.",
        "type": "public",
    },
    {
        "slug": "study-lounge",
        "name": "study-lounge",
        "description": "Chai runs, late-night debugging playlists, and random campus banter.",
        "pinned_note": "Library 3rd floor quiet pods now stay open till 11 PM.",
        "type": "public",
    },
    {
        "slug": "presentation-prep",
        "name": "presentation-prep",
        "description": "Slide deck structure, live demo script, and Q&A prep for final defense.",
        "pinned_note": "No pinned notes yet. Drop the slide outline here when ready.",
        "type": "public",
    },
    {
        "slug": "admin-planning",
        "name": "admin-planning",
        "description": "Private coordination channel for demo grading checklist and deployment.",
        "pinned_note": "Keep staging credentials in .env only.",
        "type": "private",
    },
]


def seed_database() -> None:
    init_db()
    db = SessionLocal()
    try:
        user_by_email: dict[str, User] = {}
        for item in DEMO_USERS:
            user = db.scalar(select(User).where(User.email == item["email"]))
            if user is None:
                user = User(
                    name=item["name"],
                    email=item["email"],
                    hashed_password=hash_password(item["password"]),
                    role=item["role"],
                    title=item["title"],
                    avatar_color=item["avatar_color"],
                )
                db.add(user)
                db.flush()
            user_by_email[item["email"]] = user

        channel_by_slug: dict[str, Channel] = {}
        zara = user_by_email["zara@hearth.edu"]
        ali = user_by_email["ali@hearth.edu"]
        sana = user_by_email["sana@hearth.edu"]
        bilal = user_by_email["bilal@hearth.edu"]

        for ch_item in DEMO_CHANNELS:
            ch = db.scalar(select(Channel).where(Channel.slug == ch_item["slug"]))
            if ch is None:
                ch = Channel(
                    name=ch_item["name"],
                    slug=ch_item["slug"],
                    description=ch_item["description"],
                    pinned_note=ch_item["pinned_note"],
                    type=ch_item["type"],
                    created_by=zara.id,
                )
                db.add(ch)
                db.flush()

                members = [zara, ali] if ch.type == "private" else [zara, ali, sana, bilal]
                for member in members:
                    db.add(ChannelMember(channel_id=ch.id, user_id=member.id))
            channel_by_slug[ch.slug] = ch

        existing_msg_count = db.query(Message).count()
        if existing_msg_count == 0:
            general = channel_by_slug["capstone-general"]
            seed_messages = [
                (general.id, sana.id, "Hey everyone! Just finished exporting the updated room-booking cards from Figma.", False, False),
                (general.id, zara.id, "Love how clean that looks! Pulling the spacing tokens into the frontend tonight.", True, False),
                (general.id, ali.id, "Morning team! Good news: the live occupancy WebSocket endpoint is finally stable on staging.", False, False),
                (general.id, bilal.id, "Quick heads up — I tested the floor map on two older Android phones in the lab and scrolling was super smooth.", False, False),
            ]
            for cid, uid, text, edited, deleted in seed_messages:
                db.add(Message(channel_id=cid, sender_id=uid, text=text, edited=edited, deleted=deleted))

        db.commit()
        print("Seed completed: 4 demo users (password: password123), 6 channels, and starter messages.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
