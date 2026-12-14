"""Seed fictional demo members, skill offers, and future time slots."""

from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models import Member, Offer, Slot

DEMO_MEMBERS = [
    {"name": "Aarav Sharma"},
    {"name": "Diya Nair"},
    {"name": "Kabir Verma"},
    {"name": "Meera Iyer"},
    {"name": "Rohan Kulkarni"},
    {"name": "Ananya Gupta"},
]

# 14 fictional skill offers (minimum 12 required)
SEED_OFFERS = [
    {
        "mentor_name": "Aarav Sharma",
        "title": "Python FastAPI Fundamentals & REST Design",
        "category": "Programming",
        "level": "Beginner",
        "duration_minutes": 60,
        "credit_cost": 3,
        "slot_offsets_hours": [(4, 10), (26, 14), (50, 16)],
    },
    {
        "mentor_name": "Aarav Sharma",
        "title": "SQLite Schema Design & Query Optimization",
        "category": "Programming",
        "level": "Intermediate",
        "duration_minutes": 30,
        "credit_cost": 2,
        "slot_offsets_hours": [(6, 11), (30, 15), (74, 10)],
    },
    {
        "mentor_name": "Diya Nair",
        "title": "UI/UX Wireframing & Figma Auto-Layout",
        "category": "Design",
        "level": "Beginner",
        "duration_minutes": 60,
        "credit_cost": 3,
        "slot_offsets_hours": [(5, 13), (28, 11), (52, 17)],
    },
    {
        "mentor_name": "Diya Nair",
        "title": "Accessible Color Systems & Dark Mode Tokens",
        "category": "Design",
        "level": "Intermediate",
        "duration_minutes": 30,
        "credit_cost": 2,
        "slot_offsets_hours": [(8, 16), (34, 12), (80, 14)],
    },
    {
        "mentor_name": "Kabir Verma",
        "title": "Data Cleaning & Exploratory Analysis with Pandas",
        "category": "Data & AI",
        "level": "Beginner",
        "duration_minutes": 60,
        "credit_cost": 4,
        "slot_offsets_hours": [(7, 15), (32, 10), (56, 18)],
    },
    {
        "mentor_name": "Kabir Verma",
        "title": "Prompt Engineering for Coding Workflows",
        "category": "Data & AI",
        "level": "Intermediate",
        "duration_minutes": 30,
        "credit_cost": 2,
        "slot_offsets_hours": [(9, 12), (40, 16), (90, 11)],
    },
    {
        "mentor_name": "Meera Iyer",
        "title": "React State Management & Custom Hooks",
        "category": "Programming",
        "level": "Intermediate",
        "duration_minutes": 60,
        "credit_cost": 4,
        "slot_offsets_hours": [(10, 14), (36, 17), (64, 11)],
    },
    {
        "mentor_name": "Meera Iyer",
        "title": "Tailwind CSS Responsive Grid & Layout Patterns",
        "category": "Design",
        "level": "Beginner",
        "duration_minutes": 30,
        "credit_cost": 1,
        "slot_offsets_hours": [(12, 10), (44, 15), (72, 16)],
    },
    {
        "mentor_name": "Rohan Kulkarni",
        "title": "Git Branching, Rebasing & Clean Pull Requests",
        "category": "Programming",
        "level": "Beginner",
        "duration_minutes": 30,
        "credit_cost": 1,
        "slot_offsets_hours": [(14, 11), (46, 14), (96, 15)],
    },
    {
        "mentor_name": "Rohan Kulkarni",
        "title": "System Design Basics for Campus Placements",
        "category": "Career",
        "level": "Advanced",
        "duration_minutes": 60,
        "credit_cost": 5,
        "slot_offsets_hours": [(16, 17), (48, 18), (100, 17)],
    },
    {
        "mentor_name": "Ananya Gupta",
        "title": "Technical Presentation & Hackathon Pitching",
        "category": "Communication",
        "level": "Beginner",
        "duration_minutes": 30,
        "credit_cost": 2,
        "slot_offsets_hours": [(18, 12), (54, 13), (84, 15)],
    },
    {
        "mentor_name": "Ananya Gupta",
        "title": "Resume Review & Behavioral Interview Practice",
        "category": "Career",
        "level": "Intermediate",
        "duration_minutes": 60,
        "credit_cost": 3,
        "slot_offsets_hours": [(20, 16), (60, 14), (110, 12)],
    },
    {
        "mentor_name": "Kabir Verma",
        "title": "Intro to Machine Learning Evaluation Metrics",
        "category": "Data & AI",
        "level": "Advanced",
        "duration_minutes": 60,
        "credit_cost": 5,
        "slot_offsets_hours": [(22, 15), (66, 17), (120, 14)],
    },
    {
        "mentor_name": "Meera Iyer",
        "title": "Debugging Frontend API Calls with Browser DevTools",
        "category": "Productivity",
        "level": "Beginner",
        "duration_minutes": 30,
        "credit_cost": 1,
        "slot_offsets_hours": [(24, 11), (70, 13), (108, 16)],
    },
]


def _next_clean_hour(base: datetime) -> datetime:
    """Round base UTC timestamp up to the next whole hour."""
    return (base + timedelta(hours=1)).replace(minute=0, second=0, microsecond=0)


def seed_database(db: Session) -> None:
    """Populate initial fictional members, offers, and future slots if empty."""
    if db.query(Member).count() > 0:
        return

    now = _next_clean_hour(datetime.now(timezone.utc))
    member_map: dict[str, Member] = {}

    for item in DEMO_MEMBERS:
        member = Member(name=item["name"], starting_credits=10)
        db.add(member)
        db.flush()
        member_map[member.name] = member

    for offer_data in SEED_OFFERS:
        mentor = member_map[offer_data["mentor_name"]]
        offer = Offer(
            mentor_id=mentor.id,
            title=offer_data["title"],
            category=offer_data["category"],
            level=offer_data["level"],
            duration_minutes=offer_data["duration_minutes"],
            credit_cost=offer_data["credit_cost"],
        )
        db.add(offer)
        db.flush()

        for hours_ahead, _ in offer_data["slot_offsets_hours"]:
            start_at = now + timedelta(hours=hours_ahead)
            end_at = start_at + timedelta(minutes=offer.duration_minutes)
            slot = Slot(
                offer_id=offer.id,
                start_at=start_at,
                end_at=end_at,
                is_active=True,
            )
            db.add(slot)

    db.commit()
