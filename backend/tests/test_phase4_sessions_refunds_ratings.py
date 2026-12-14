"""Phase 4 My Sessions, Cancellation/Refunds, Completion, and Ratings tests."""

import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models import Booking, LedgerEntry, Member, Offer, Rating, Slot
from app.seed import seed_database
from app.services.booking_service import cancel_booking, complete_booking, preview_cancellation


class TestPhase4SessionsRefundsRatings(unittest.TestCase):
    """Verify cancellation refund boundaries, completion earnings, and one-time ratings."""

    def setUp(self):
        self._tmpdir = tempfile.TemporaryDirectory()
        db_path = os.path.join(self._tmpdir.name, "test_phase4.db")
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

    def _offers(self):
        return self.client.get("/api/offers").json()

    def _book(self, learner_id: int, slot_id: int):
        res = self.client.post("/api/bookings", json={"member_id": learner_id, "slot_id": slot_id})
        self.assertEqual(res.status_code, 201, res.text)
        return res.json()

    # --- CANCELLATION & REFUNDS ---

    def test_01_full_refund_more_than_2_hours_before_start_and_slot_released(self):
        """Tests 1, 11, 12: >2h before start -> 100% refund, slot released, wallet reconciles."""
        members = self._members()
        learner = members["Ananya Gupta"]
        offer = next(o for o in self._offers() if o["credit_cost"] == 5 and o["mentor_id"] != learner["id"])
        slot = offer["slots"][0]
        booking = self._book(learner["id"], slot["id"])
        self.assertEqual(booking["remaining_balance"], 5)

        # Cancel via API (>2h before start since seeded slots are >=4h ahead)
        preview = self.client.get(
            f"/api/bookings/{booking['id']}/cancel-preview",
            params={"member_id": learner["id"]},
        )
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(preview.json()["refund_amount"], 5)
        self.assertEqual(preview.json()["balance_after_refund"], 10)

        res = self.client.post(
            f"/api/bookings/{booking['id']}/cancel",
            json={"member_id": learner["id"]},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "Cancelled")
        self.assertEqual(data["refund_amount"], 5)
        self.assertEqual(data["remaining_balance"], 10)

        # Wallet has original -5 booking and +5 refund
        wallet = self.client.get(f"/api/wallet/{learner['id']}").json()
        self.assertEqual(wallet["current_balance"], 10)
        self.assertEqual(len(wallet["ledger"]), 2)
        self.assertEqual({e["transaction_type"] for e in wallet["ledger"]}, {"booking", "refund"})

        # Slot is available again (another learner can book it!)
        other = members["Diya Nair"]
        rebook = self.client.post("/api/bookings", json={"member_id": other["id"], "slot_id": slot["id"]})
        self.assertEqual(rebook.status_code, 201)

    def test_02_exact_2_hours_boundary_full_refund(self):
        """Test 2: Exactly 2 hours before start -> 100% refund."""
        members = self._members()
        learner = members["Ananya Gupta"]
        offer = next(o for o in self._offers() if o["credit_cost"] == 5 and o["mentor_id"] != learner["id"])
        booking = self._book(learner["id"], offer["slots"][0]["id"])
        slot_start = datetime.fromisoformat(booking["slot_start_at"].replace("Z", "+00:00"))

        db = self.TestingSessionLocal()
        try:
            exact_2h_before = slot_start - timedelta(hours=2)
            out = cancel_booking(db, booking["id"], learner["id"], now_provider=lambda: exact_2h_before)
            self.assertEqual(out.refund_amount, 5)
            self.assertEqual(out.remaining_balance, 10)
        finally:
            db.close()

    def test_03_less_than_2_hours_half_refund_floored(self):
        """Tests 3, 4: <2h before start -> floor(cost / 2) for odd (5->2) and even (4->2)."""
        members = self._members()
        learner = members["Ananya Gupta"]
        offer_5 = next(o for o in self._offers() if o["credit_cost"] == 5 and o["mentor_id"] != learner["id"])
        offer_4 = next(o for o in self._offers() if o["credit_cost"] == 4 and o["mentor_id"] != learner["id"])

        b5 = self._book(learner["id"], offer_5["slots"][0]["id"])
        b4 = self._book(learner["id"], offer_4["slots"][0]["id"])

        db = self.TestingSessionLocal()
        try:
            s5 = datetime.fromisoformat(b5["slot_start_at"].replace("Z", "+00:00"))
            out5 = cancel_booking(db, b5["id"], learner["id"], now_provider=lambda: s5 - timedelta(minutes=90))
            self.assertEqual(out5.refund_amount, 2)  # floor(5/2) = 2
            self.assertEqual(out5.non_refunded_amount, 3)

            s4 = datetime.fromisoformat(b4["slot_start_at"].replace("Z", "+00:00"))
            out4 = cancel_booking(db, b4["id"], learner["id"], now_provider=lambda: s4 - timedelta(minutes=90))
            self.assertEqual(out4.refund_amount, 2)  # floor(4/2) = 2
        finally:
            db.close()

    def test_04_zero_refund_for_1_credit_under_2_hours_no_fake_ledger_entry(self):
        """Test 5: 1-credit session <2h before start -> 0 refund and no fake positive ledger entry."""
        members = self._members()
        learner = members["Ananya Gupta"]
        offer_1 = next(o for o in self._offers() if o["credit_cost"] == 1 and o["mentor_id"] != learner["id"])
        b1 = self._book(learner["id"], offer_1["slots"][0]["id"])

        db = self.TestingSessionLocal()
        try:
            s1 = datetime.fromisoformat(b1["slot_start_at"].replace("Z", "+00:00"))
            out1 = cancel_booking(db, b1["id"], learner["id"], now_provider=lambda: s1 - timedelta(minutes=45))
            self.assertEqual(out1.refund_amount, 0)
            self.assertEqual(out1.remaining_balance, 9)
        finally:
            db.close()

        wallet = self.client.get(f"/api/wallet/{learner['id']}").json()
        self.assertEqual(wallet["current_balance"], 9)
        self.assertEqual(len(wallet["ledger"]), 1)  # Only the original -1 booking entry!

    def test_05_cancellation_rejections_and_duplicate_cancel(self):
        """Tests 6, 7, 8, 9, 10: After start, Completed, already Cancelled, wrong learner, duplicate."""
        members = self._members()
        learner = members["Ananya Gupta"]
        other = members["Rohan Kulkarni"]
        offer = next(o for o in self._offers() if o["mentor_id"] != learner["id"])
        b = self._book(learner["id"], offer["slots"][0]["id"])
        slot_start = datetime.fromisoformat(b["slot_start_at"].replace("Z", "+00:00"))

        # Wrong learner rejected via API (403)
        res_other = self.client.post(f"/api/bookings/{b['id']}/cancel", json={"member_id": other["id"]})
        self.assertEqual(res_other.status_code, 403)

        # After session start rejected
        db = self.TestingSessionLocal()
        try:
            with self.assertRaises(HTTPException) as ctx:
                cancel_booking(db, b["id"], learner["id"], now_provider=lambda: slot_start + timedelta(minutes=5))
            self.assertEqual(ctx.exception.status_code, 400)
        finally:
            db.close()

        # Valid cancel
        res_ok = self.client.post(f"/api/bookings/{b['id']}/cancel", json={"member_id": learner["id"]})
        self.assertEqual(res_ok.status_code, 200)

        # Duplicate cancel rejected (no duplicate refund)
        res_dup = self.client.post(f"/api/bookings/{b['id']}/cancel", json={"member_id": learner["id"]})
        self.assertEqual(res_dup.status_code, 400)

        # Completed booking cannot be cancelled
        b2 = self._book(learner["id"], offer["slots"][1]["id"])
        s2_start = datetime.fromisoformat(b2["slot_start_at"].replace("Z", "+00:00"))
        db = self.TestingSessionLocal()
        try:
            complete_booking(db, b2["id"], offer["mentor_id"], now_provider=lambda: s2_start + timedelta(minutes=1))
        finally:
            db.close()

        res_comp_cancel = self.client.post(f"/api/bookings/{b2['id']}/cancel", json={"member_id": learner["id"]})
        self.assertEqual(res_comp_cancel.status_code, 400)

    # --- COMPLETION & MENTOR EARNINGS ---

    def test_06_completion_rules_and_mentor_earnings(self):
        """Tests 14, 15, 16, 17, 18, 19, 20, 21: Completion after start, rejections, mentor vs learner wallet."""
        members = self._members()
        learner = members["Ananya Gupta"]
        other = members["Rohan Kulkarni"]
        offer = next(o for o in self._offers() if o["credit_cost"] == 3 and o["mentor_id"] != learner["id"])
        mentor_id = offer["mentor_id"]
        b = self._book(learner["id"], offer["slots"][0]["id"])
        slot_start = datetime.fromisoformat(b["slot_start_at"].replace("Z", "+00:00"))

        # Before start time rejected (via API since slot is in the future)
        res_early = self.client.post(f"/api/bookings/{b['id']}/complete", json={"member_id": mentor_id})
        self.assertEqual(res_early.status_code, 400)
        self.assertIn("before", res_early.json()["detail"].lower())

        # Non-mentor rejected (403)
        res_non_mentor = self.client.post(f"/api/bookings/{b['id']}/complete", json={"member_id": other["id"]})
        self.assertEqual(res_non_mentor.status_code, 403)

        # Complete at/after start time
        db = self.TestingSessionLocal()
        try:
            comp = complete_booking(db, b["id"], mentor_id, now_provider=lambda: slot_start)
            self.assertEqual(comp.status, "Completed")
            self.assertEqual(comp.credits_earned, 3)
            self.assertEqual(comp.mentor_balance, 13)

            # Duplicate completion rejected
            with self.assertRaises(HTTPException) as ctx:
                complete_booking(db, b["id"], mentor_id, now_provider=lambda: slot_start + timedelta(minutes=10))
            self.assertEqual(ctx.exception.status_code, 400)
        finally:
            db.close()

        # Verify mentor wallet earned +3, learner wallet did NOT earn
        mentor_wallet = self.client.get(f"/api/wallet/{mentor_id}").json()
        self.assertEqual(mentor_wallet["current_balance"], 13)
        self.assertEqual(mentor_wallet["total_earned"], 3)

        learner_wallet = self.client.get(f"/api/wallet/{learner['id']}").json()
        self.assertEqual(learner_wallet["current_balance"], 7)
        self.assertEqual(learner_wallet["total_earned"], 0)

        # Cancelled booking cannot be completed
        b_canc = self._book(learner["id"], offer["slots"][1]["id"])
        self.client.post(f"/api/bookings/{b_canc['id']}/cancel", json={"member_id": learner["id"]})
        s_canc_start = datetime.fromisoformat(b_canc["slot_start_at"].replace("Z", "+00:00"))
        db = self.TestingSessionLocal()
        try:
            with self.assertRaises(HTTPException) as ctx:
                complete_booking(db, b_canc["id"], mentor_id, now_provider=lambda: s_canc_start + timedelta(minutes=1))
            self.assertEqual(ctx.exception.status_code, 400)
        finally:
            db.close()

    # --- RATINGS ---

    def test_07_ratings_lifecycle_and_marketplace_update(self):
        """Tests 23-31: Completed rating, Booked/Cancelled/wrong-learner/range/duplicate rejections, Marketplace avg."""
        members = self._members()
        learner1 = members["Ananya Gupta"]
        learner2 = members["Rohan Kulkarni"]
        offer = next(o for o in self._offers() if o["credit_cost"] <= 3 and o["mentor_id"] not in (learner1["id"], learner2["id"]))

        # Booked session cannot be rated
        b1 = self._book(learner1["id"], offer["slots"][0]["id"])
        r_booked = self.client.post(
            f"/api/bookings/{b1['id']}/rating",
            json={"member_id": learner1["id"], "score": 5},
        )
        self.assertEqual(r_booked.status_code, 400)

        # Cancelled session cannot be rated
        b_canc = self._book(learner2["id"], offer["slots"][1]["id"])
        self.client.post(f"/api/bookings/{b_canc['id']}/cancel", json={"member_id": learner2["id"]})
        r_canc = self.client.post(
            f"/api/bookings/{b_canc['id']}/rating",
            json={"member_id": learner2["id"], "score": 4},
        )
        self.assertEqual(r_canc.status_code, 400)

        # Complete b1 and b2
        s1_start = datetime.fromisoformat(b1["slot_start_at"].replace("Z", "+00:00"))
        b2 = self._book(learner2["id"], offer["slots"][2]["id"])
        s2_start = datetime.fromisoformat(b2["slot_start_at"].replace("Z", "+00:00"))
        db = self.TestingSessionLocal()
        try:
            complete_booking(db, b1["id"], offer["mentor_id"], now_provider=lambda: s1_start + timedelta(minutes=5))
            complete_booking(db, b2["id"], offer["mentor_id"], now_provider=lambda: s2_start + timedelta(minutes=5))
        finally:
            db.close()

        # Wrong learner cannot rate b1
        r_wrong = self.client.post(
            f"/api/bookings/{b1['id']}/rating",
            json={"member_id": learner2["id"], "score": 5},
        )
        self.assertEqual(r_wrong.status_code, 403)

        # Out-of-range score rejected (0 and 6)
        self.assertEqual(
            self.client.post(f"/api/bookings/{b1['id']}/rating", json={"member_id": learner1["id"], "score": 0}).status_code,
            422,
        )
        self.assertEqual(
            self.client.post(f"/api/bookings/{b1['id']}/rating", json={"member_id": learner1["id"], "score": 6}).status_code,
            422,
        )

        # Valid ratings: 5 and 4 -> avg 4.5, count 2
        r1 = self.client.post(f"/api/bookings/{b1['id']}/rating", json={"member_id": learner1["id"], "score": 5})
        self.assertEqual(r1.status_code, 201)
        self.assertEqual(r1.json()["offer_average_rating"], 5.0)
        self.assertEqual(r1.json()["offer_rating_count"], 1)

        # Duplicate rating rejected (409)
        r_dup = self.client.post(f"/api/bookings/{b1['id']}/rating", json={"member_id": learner1["id"], "score": 1})
        self.assertEqual(r_dup.status_code, 409)

        r2 = self.client.post(f"/api/bookings/{b2['id']}/rating", json={"member_id": learner2["id"], "score": 4})
        self.assertEqual(r2.status_code, 201)
        self.assertEqual(r2.json()["offer_average_rating"], 4.5)
        self.assertEqual(r2.json()["offer_rating_count"], 2)

        # Marketplace reflects updated average rating and rating count
        updated_offer = next(o for o in self._offers() if o["id"] == offer["id"])
        self.assertEqual(updated_offer["average_rating"], 4.5)
        self.assertEqual(updated_offer["rating_count"], 2)


if __name__ == "__main__":
    unittest.main()
