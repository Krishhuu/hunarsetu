# HunarSetu (हुनरसेतु)

**हुनर से हुनर तक।** — *Your Skills. Someone's Future.*  
**Hackathon Roll Number:** `2601040001`  
**GitHub Repository:** https://github.com/Krishhuu/hunarsetu

HunarSetu is an India-first peer-to-peer student skill exchange and time-credit platform. Students teach skills they know, book sessions to learn skills they need, and exchange time credits backed by an atomic SQLite ledger instead of money.

---

## Features

1. **Skill Marketplace**:
   - 14 seeded peer-taught skill offers across Programming, Design, Data & AI, Communication, Productivity, and Career.
   - Case-insensitive search by skill title or mentor name, category and skill level (`Beginner`, `Intermediate`, `Advanced`) filters, and sorting by credit cost (`Low to High`) or rating (`High to Low`).
   - Clear availability status: `Available`, `Fully Booked`, and `Your Offer` (self-booking prevention).
2. **Atomic Booking Engine**:
   - Modal booking flow with future slot selection, current vs. remaining balance preview, and explicit confirmation.
   - Server-enforced rules inside SQLite `BEGIN IMMEDIATE` transactions: sufficient credits, 3-active-`Booked`-session cap, `[start, end)` interval overlap check, past/occupied slot rejection, self-booking prevention, and unique booking IDs (`HS-XXXXXX`).
3. **Ledger-Reconciled Credit Wallet**:
   - Every member starts with `10` credits; balance is always computed as `starting_credits + SUM(ledger_entries.amount)`.
   - Tracks `Booking` (`-X cr`), `Refund` (`+X cr`), and `Mentor Earning` (`+X cr`) entries with booking references and UTC timestamps.
4. **My Sessions, Cancellations, Refunds & Ratings**:
   - Filter tabs (`All Sessions`, `Upcoming / Booked`, `Completed`, `Cancelled`).
   - Server-UTC cancellation refund preview & execution: `100%` refund at `>= 2 hours` before start, `floor(cost / 2)` at `< 2 hours` (zero-credit refunds do not create fake positive ledger entries), and automatic slot release.
   - One-time `1–5` star rating on `Completed` sessions, updating Marketplace averages.
5. **Mentor Desk**:
   - Dashboard stats, multi-slot skill offer creation form with validation and atomic rollback, incoming bookings sorted earliest-first, and eligible session completion after start time.
6. **UX, Themes & Safe Demo Reset**:
   - Persistent Dark and Light themes, responsive desktop sidebar & mobile bottom navigation, and a Demo Member Switcher (no sign-in required).
   - Protected **Reset Demo Data** action (`ENABLE_DEMO_RESET` + optional `DEMO_RESET_TOKEN`) with explicit confirmation modal.

---

## Tech Stack

- **Frontend**: React 19, Vite 6, JavaScript, Tailwind CSS v4, Lucide React
- **Backend**: Python 3.14, FastAPI, Pydantic v2, SQLAlchemy 2.x, Uvicorn
- **Database**: SQLite (with `PRAGMA foreign_keys=ON` and partial unique index `uq_active_slot_booking`)

---

## Architecture

```text
React + Vite UI (Marketplace, Wallet, My Sessions, Mentor Desk, Demo Switcher)
       │  REST / JSON (VITE_API_BASE_URL)
       ▼
FastAPI Backend (CORS, Pydantic validation, Atomic SQLite transactions)
       │  SQLAlchemy ORM
       ▼
SQLite (members, offers, slots, bookings, ledger_entries, ratings)
```

---

## Local Installation & Running

### 1. Backend Setup

