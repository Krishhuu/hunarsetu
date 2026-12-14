# HunarSetu — Product Requirements Document

## 1. Product overview
**HunarSetu** is a peer-to-peer student skill exchange platform. Students teach skills they already know, learn skills they need, and exchange time credits instead of money.

**Tagline:** Your Skills. Someone's Future.  
**Hindi identity:** हुनर से हुनर तक।  
**Hackathon roll number:** `2601040001`

## 2. Problem
Paid tutoring can be expensive, while informal peer help depends on personal connections. HunarSetu makes peer learning discoverable and fair by allowing students to publish teaching offers, book sessions, and exchange credits with a transparent ledger.

## 3. Hackathon constraints
- Individual, medium-level build challenge.
- Build, deploy, and submit within **3 hours**.
- Public deployed link must open without sign-in.
- No login is required; users switch between fictional pre-made demo members.
- Backend is optional in the problem statement; this implementation uses Python/FastAPI and SQLite.
- Data must survive page refreshes.
- Use fictional sample members and offers only.
- Display roll number `2601040001` clearly on the landing page.
- Working features and correct invalid-action handling matter more than appearance.

## 4. Users and core journey
A visitor selects a demo member, browses offers, books an available slot, manages the session, switches to the mentor member, completes the session after its start time, and then rates the completed session as the learner.

## 5. Required modules

### 5.1 Skill Marketplace — 15 marks
Show at least 12 offers. Each offer includes:
- Title and mentor name
- Category
- Level: Beginner, Intermediate, or Advanced
- Duration: 30 or 60 minutes
- Credit cost: 1–5 credits
- Average rating
- Number of open slots

Support:
- Search by offer title or mentor
- Category filter
- Level filter
- Sorting by credit cost or rating
- Fully Booked state when no open slots remain
- Prevent booking one's own offer

### 5.2 Credit Wallet — 15 marks
- Every demo member starts with 10 credits.
- Display current balance and complete transaction history.
- Ledger entries include transaction type, date, amount, and related session.
- Transaction types: booking, refund, earning.
- Balance must equal starting credits plus the sum of ledger entries.

### 5.3 Session Booking — 20 marks
- Each offer has several slots in the next seven days.
- One learner per slot.
- Deduct credits immediately on successful booking.
- Generate and show a unique booking ID.
- Reject booking when:
  1. Learner has insufficient credits.
  2. Slot is taken or in the past.
  3. Learner already has 3 active bookings.
  4. Learner has another session overlapping the requested time.
  5. Learner is booking their own offer.

### 5.4 My Sessions — 15 marks
- Show booking ID, skill, mentor, time, credits, and status.
- Status transitions: Booked → Completed or Booked → Cancelled.
- Cancellation is allowed only while Booked.
- At least 2 hours before start: full refund.
- Less than 2 hours before start: 50% refund, rounded down.
- Cancellation releases the slot and creates a refund ledger entry.
- After completion, learner may leave one rating from 1 to 5.
- Update the offer's average rating.

### 5.5 Mentor Desk — 10 marks
- Create offers with title, category, level, duration, credit cost, and at least one slot.
- Reject empty or invalid entries.
- Show bookings on the mentor's offers, sorted by start time.
- Mentor may complete a Booked session only after its start time.
- On completion, add credits to mentor wallet and create an earning ledger entry.
- Cancelled sessions cannot be completed.

## 6. Strong differentiators
- Correct handling of every invalid action.
- Consistent state when switching demo members.
- Reset-demo control that restores initial data.
- Readable text, good contrast, and labelled form fields.

## 7. Optional enhancements — only after all required features work
- Recommendations based on categories previously booked.
- Calendar view.
- CSV ledger export.
- Leaderboard of mentors by completed sessions.
- Dark mode (this project should support both dark and light themes).

## 8. Evaluation and marks
| Area | Marks |
|---|---:|
| Marketplace, search, filters, sorting | 15 |
| Credit wallet and ledger accuracy | 15 |
| Session booking and validation | 20 |
| My sessions, cancellation, ratings | 15 |
| Mentor desk | 10 |
| Design and responsiveness | 10 |
| Deployment and submission | 5 |
| Demo and explanation | 10 |
| **Total** | **100** |

## 9. Deliverables
1. Public live link that opens without sign-in.
2. GitHub repository or ZIP containing source code.
3. Short note listing completed features, AI tools used, and known issues.
4. Final self-check against all demonstration scenarios.

## 10. Definition of done
All five modules work; invalid actions are blocked with clear messages; balances reconcile with ledgers; cancellation/refund and completion rules are correct; ratings can only be submitted once; data persists after refresh; the app is responsive; the roll number is visible; and the public deployment works without sign-in.
