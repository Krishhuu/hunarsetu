# HunarSetu — Product, Business, and Development Rules

These rules are authoritative for implementation. The hackathon problem statement takes priority over optional product ideas.

## 1. Product rules
- Product name: **HunarSetu**.
- Hindi identity: **हुनर से हुनर तक।**
- Tagline: **Your Skills. Someone's Future.**
- Product category: peer-to-peer student skill exchange using time credits.
- College roll number: `2601040001`; show clearly on the landing page.
- Themes: dark and light, with a visible toggle.
- Use only fictional demo members and sample data.

## 2. Demo-member rules
- No authentication or sign-in.
- Provide a clear member switcher.
- Every member starts with 10 credits in the seeded/reset state.
- Switching member changes the wallet, learner sessions, and mentor desk context consistently.
- Do not let a user act as a different member without explicitly switching the demo-member selector.

## 3. Offer rules
- Seed at least 12 offers.
- Level must be Beginner, Intermediate, or Advanced.
- Duration must be 30 or 60 minutes.
- Credit cost must be an integer from 1 through 5.
- Each created offer must contain at least one valid future slot.
- Reject empty title/category, invalid level/duration/cost, and missing slots.
- Show Fully Booked when no bookable slots remain.
- A mentor cannot book their own offer.

## 4. Booking rules
Reject booking with a clear explanation if:
1. Learner balance is less than the offer cost.
2. Slot is in the past.
3. Slot is already occupied.
4. Learner has 3 active bookings already.
5. Requested session overlaps another active learner session.
6. Learner is the offer's mentor.

A successful booking:
- Has a unique booking ID.
- Immediately deducts credits from learner.
- Adds a booking ledger entry.
- Does not credit the mentor yet.
- Reserves the slot for one learner only.

## 5. Active booking and overlap rules
- Count Booked sessions as active bookings; Completed and Cancelled sessions are not active.
- Maximum active bookings per learner: 3.
- Compare complete time intervals, not just matching start times.
- Treat adjacent sessions as non-overlapping when one ends exactly as the other begins.

## 6. Cancellation rules
- Only Booked sessions can be cancelled.
- At least 2 hours before start: refund 100%.
- Less than 2 hours before start: refund 50%, rounded down.
- Formula: `floor(credit_cost * 0.5)`.
- A cancelled session cannot later be completed or rated.
- Cancellation frees the slot.
- Record the refund in the ledger and preserve the original booking transaction.
- Cancellation must be atomic: status, slot availability, and ledger must update together.

## 7. Completion rules
- Only the mentor of the booking can complete it.
- Only Booked sessions can be completed.
- Completion is allowed at or after the scheduled start time.
- Completion adds the agreed session credit cost to mentor wallet.
- Add an earning ledger entry.
- Never pay the mentor at booking time.
- Cancelled sessions cannot be completed.

## 8. Rating rules
- Only the learner on a Completed booking can rate it.
- Rating must be an integer from 1 to 5.
- One rating per booking, enforced by backend/database.
- Recalculate or correctly update the offer average after a rating.

## 9. Ledger rules
- Starting credits are 10 per member.
- Booking entry is negative.
- Refund and earning entries are positive.
- Every wallet balance equals starting credits plus all signed ledger entries.
- Every entry should include a timestamp and a related booking/session reference when applicable.
- Never silently edit or delete ledger history to fix a balance.

## 10. UI and accessibility rules
- Responsive desktop and mobile layouts.
- Simple navigation: Marketplace, Wallet, My Sessions, Mentor Desk.
- Clear success/error messages and useful empty states.
- Label all form fields.
- Ensure readable contrast in both themes.
- Show loading and error states for API requests.

## 11. Engineering rules
- Backend is authoritative for all business validation.
- Use database transactions for multi-step financial/session operations.
- Do not trust frontend-supplied balances, mentor IDs, or booking statuses.
- Validate inputs on the server.
- Use parameterized database access/ORM; never construct SQL from untrusted strings.
- Keep secrets out of source control.
- Avoid unnecessary features until all required evaluation scenarios pass.