```bash
cd backend
python3 -m venv venv
venv/bin/pip install -r requirements.txt
cp .env.example .env
venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend health check: `http://127.0.0.1:8000/api/health`

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend app: `http://127.0.0.1:5173/`

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Example | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./hunarsetu.db` | SQLite path (use persistent volume path in production, e.g. `sqlite:////var/data/hunarsetu.db`) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed frontend origins |
| `ENVIRONMENT` | `development` | `development` or `production` (disables `/docs`, `/redoc`, `/openapi.json` in `production`) |
| `ENABLE_DEMO_RESET` | `true` | Defaults to `true` in development and `false` in production |
| `DEMO_RESET_TOKEN` | *(empty in dev)* | Optional secret required in `X-Demo-Reset-Token` header when set |

### Frontend (`frontend/.env`)

| Variable | Example | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Base URL of the FastAPI backend |

---

## Testing

### Backend Unit & Integration Tests

All backend tests run against isolated temporary SQLite databases (existing `backend/hunarsetu.db` is never modified):

```bash
cd backend
venv/bin/python -m unittest discover -s tests -v
```

### Frontend Production Build

```bash
cd frontend
npm run build
```

---

## Demo Reset Instructions

- In local development (`ENABLE_DEMO_RESET=true`), click **Reset Demo Data** in the sidebar, confirm the warning checkbox, and submit to atomically restore the 6 demo members (10 credits each) and 14 original offers with future slots.
- In production (`ENVIRONMENT=production`), demo reset is **disabled by default** (`403 Forbidden`). To enable it for a public hackathon demo, set `ENABLE_DEMO_RESET=true` and a strong `DEMO_RESET_TOKEN`.

---

## Production Deployment Guide (Vercel + Neon PostgreSQL)

HunarSetu deploys cleanly as **two separate Vercel projects** from the same GitHub repository (`https://github.com/Krishhuu/hunarsetu`), backed by a managed **Neon PostgreSQL** database:

### Step 1 — Create Neon PostgreSQL Database

1. Sign in to [Neon](https://neon.tech) and create a new project (e.g. `hunarsetu`).
2. Copy the **Pooled** connection string (`postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require`).
3. Keep this URL private; you will paste it into Vercel's backend environment variables.

### Step 2 — Deploy Backend on Vercel (`backend/`)

1. In Vercel, click **Add New → Project** and import `Krishhuu/hunarsetu`.
2. Set **Root Directory** to `backend`.
3. Add Environment Variables:
   - `DATABASE_URL` = `<your Neon pooled postgresql://...?sslmode=require URL>`
   - `ENVIRONMENT` = `production`
   - `CORS_ORIGINS` = `http://localhost:5173` *(update with your Vercel frontend URL after Step 3)*
   - `ENABLE_DEMO_RESET` = `false` *(or `true` with a strong `DEMO_RESET_TOKEN` if needed for hackathon judging)*
   - `DEMO_RESET_TOKEN` = `<strong-random-secret>` *(optional, required if `ENABLE_DEMO_RESET=true`)*
4. Deploy. Verify `GET https://<your-backend>.vercel.app/api/health` returns `{"status":"ok","database":"connected",...}` (tables and the 6 demo members / 14 offers are initialized automatically if empty).

### Step 3 — Deploy Frontend on Vercel (`frontend/`)

1. In Vercel, click **Add New → Project** and import `Krishhuu/hunarsetu` again.
2. Set **Root Directory** to `frontend` (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-backend>.vercel.app` *(no trailing slash)*
4. Deploy and copy your frontend URL (`https://<your-frontend>.vercel.app`).

### Step 4 — Update Backend `CORS_ORIGINS`

1. In the **backend** Vercel project, update `CORS_ORIGINS` to `https://<your-frontend>.vercel.app`.
2. Redeploy the backend so CORS headers allow your live frontend origin.

### Local Development Note

- Local development continues to use SQLite (`DATABASE_URL=sqlite:///./hunarsetu.db`) with zero extra setup.

---

## Known Limitations

- **No Authentication**: Intentionally uses a fictional demo-member switcher per hackathon requirements; switching members is for demonstration only and does not represent real user authentication.
- **Single-Instance SQLite**: Suitable for hackathon/single-worker deployments with a persistent volume; multi-worker horizontal scaling would require PostgreSQL.
