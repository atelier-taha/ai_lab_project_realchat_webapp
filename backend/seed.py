"""Database seed runner — demo users, channels, and messages will be added in Phase 2."""

from app.utils.database import init_db


def main() -> None:
    init_db()
    print("Database tables created. Demo seed data will be populated once auth & channels are added.")


if __name__ == "__main__":
    main()
