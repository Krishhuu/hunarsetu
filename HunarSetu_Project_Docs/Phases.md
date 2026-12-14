# HunarSetu — Build Phases and Hackathon Execution Plan

## Objective
Deliver a working, publicly accessible HunarSetu application within the hackathon's three-hour limit. Prioritize required functionality and invalid-action handling over decorative polish.

## Time budget — 180 minutes

| Time | Phase | Expected result |
|---|---|---|
| 0–20 min | Foundation | React, FastAPI, SQLite, app shell, member switcher |
| 20–45 min | Marketplace | 12+ offers, search, filters, sorting, slots |
| 45–85 min | Booking and wallet | All booking validations, deductions, ledger, booking IDs |
| 85–115 min | My Sessions | Statuses, cancellation/refunds, slot release, ratings |
| 115–140 min | Mentor Desk | Offer creation, booking list, completion and earnings |
| 140–160 min | Testing | Refresh, edge cases, reset demo |
| 160–180 min | Deployment | Public link, incognito check, submission note |

## Phase 1 — Foundation
- Create separate frontend and backend folders.
- Set up React + Vite and FastAPI.
- Set up SQLite and database initialization.
- Create seed members, 12+ offers, and future slots.
- Add app shell, navigation, dark/light theme, and demo-member switcher.
- Confirm health endpoint and frontend-to-backend connectivity.

**Exit criteria:** App starts locally; database initializes; members and seeded offers load through API.

## Phase 2 — Marketplace
- Display all required offer fields.
- Implement title/mentor search.
- Implement category and level filters.
- Implement credit-cost and rating sorting.
- Show open-slot count and Fully Booked state.
- Disable and backend-block self-booking.

**Exit criteria:** Search, both filters, and sorting work together; unavailable offers cannot be booked.

## Phase 3 — Booking and wallet
- Implement wallet balance from ledger.
- Implement booking ID generation.
- Implement all five booking blocks.
- Use atomic database transactions.
- Deduct learner credits immediately.
- Record a negative ledger entry.
- Do not credit mentor on booking.

**Exit criteria:** Successful and rejected booking scenarios behave correctly; balances reconcile.

## Phase 4 — My Sessions
- List learner sessions with all required details.
- Implement Booked, Completed, and Cancelled states.
- Implement full refund at least two hours before start.
- Implement half refund rounded down under two hours.
- Release cancelled slots.
- Allow one rating only after completion.

**Exit criteria:** Both refund cases, slot reopening, status restrictions, and one-time rating pass.

## Phase 5 — Mentor Desk
- Create validated offers with at least one future slot.
- List mentor bookings sorted by start time.
- Complete only after session start.
- Credit mentor and record earning ledger entry.
- Prevent completion of cancelled sessions.

**Exit criteria:** Mentor can create offers and earn credits only through valid completion.

## Phase 6 — Testing and deployment
- Test every scenario in the problem statement.
- Test member switching.
- Refresh after each important action.
- Test reset-demo.
- Deploy frontend and backend.
- Configure persistent SQLite storage and CORS.
- Open the public URL in a private/incognito window.
- Confirm roll number is visible.
- Prepare source repository/ZIP and short submission note.

## Mandatory acceptance-test checklist
- [ ] Book 3-credit session with 10 credits: balance becomes 7.
- [ ] Attempt 5-credit booking with 4 credits: blocked.
- [ ] Attempt to book own offer: blocked.
- [ ] Attempt occupied slot: blocked.
- [ ] Hold 3 active bookings and attempt fourth: blocked.
- [ ] Attempt overlapping session: blocked.
- [ ] Cancel 3-credit session 5 hours before: refund 3.
- [ ] Cancel 3-credit session 1 hour before: refund 1.
- [ ] Attempt to cancel Completed session: blocked.
- [ ] Attempt completion before start: blocked.
- [ ] Complete after start: mentor balance increases and ledger records earning.
- [ ] Attempt second rating: blocked.
- [ ] Create offer without a slot: rejected.
- [ ] Refresh: balances, bookings, ratings, and offers remain.

## Scope discipline
Do not build recommendations, calendar, CSV export, leaderboard, complex animations, or other optional features until every mandatory acceptance test passes.
