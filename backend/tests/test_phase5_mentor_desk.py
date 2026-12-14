"""Phase 5 Mentor Desk tests using an isolated temporary SQLite database."""

import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models import Offer, Slot
from app.seed import seed_database


class TestPhase5MentorDesk(unittest.TestCase):
    """Verify offer creation, mentor incoming bookings, and completion integration."""

    def setUp(self):
        self._tmpdir = tempfile.TemporaryDirectory()
        db_path = os.path.join(self._tmpdir.name, "test_phase5.db")
        self.engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})

        @event.listens_for(self.engine, "connect")
        def _pragma(dbapi_conn, _):
            cur = dbapi_conn.cursor()
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()

        Base.metadata.create_all(bind=self.engine)
        self.TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)

        db = self.TestingSessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()

        def override_get_db():
            db = self.TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.clear()
        self.engine.dispose()
        self._tmpdir.cleanup()

    def _members(self):
        return {m["name"]: m for m in self.client.get("/api/members").json()}

    def _future_iso(self, hours: int) -> str:
        return (datetime.now(timezone.utc) + timedelta(hours=hours)).replace(
            minute=0, second=0, microsecond=0
        ).isoformat()

    def test_01_create_offer_multiple_slots_marketplace_and_self_book_blocked(self):
        """Tests 1, 2, 3, 16, 17: Create offer with multiple slots, appears in marketplace, self-book blocked."""
        members = self._members()
        ananya = members["Ananya Gupta"]
        s1 = self._future_iso(10)
        s2 = self._future_iso(20)

        res = self.client.post(
            "/api/offers",
            json={
                "mentor_id": ananya["id"],
                "title": "Docker & Containers Workshop",
                "category": "Programming",
                "level": "Intermediate",
                "duration_minutes": 60,
                "credit_cost": 4,
                "slot_starts": [s2, s1],
            },
        )
        self.assertEqual(res.status_code, 201, res.text)
        created = res.json()
        self.assertEqual(created["mentor_id"], ananya["id"])
        self.assertEqual(created["open_slots_count"], 2)
        self.assertEqual(len(created["slots"]), 2)

        # Appears in Marketplace and mentor-filtered offers
        all_offers = self.client.get("/api/offers").json()
        self.assertEqual(len(all_offers), 15)
        self.assertTrue(any(o["id"] == created["id"] for o in all_offers))

        mentor_offers = self.client.get("/api/offers", params={"mentor_id": ananya["id"]}).json()
        self.assertTrue(any(o["id"] == created["id"] for o in mentor_offers))

        # Mentor cannot book own newly created offer
        self_book = self.client.post(
            "/api/bookings",
            json={"member_id": ananya["id"], "slot_id": created["slots"][0]["id"]},
        )
        self.assertEqual(self_book.status_code, 400)

    def test_02_offer_validation_and_atomic_rollback(self):
        """Tests 4-15: Invalid fields, past/duplicate/naive slots, unknown mentor, atomic rollback."""
        members = self._members()
        ananya = members["Ananya Gupta"]
        valid_slot = self._future_iso(12)
        past_slot = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
        naive_slot = (datetime.now() + timedelta(hours=12)).replace(tzinfo=None).isoformat()

        invalid_payloads = [
            # Empty / whitespace title
            {
                "mentor_id": ananya["id"],
                "title": "   ",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [valid_slot],
            },
            # Invalid category
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "InvalidCat",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [valid_slot],
            },
            # Invalid level
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "Programming",
                "level": "Expert",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [valid_slot],
            },
            # Invalid duration
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 45,
                "credit_cost": 2,
                "slot_starts": [valid_slot],
            },
            # Credit cost < 1
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 0,
                "slot_starts": [valid_slot],
            },
            # Credit cost > 5
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 6,
                "slot_starts": [valid_slot],
            },
            # Missing availability slots
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [],
            },
            # Past slot
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [past_slot],
            },
            # Naive (non-timezone-aware) slot
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [naive_slot],
            },
            # Duplicate slots
            {
                "mentor_id": ananya["id"],
                "title": "Valid Title",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [valid_slot, valid_slot],
            },
            # Unknown mentor
            {
                "mentor_id": 99999,
                "title": "Valid Title",
                "category": "Programming",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [valid_slot],
            },
        ]

        for payload in invalid_payloads:
            res = self.client.post("/api/offers", json=payload)
            self.assertIn(res.status_code, (400, 404, 422), f"Expected failure for {payload}, got {res.status_code}")

        # Atomic rollback check: still only the 14 seeded offers and 42 seeded slots
        db = self.TestingSessionLocal()
        try:
            self.assertEqual(db.query(Offer).count(), 14)
            self.assertEqual(db.query(Slot).count(), 42)
        finally:
            db.close()

    def test_03_mentor_incoming_bookings_isolation_and_sorting(self):
        """Tests 18-22: Mentor sees only their incoming bookings, sorted earliest first, with accurate identities."""
        members = self._members()
        aarav = members["Aarav Sharma"]
        diya = members["Diya Nair"]
        rohan = members["Rohan Kulkarni"]

        offers = self.client.get("/api/offers").json()
        aarav_offer = next(o for o in offers if o["mentor_id"] == aarav["id"])
        diya_offer = next(o for o in offers if o["mentor_id"] == diya["id"])

        # Rohan books Aarav's slot[1] (later) and slot[0] (earlier), plus Diya's slot[0]
        self.client.post("/api/bookings", json={"member_id": rohan["id"], "slot_id": aarav_offer["slots"][1]["id"]})
        self.client.post("/api/bookings", json={"member_id": rohan["id"], "slot_id": aarav_offer["slots"][0]["id"]})
        self.client.post("/api/bookings", json={"member_id": rohan["id"], "slot_id": diya_offer["slots"][0]["id"]})

        aarav_incoming = self.client.get(
            "/api/bookings", params={"member_id": aarav["id"], "role": "mentor"}
        ).json()
        self.assertEqual(len(aarav_incoming), 2)
        self.assertTrue(all(b["mentor_id"] == aarav["id"] for b in aarav_incoming))
        self.assertTrue(all(b["learner_name"] == "Rohan Kulkarni" for b in aarav_incoming))
        # Earliest slot first
        self.assertLess(aarav_incoming[0]["slot_start_at"], aarav_incoming[1]["slot_start_at"])
        self.assertFalse(aarav_incoming[0]["is_completable"])

        # Diya sees only her 1 booking
        diya_incoming = self.client.get(
            "/api/bookings", params={"member_id": diya["id"], "role": "mentor"}
        ).json()
        self.assertEqual(len(diya_incoming), 1)
        self.assertEqual(diya_incoming[0]["mentor_id"], diya["id"])


if __name__ == "__main__":
    unittest.main()
