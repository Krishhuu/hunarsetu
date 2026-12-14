"""Phase 6 Demo Reset, Security, and Persistence tests using isolated SQLite databases."""

import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models import Booking, LedgerEntry, Member, Offer, Rating, Slot
from app.seed import seed_database


class TestPhase6ResetSecurity(unittest.TestCase):
    """Verify safe demo reset, production guards, token protection, and persistence."""

    def setUp(self):
        self._tmpdir = tempfile.TemporaryDirectory()
        self.db_path = os.path.join(self._tmpdir.name, "test_phase6.db")
        self.engine = create_engine(f"sqlite:///{self.db_path}", connect_args={"check_same_thread": False})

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

    def _mutate_state(self):
        members = {m["name"]: m for m in self.client.get("/api/members").json()}
        ananya = members["Ananya Gupta"]
        diya = members["Diya Nair"]
        future_iso = (datetime.now(timezone.utc) + timedelta(hours=15)).replace(
            minute=0, second=0, microsecond=0
        ).isoformat()
        # Create custom offer as Diya
        offer_res = self.client.post(
            "/api/offers",
            json={
                "mentor_id": diya["id"],
                "title": "Custom Temp Offer",
                "category": "Design",
                "level": "Beginner",
                "duration_minutes": 30,
                "credit_cost": 2,
                "slot_starts": [future_iso],
            },
        )
        self.assertEqual(offer_res.status_code, 201)
        slot_id = offer_res.json()["slots"][0]["id"]
        # Book it as Ananya
        book_res = self.client.post(
            "/api/bookings",
            json={"member_id": ananya["id"], "slot_id": slot_id},
        )
        self.assertEqual(book_res.status_code, 201)

    def test_01_demo_reset_restores_clean_seed_state(self):
        self._mutate_state()
        self.assertEqual(len(self.client.get("/api/offers").json()), 15)

        with patch.dict(os.environ, {"ENVIRONMENT": "development", "ENABLE_DEMO_RESET": "true", "DEMO_RESET_TOKEN": ""}):
            res = self.client.post("/api/demo/reset")
            self.assertEqual(res.status_code, 200, res.text)
            data = res.json()
            self.assertEqual(data["members_count"], 6)
            self.assertEqual(data["offers_count"], 14)
            self.assertEqual(data["slots_count"], 42)

        members = self.client.get("/api/members").json()
        self.assertEqual(len(members), 6)
        self.assertTrue(all(m["balance"] == 10 for m in members))

        db = self.TestingSessionLocal()
        try:
            self.assertEqual(db.query(Booking).count(), 0)
            self.assertEqual(db.query(LedgerEntry).count(), 0)
            self.assertEqual(db.query(Rating).count(), 0)
            self.assertEqual(db.query(Offer).count(), 14)
            self.assertEqual(db.query(Slot).count(), 42)
        finally:
            db.close()

    def test_02_demo_reset_disabled_in_production_by_default(self):
        self._mutate_state()
        with patch.dict(os.environ, {"ENVIRONMENT": "production"}, clear=False):
            os.environ.pop("ENABLE_DEMO_RESET", None)
            health = self.client.get("/api/health").json()
            self.assertFalse(health["demo_reset_enabled"])

            res = self.client.post("/api/demo/reset")
            self.assertEqual(res.status_code, 403)

        # Data must remain intact
        self.assertEqual(len(self.client.get("/api/offers").json()), 15)

    def test_03_demo_reset_requires_matching_secret_token_when_configured(self):
        self._mutate_state()
        with patch.dict(
            os.environ,
            {"ENVIRONMENT": "production", "ENABLE_DEMO_RESET": "true", "DEMO_RESET_TOKEN": "super-secret-token"},
        ):
            # Missing token -> 403
            r_missing = self.client.post("/api/demo/reset")
            self.assertEqual(r_missing.status_code, 403)

            # Wrong token -> 403
            r_wrong = self.client.post("/api/demo/reset", headers={"X-Demo-Reset-Token": "wrong"})
            self.assertEqual(r_wrong.status_code, 403)

            # Health does not leak secret token
            health_text = self.client.get("/api/health").text
            self.assertNotIn("super-secret-token", health_text)

            # Valid token -> 200
            r_ok = self.client.post("/api/demo/reset", headers={"X-Demo-Reset-Token": "super-secret-token"})
            self.assertEqual(r_ok.status_code, 200)
            self.assertEqual(r_ok.json()["offers_count"], 14)

    def test_04_seed_does_not_overwrite_existing_data_on_reinit(self):
        self._mutate_state()
        db = self.TestingSessionLocal()
        try:
            seed_database(db)  # Should be a no-op since members already exist
            self.assertEqual(db.query(Offer).count(), 15)
            self.assertEqual(db.query(Booking).count(), 1)
        finally:
            db.close()


if __name__ == "__main__":
    unittest.main()
