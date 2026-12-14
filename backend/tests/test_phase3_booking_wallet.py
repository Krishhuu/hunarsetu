"""Phase 3 Booking Engine & Credit Wallet tests using an isolated temporary SQLite database."""

import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models import Booking, LedgerEntry, Member, Offer, Slot
from app.seed import seed_database


class TestPhase3BookingWallet(unittest.TestCase):
    """Verify atomic booking transactions, all 10 validation rules, and ledger-backed wallets."""

    def setUp(self):
        self._tmpdir = tempfile.TemporaryDirectory()
        db_path = os.path.join(self._tmpdir.name, "test_phase3.db")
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

    def _get_members_by_name(self):
        return {m["name"]: m for m in self.client.get("/api/members").json()}

    def _get_offers(self):
        return self.client.get("/api/offers").json()

    def test_01_successful_booking_deduction_ledger_and_persistence(self):
        """Tests 1, 2, 3, 4, 18, 19: Successful booking, deduction, ledger entry, balance, persistence, member isolation."""
        members = self._get_members_by_name()
        learner = members["Ananya Gupta"]  # 10 credits
        other = members["Rohan Kulkarni"]  # 10 credits
        offers = self._get_offers()
        # First offer: Aarav Sharma's "Python FastAPI Fundamentals & REST Design", cost 3
        offer = offers[0]
        slot = offer["slots"][0]

        res = self.client.post(
            "/api/bookings",
            json={"member_id": learner["id"], "slot_id": slot["id"], "offer_id": offer["id"]},
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertTrue(data["booking_code"].startswith("HS-"))
        self.assertEqual(data["credit_cost"], 3)
        self.assertEqual(data["status"], "Booked")
        self.assertEqual(data["remaining_balance"], 7)

        # Wallet check for learner
        w_res = self.client.get(f"/api/wallet/{learner['id']}")
        self.assertEqual(w_res.status_code, 200)
        wallet = w_res.json()
        self.assertEqual(wallet["starting_credits"], 10)
        self.assertEqual(wallet["current_balance"], 7)
        self.assertEqual(wallet["total_spent"], 3)
        self.assertEqual(wallet["total_earned"], 0)
        self.assertEqual(len(wallet["ledger"]), 1)
        entry = wallet["ledger"][0]
        self.assertEqual(entry["transaction_type"], "booking")
        self.assertEqual(entry["amount"], -3)
        self.assertEqual(entry["booking_code"], data["booking_code"])
        self.assertIn(offer["title"], entry["description"])

        # Mentor does NOT earn credits on booking
        mentor_wallet = self.client.get(f"/api/wallet/{offer['mentor_id']}").json()
        self.assertEqual(mentor_wallet["current_balance"], 10)
        self.assertEqual(len(mentor_wallet["ledger"]), 0)

        # Other member's wallet is unaffected
        other_wallet = self.client.get(f"/api/wallet/{other['id']}").json()
        self.assertEqual(other_wallet["current_balance"], 10)
        self.assertEqual(len(other_wallet["ledger"]), 0)

        # Bookings list persistence check
        b_list = self.client.get("/api/bookings", params={"member_id": learner["id"]}).json()
        self.assertEqual(len(b_list), 1)
        self.assertEqual(b_list[0]["booking_code"], data["booking_code"])

    def test_02_insufficient_credits_rejected_and_wallet_unchanged(self):
        """Tests 5, 16, 17: Insufficient credits rejected, wallet and ledger unchanged."""
        members = self._get_members_by_name()
        learner = members["Ananya Gupta"]  # 10 credits
        offers = self._get_offers()

        # Book two 4-credit offers -> balance becomes 2
        four_credit_offers = [o for o in offers if o["credit_cost"] == 4]
        r1 = self.client.post(
            "/api/bookings",
            json={"member_id": learner["id"], "slot_id": four_credit_offers[0]["slots"][0]["id"]},
        )
        self.assertEqual(r1.status_code, 201)
        r2 = self.client.post(
            "/api/bookings",
            json={"member_id": learner["id"], "slot_id": four_credit_offers[1]["slots"][0]["id"]},
        )
        self.assertEqual(r2.status_code, 201)

        # Now balance is 2; attempt to book a 5-credit offer
        five_credit_offer = next(o for o in offers if o["credit_cost"] == 5)
        r3 = self.client.post(
            "/api/bookings",
            json={"member_id": learner["id"], "slot_id": five_credit_offer["slots"][0]["id"]},
        )
        self.assertEqual(r3.status_code, 400)
        self.assertIn("Insufficient credits", r3.json()["detail"])

        # Verify wallet balance still 2 and only 2 ledger entries
        wallet = self.client.get(f"/api/wallet/{learner['id']}").json()
        self.assertEqual(wallet["current_balance"], 2)
        self.assertEqual(len(wallet["ledger"]), 2)

    def test_03_three_active_bookings_allowed_fourth_rejected(self):
        """Tests 6, 7: 3 active bookings allowed, 4th rejected."""
        members = self._get_members_by_name()
        learner = members["Diya Nair"]  # 10 credits
        offers = self._get_offers()
        # Pick 4 non-overlapping 1-2 credit offers not owned by Diya
        candidates = [
            o for o in offers
            if o["mentor_id"] != learner["id"] and o["credit_cost"] <= 2
        ]
        self.assertGreaterEqual(len(candidates), 4)

        for i in range(3):
            res = self.client.post(
                "/api/bookings",
                json={"member_id": learner["id"], "slot_id": candidates[i]["slots"][0]["id"]},
            )
            self.assertEqual(res.status_code, 201, f"Booking {i+1} failed: {res.text}")

        # 4th active booking must fail
        res4 = self.client.post(
            "/api/bookings",
            json={"member_id": learner["id"], "slot_id": candidates[3]["slots"][0]["id"]},
        )
        self.assertEqual(res4.status_code, 400)
        self.assertIn("Maximum of 3 active bookings", res4.json()["detail"])

        wallet = self.client.get(f"/api/wallet/{learner['id']}").json()
        self.assertEqual(len(wallet["ledger"]), 3)

    def test_04_own_offer_rejected(self):
        """Test 8: Own-offer booking rejected."""
        members = self._get_members_by_name()
        aarav = members["Aarav Sharma"]
        aarav_offer = next(o for o in self._get_offers() if o["mentor_id"] == aarav["id"])

        res = self.client.post(
            "/api/bookings",
            json={"member_id": aarav["id"], "slot_id": aarav_offer["slots"][0]["id"]},
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("own skill offer", res.json()["detail"])

    def test_05_past_slot_rejected(self):
        """Test 9: Past slot rejected."""
        db = self.TestingSessionLocal()
        try:
            offer = db.query(Offer).first()
            learner = db.query(Member).filter(Member.id != offer.mentor_id).first()
            past_start = datetime.now(timezone.utc) - timedelta(hours=2)
            past_slot = Slot(
                offer_id=offer.id,
                start_at=past_start,
                end_at=past_start + timedelta(minutes=offer.duration_minutes),
                is_active=True,
            )
            db.add(past_slot)
            db.commit()
            db.refresh(past_slot)
            past_slot_id = past_slot.id
            learner_id = learner.id
        finally:
            db.close()

        res = self.client.post(
            "/api/bookings",
            json={"member_id": learner_id, "slot_id": past_slot_id},
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("past", res.json()["detail"].lower())

    def test_06_occupied_slot_and_two_learners_same_slot(self):
        """Tests 10, 11, 15: Already-booked slot, two learners same slot, duplicate submission."""
        members = self._get_members_by_name()
        learner1 = members["Ananya Gupta"]
        learner2 = members["Rohan Kulkarni"]
        offer = self._get_offers()[0]  # mentor Aarav
        slot_id = offer["slots"][0]["id"]

        r1 = self.client.post(
            "/api/bookings",
            json={"member_id": learner1["id"], "slot_id": slot_id},
        )
        self.assertEqual(r1.status_code, 201)

        # Duplicate submission by same learner
        r_dup = self.client.post(
            "/api/bookings",
            json={"member_id": learner1["id"], "slot_id": slot_id},
        )
        self.assertEqual(r_dup.status_code, 409)

        # Second learner attempting same slot
        r2 = self.client.post(
            "/api/bookings",
            json={"member_id": learner2["id"], "slot_id": slot_id},
        )
        self.assertEqual(r2.status_code, 409)
        self.assertIn("already occupied", r2.json()["detail"].lower())

        # Second learner's wallet remains untouched
        w2 = self.client.get(f"/api/wallet/{learner2['id']}").json()
        self.assertEqual(w2["current_balance"], 10)
        self.assertEqual(len(w2["ledger"]), 0)

    def test_07_overlapping_session_rejected_and_adjacent_allowed(self):
        """Test 12: Overlapping interval rejected; adjacent [start, end) allowed."""
        db = self.TestingSessionLocal()
        try:
            offers = db.query(Offer).order_by(Offer.id.asc()).all()
            learner = db.query(Member).filter(Member.name == "Ananya Gupta").first()
            # Use two offers not owned by Ananya
            offer1 = next(o for o in offers if o.mentor_id != learner.id and o.credit_cost <= 3)
            offer2 = next(o for o in offers if o.id != offer1.id and o.mentor_id != learner.id and o.credit_cost <= 3)

            base = (datetime.now(timezone.utc) + timedelta(days=5)).replace(minute=0, second=0, microsecond=0)
            slot1 = Slot(offer_id=offer1.id, start_at=base, end_at=base + timedelta(minutes=60), is_active=True)
            # Overlaps slot1 by 30 minutes
            slot_overlap = Slot(
                offer_id=offer2.id,
                start_at=base + timedelta(minutes=30),
                end_at=base + timedelta(minutes=90),
                is_active=True,
            )
            # Adjacent: starts exactly when slot1 ends
            slot_adjacent = Slot(
                offer_id=offer2.id,
                start_at=base + timedelta(minutes=60),
                end_at=base + timedelta(minutes=120),
                is_active=True,
            )
            db.add_all([slot1, slot_overlap, slot_adjacent])
            db.commit()
            db.refresh(slot1)
            db.refresh(slot_overlap)
            db.refresh(slot_adjacent)
            ids = (learner.id, slot1.id, slot_overlap.id, slot_adjacent.id)
        finally:
            db.close()

        learner_id, s1_id, s_overlap_id, s_adj_id = ids
        r1 = self.client.post("/api/bookings", json={"member_id": learner_id, "slot_id": s1_id})
        self.assertEqual(r1.status_code, 201)

        r_ov = self.client.post("/api/bookings", json={"member_id": learner_id, "slot_id": s_overlap_id})
        self.assertEqual(r_ov.status_code, 409)
        self.assertIn("overlaps", r_ov.json()["detail"].lower())

        r_adj = self.client.post("/api/bookings", json={"member_id": learner_id, "slot_id": s_adj_id})
        self.assertEqual(r_adj.status_code, 201)

    def test_08_invalid_slot_member_and_mismatched_offer(self):
        """Tests 13, 14: Nonexistent slot, nonexistent member, slot belonging to another offer."""
        members = self._get_members_by_name()
        learner = members["Ananya Gupta"]
        offers = self._get_offers()

        # Nonexistent slot
        r_bad_slot = self.client.post("/api/bookings", json={"member_id": learner["id"], "slot_id": 99999})
        self.assertEqual(r_bad_slot.status_code, 404)

        # Nonexistent member
        r_bad_member = self.client.post(
            "/api/bookings",
            json={"member_id": 99999, "slot_id": offers[0]["slots"][0]["id"]},
        )
        self.assertEqual(r_bad_member.status_code, 404)

        # Slot belonging to another offer
        r_mismatch = self.client.post(
            "/api/bookings",
            json={
                "member_id": learner["id"],
                "slot_id": offers[0]["slots"][0]["id"],
                "offer_id": offers[1]["id"],
            },
        )
        self.assertEqual(r_mismatch.status_code, 400)
        self.assertIn("does not belong", r_mismatch.json()["detail"])

    def test_09_completed_and_cancelled_do_not_count_as_active(self):
        """Test 20: Completed and Cancelled bookings do not count toward the 3-active-booking limit."""
        db = self.TestingSessionLocal()
        try:
            offers = db.query(Offer).order_by(Offer.id.asc()).all()
            learner = db.query(Member).filter(Member.name == "Diya Nair").first()
            candidates = [o for o in offers if o.mentor_id != learner.id and o.credit_cost == 1]
            # Need 5 slots across non-Diya offers
            non_diya_offers = [o for o in offers if o.mentor_id != learner.id]

            # Create 1 Completed and 1 Cancelled booking directly in DB
            s_comp = db.query(Slot).filter(Slot.offer_id == non_diya_offers[0].id).first()
            s_canc = db.query(Slot).filter(Slot.offer_id == non_diya_offers[1].id).first()
            db.add(
                Booking(
                    booking_code="HS-COMP01",
                    offer_id=non_diya_offers[0].id,
                    slot_id=s_comp.id,
                    learner_id=learner.id,
                    mentor_id=non_diya_offers[0].mentor_id,
                    credit_cost=1,
                    status="Completed",
                    created_at=datetime.now(timezone.utc),
                    completed_at=datetime.now(timezone.utc),
                )
            )
            db.add(
                Booking(
                    booking_code="HS-CANC01",
                    offer_id=non_diya_offers[1].id,
                    slot_id=s_canc.id,
                    learner_id=learner.id,
                    mentor_id=non_diya_offers[1].mentor_id,
                    credit_cost=1,
                    status="Cancelled",
                    created_at=datetime.now(timezone.utc),
                    cancelled_at=datetime.now(timezone.utc),
                )
            )
            db.commit()
            learner_id = learner.id
            bookable_slots = [
                db.query(Slot).filter(Slot.offer_id == non_diya_offers[2].id).first().id,
                db.query(Slot).filter(Slot.offer_id == non_diya_offers[3].id).first().id,
                db.query(Slot).filter(Slot.offer_id == non_diya_offers[4].id).first().id,
            ]
        finally:
            db.close()

        # Learner should still be able to create 3 Booked sessions!
        for sid in bookable_slots:
            res = self.client.post("/api/bookings", json={"member_id": learner_id, "slot_id": sid})
            self.assertEqual(res.status_code, 201, res.text)


if __name__ == "__main__":
    unittest.main()
