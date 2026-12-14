"""Phase 2 Marketplace API tests using an isolated temporary SQLite database."""

import os
import tempfile
import unittest
from datetime import datetime, timezone

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models import Booking, Member, Offer, Rating, Slot
from app.seed import seed_database


class TestPhase2Marketplace(unittest.TestCase):
    """Verify GET /api/offers search, filters, sorting, ratings, and slot availability."""

    @classmethod
    def setUpClass(cls):
        cls._tmpdir = tempfile.TemporaryDirectory()
        db_path = os.path.join(cls._tmpdir.name, "test_hunarsetu.db")
        cls.engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})

        @event.listens_for(cls.engine, "connect")
        def _pragma(dbapi_conn, _):
            cur = dbapi_conn.cursor()
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()

        Base.metadata.create_all(bind=cls.engine)
        cls.TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=cls.engine)

        db = cls.TestingSessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()

        def override_get_db():
            db = cls.TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.clear()
        cls.engine.dispose()
        cls._tmpdir.cleanup()

    def test_01_all_seeded_offers_load(self):
        res = self.client.get("/api/offers")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 14)
        for offer in data:
            self.assertEqual(offer["open_slots_count"], 3)
            self.assertIn(offer["level"], {"Beginner", "Intermediate", "Advanced"})
            self.assertIn(offer["duration_minutes"], {30, 60})
            self.assertTrue(1 <= offer["credit_cost"] <= 5)

    def test_02_search_by_title_case_insensitive(self):
        res = self.client.get("/api/offers", params={"search": "fastapi"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 1)
        self.assertIn("FastAPI", data[0]["title"])

    def test_03_search_by_mentor_case_insensitive(self):
        res = self.client.get("/api/offers", params={"search": "diya"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 2)
        self.assertTrue(all(o["mentor_name"] == "Diya Nair" for o in data))

    def test_04_filter_by_category(self):
        res = self.client.get("/api/offers", params={"category": "Design"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 3)
        self.assertTrue(all(o["category"] == "Design" for o in data))

    def test_05_filter_by_level(self):
        res = self.client.get("/api/offers", params={"level": "Advanced"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 2)
        self.assertTrue(all(o["level"] == "Advanced" for o in data))

    def test_06_search_plus_category(self):
        res = self.client.get("/api/offers", params={"search": "git", "category": "Programming"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 1)
        self.assertIn("Git", data[0]["title"])

    def test_07_search_plus_level(self):
        res = self.client.get("/api/offers", params={"search": "kabir", "level": "Beginner"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["mentor_name"], "Kabir Verma")
        self.assertEqual(data[0]["level"], "Beginner")

    def test_08_category_plus_level(self):
        res = self.client.get("/api/offers", params={"category": "Programming", "level": "Intermediate"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 2)
        self.assertTrue(all(o["category"] == "Programming" and o["level"] == "Intermediate" for o in data))

    def test_09_search_plus_category_plus_level(self):
        res = self.client.get(
            "/api/offers",
            params={"search": "react", "category": "Programming", "level": "Intermediate"},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 1)
        self.assertIn("React", data[0]["title"])

    def test_10_sort_cost_asc(self):
        res = self.client.get("/api/offers", params={"sort": "cost_asc"})
        self.assertEqual(res.status_code, 200)
        costs = [o["credit_cost"] for o in res.json()]
        self.assertEqual(costs, sorted(costs))

    def test_11_sort_with_filters_active(self):
        res = self.client.get(
            "/api/offers",
            params={"category": "Programming", "sort": "cost_asc"},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 4)
        costs = [o["credit_cost"] for o in data]
        self.assertEqual(costs, sorted(costs))

    def test_12_rating_sort_and_fully_booked_detection(self):
        """Temporarily add ratings & bookings in test DB to verify rating_desc and open_slots_count==0."""
        db = self.TestingSessionLocal()
        try:
            offers = db.query(Offer).order_by(Offer.id.asc()).all()
            members = db.query(Member).order_by(Member.id.asc()).all()
            offer_a, offer_b = offers[0], offers[1]
            offer_a_id, offer_b_id = offer_a.id, offer_b.id
            learner = members[-1]  # Ananya Gupta (not mentor of offer_a or offer_b)

            # Occupy all 3 slots of offer_a so it becomes Fully Booked
            slots_a = db.query(Slot).filter(Slot.offer_id == offer_a.id).all()
            for idx, slot in enumerate(slots_a):
                b = Booking(
                    booking_code=f"HS-TEST-A{idx}",
                    offer_id=offer_a.id,
                    slot_id=slot.id,
                    learner_id=learner.id,
                    mentor_id=offer_a.mentor_id,
                    credit_cost=offer_a.credit_cost,
                    status="Completed" if idx == 0 else "Booked",
                    created_at=datetime.now(timezone.utc),
                    completed_at=datetime.now(timezone.utc) if idx == 0 else None,
                )
                db.add(b)
                db.flush()
                if idx == 0:
                    db.add(
                        Rating(
                            booking_id=b.id,
                            offer_id=offer_a.id,
                            learner_id=learner.id,
                            score=3,
                            created_at=datetime.now(timezone.utc),
                        )
                    )

            # Add a higher rating (5) to offer_b
            slot_b = db.query(Slot).filter(Slot.offer_id == offer_b.id).first()
            b_b = Booking(
                booking_code="HS-TEST-B0",
                offer_id=offer_b.id,
                slot_id=slot_b.id,
                learner_id=learner.id,
                mentor_id=offer_b.mentor_id,
                credit_cost=offer_b.credit_cost,
                status="Completed",
                created_at=datetime.now(timezone.utc),
                completed_at=datetime.now(timezone.utc),
            )
            db.add(b_b)
            db.flush()
            db.add(
                Rating(
                    booking_id=b_b.id,
                    offer_id=offer_b.id,
                    learner_id=learner.id,
                    score=5,
                    created_at=datetime.now(timezone.utc),
                )
            )
            db.commit()
        finally:
            db.close()

        res = self.client.get("/api/offers", params={"sort": "rating_desc"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data[0]["id"], offer_b_id)
        self.assertEqual(data[0]["average_rating"], 5.0)
        self.assertEqual(data[1]["id"], offer_a_id)
        self.assertEqual(data[1]["average_rating"], 3.0)
        self.assertEqual(data[1]["open_slots_count"], 0)
        self.assertIsNone(data[2]["average_rating"])

    def test_13_invalid_query_params_rejected(self):
        res_level = self.client.get("/api/offers", params={"level": "Expert"})
        self.assertEqual(res_level.status_code, 422)
        res_sort = self.client.get("/api/offers", params={"sort": "random"})
        self.assertEqual(res_sort.status_code, 422)


if __name__ == "__main__":
    unittest.main()
