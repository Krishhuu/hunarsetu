# HunarSetu — Technical Architecture

## 1. Stack
- Frontend: React + Vite
- Language: JavaScript (or TypeScript if already selected in the implementation)
- Styling: Tailwind CSS
- Icons: Lucide React
- Backend: Python + FastAPI
- Database: SQLite
- API: REST/JSON
- Development: Google Antigravity, with ChatGPT for planning, prompts, review, and debugging
- Deployment: frontend on Vercel or equivalent; FastAPI on a Python-capable host such as Render

## 2. Architecture principles
1. Keep business rules in the backend, not only in React.
2. Treat the database as the source of truth.
3. Use database transactions for booking, cancellation, and completion.
4. Never calculate a wallet balance independently from an unrelated UI counter.
5. Validate all inputs on the server.
6. Use fictional seed data; no real student personal data.
7. Keep the app usable without authentication through a demo-member switcher.

## 3. High-level data flow
```text
React UI
  ├── Marketplace
  ├── Wallet
  ├── My Sessions
  ├── Mentor Desk
  └── Demo Member Switcher
         |
         | REST / JSON
         v
FastAPI
  ├── Offers and slot service
  ├── Booking validation/service
  ├── Wallet and ledger service
  ├── Session lifecycle service
  └── Rating service
         |
         v
SQLite
  ├── members
  ├── offers
  ├── slots
  ├── bookings
  ├── ledger_entries
  └── ratings
```

## 4. Suggested database schema

### members
- `id` — primary key
- `name`
- `starting_credits` — default 10
- `created_at`

### offers
- `id` — primary key
- `mentor_id` — foreign key to members
- `title`
- `category`
- `level`
- `duration_minutes` — 30 or 60
- `credit_cost` — integer 1–5
- `created_at`
- Rating should be calculated from ratings, or maintained carefully from the ratings table.

### slots
- `id` — primary key
- `offer_id` — foreign key to offers
- `start_at` — stored as an ISO-8601 timestamp
- `end_at` — stored as an ISO-8601 timestamp
- `is_active` or equivalent availability state

A slot is unavailable if it has a Booked or Completed booking. A Cancelled booking releases it.

### bookings
- `id` — internal primary key
- `booking_code` — unique, human-readable booking ID
- `offer_id`
- `slot_id`
- `learner_id`
- `mentor_id`
- `credit_cost`
- `status` — Booked, Completed, Cancelled
- `created_at`
- `cancelled_at` nullable
- `completed_at` nullable

Store the agreed credit cost and participant IDs on the booking so historical records remain stable if an offer changes later.

### ledger_entries
- `id` — primary key
- `member_id`
- `booking_id` nullable where appropriate
- `transaction_type` — booking, refund, earning
- `amount` — signed integer; spending is negative, refunds/earnings positive
- `created_at`
- `description`

### ratings
- `id` — primary key
- `booking_id` — unique foreign key
- `offer_id`
- `learner_id`
- `score` — integer 1–5
- `created_at`

The unique constraint on `booking_id` enforces one rating per completed booking.

## 5. Wallet calculation
For a member:
`balance = starting_credits + SUM(ledger_entries.amount)`

Use signed ledger amounts:
- Booking: negative credit amount.
- Refund: positive refunded amount.
- Earning: positive session credit amount.

Do not create credits for a mentor at booking time.

## 6. API outline
- `GET /api/health` — health check
- `GET /api/members` — fictional demo members
- `GET /api/offers` — offers, filters, search, sort, slot counts
- `POST /api/offers` — create offer
- `GET /api/wallet/{member_id}` — balance and ledger
- `POST /api/bookings` — book a slot
- `GET /api/sessions/{member_id}` — learner and/or mentor sessions
- `POST /api/bookings/{booking_id}/cancel` — cancel and refund
- `POST /api/bookings/{booking_id}/complete` — mentor completes session
- `POST /api/bookings/{booking_id}/rating` — rate completed session
- `POST /api/demo/reset` — restore seed data

Use request/response schemas with Pydantic. Return clear HTTP errors and user-readable messages.

## 7. Atomic operations
### Booking transaction
Within one database transaction:
1. Load and validate offer, slot, learner, and mentor.
2. Ensure slot is in the future and not already occupied.
3. Enforce self-booking, sufficient balance, three-active-booking cap, and overlap checks.
4. Insert booking.
5. Insert negative booking ledger entry.
6. Commit only if all steps succeed.

### Cancellation transaction
1. Confirm booking is Booked and belongs to the learner requesting cancellation.
2. Calculate time until session start using current server time.
3. Refund full cost when at least 2 hours remain; otherwise refund `floor(cost / 2)`.
4. Change status to Cancelled.
5. Insert refund ledger entry, including zero refund if policy requires the event to be auditable.
6. Make the slot available again.
7. Commit atomically.

### Completion transaction
1. Confirm the current demo member is the mentor.
2. Confirm booking status is Booked.
3. Confirm current server time is at or after session start.
4. Change status to Completed.
5. Insert positive earning ledger entry for mentor.
6. Commit atomically.

## 8. Time and overlap handling
- Store timestamps in a consistent timezone-aware format (prefer UTC).
- Convert to local time for display.
- Treat session intervals as half-open intervals `[start, end)`.
- Two sessions overlap when `new_start < existing_end AND existing_start < new_end`.
- Use actual current server time for past-session and two-hour cancellation checks.

## 9. Frontend structure
```text
src/
  components/
    AppLayout
    Navbar
    Sidebar
    DemoMemberSwitcher
    SkillCard
    BookingModal
    Toast
    EmptyState
  pages/
    Marketplace
    Wallet
    MySessions
    MentorDesk
  services/
    api
  hooks/
  styles/
  App.jsx
  main.jsx

backend/
  app/
    main.py
    database.py
    models.py
    schemas.py
    routers/
    services/
  requirements.txt
```

## 10. Persistence and deployment
SQLite is acceptable for this challenge, but production hosting must provide a persistent disk/volume for the database file. Do not rely on an ephemeral filesystem. Configure frontend API base URL through an environment variable and configure backend CORS for the deployed frontend origin. Verify the deployed app in an incognito window and verify data survives refresh and a backend restart where the host permits it.
