# HunarSetu — Project Memory and Handoff

This file is the persistent project handoff for ChatGPT and Antigravity. Update it when a meaningful implementation decision or milestone changes.

## 1. Project identity
- Project: **HunarSetu**
- Folder name: `hunarsetu`
- Hindi identity: **हुनर से हुनर तक।**
- Tagline: **Your Skills. Someone's Future.**
- Hackathon roll number: `2601040001`
- Problem statement: SkillSwap — Peer Skill Exchange & Time-Credit Platform
- User's device: Mac
- Development workflow: ChatGPT for planning, prompts, review, and debugging; Google Antigravity for implementation.

## 2. Confirmed preferences
- Backend preference: Python.
- Backend framework: FastAPI.
- Frontend: React + Vite.
- Database: SQLite.
- Styling: Tailwind CSS.
- Themes: both dark and light.
- No sign-in; use fictional demo members and a member switcher.
- Public deployment must open without sign-in.

## 3. Source-of-truth requirements
The uploaded eight-page problem statement (`SkillSwap.pdf`) is authoritative for hackathon scope and evaluation. It requires five modules: Marketplace, Credit Wallet, Session Booking, My Sessions, and Mentor Desk.

Important constants:
- Starting balance: 10 credits per member.
- Maximum active bookings: 3 per learner.
- Offer price: 1–5 credits.
- Offer duration: 30 or 60 minutes.
- Cancellation threshold: 2 hours.
- Late cancellation refund: 50%, rounded down.
- Rating: integer 1–5, once per completed booking.
- Marketplace: at least 12 offers.
- Build/deploy/submit deadline: 3 hours.

## 4. Critical implementation decisions
- Backend is the authority for validation and credit changes.
- Wallet balance is starting credits plus signed ledger entries.
- Booking deducts learner credits immediately.
- Mentor earns credits only when the session is completed after its start time.
- Booking, cancellation, and completion should be atomic database transactions.
- Cancelled sessions release their slot.
- Demo data must be fictional.
- SQLite deployment requires persistent disk/volume; ephemeral storage is not sufficient for durable deployed data.
- Use current server time for past/future and refund checks.

## 5. Current implementation status
Update this section as work progresses.

- [x] Project scaffold created
- [x] FastAPI health endpoint works
- [x] SQLite schema and seed data implemented
- [x] 12+ marketplace offers load
- [x] Marketplace search/filter/sort complete
- [x] Wallet and ledger complete
- [x] Booking validation complete
- [x] Cancellation/refunds complete
- [x] Mentor completion/earnings complete
- [x] Ratings complete
- [x] Dark/light theme complete
- [x] Reset demo complete
- [x] Acceptance tests pass
- [ ] Public deployment complete
- [ ] Incognito and persistence checks complete

## 6. How to continue with ChatGPT
When asking for the next task, share:
1. The latest Antigravity output or relevant code/error.
2. Which phase is currently in progress.
3. Any changed project structure or technical decisions.

Ask ChatGPT to review the actual implementation before giving the next Antigravity prompt. Do not assume a feature is complete just because Antigravity reports it as complete; verify it against the acceptance checklist.

## 7. Handoff instruction for Antigravity
Read all seven project documents before implementation. Treat `PRD.md`, `Rules.md`, and the uploaded hackathon problem statement as requirements. Treat `Architecture.md` as the technical direction and `Design.md` as the UI direction. Follow `Phases.md` in order. Keep `Memory.md` updated. Follow `SECURITY.md` for safe implementation and deployment.
