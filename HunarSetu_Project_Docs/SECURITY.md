# HunarSetu — Security, Privacy, and Integrity Rules

## 1. Scope and trust model
This is a public hackathon demo with no authentication. The member switcher is a demo identity selector, not real authentication or authorization. Use fictional members only and do not store real student personal information.

Because anyone can access the public demo, do not treat a frontend-selected member ID as proof of identity. For this challenge, clearly communicate that member switching is for demonstration only. Keep server-side validation and data integrity protections regardless.

## 2. Data minimization
- Use fictional names and sample data.
- Do not request or store phone numbers, email addresses, passwords, government IDs, or other personal data.
- Do not place secrets or private credentials in frontend code.
- Avoid collecting analytics or tracking data unless explicitly needed.

## 3. Backend validation
- Validate every request with Pydantic schemas.
- Enforce credit, slot, booking-limit, overlap, ownership, status, completion-time, and rating rules on the server.
- Never trust client-supplied wallet balances, transaction amounts, mentor IDs, booking status, or refund amounts.
- Derive amounts and permissions from stored records.
- Return safe, clear errors without exposing stack traces.

## 4. Database integrity
- Use parameterized queries or a reputable ORM.
- Use foreign keys and appropriate unique/check constraints.
- Enforce one rating per booking with a database uniqueness constraint.
- Ensure a slot cannot have more than one active booking.
- Use database transactions for booking, cancellation, and completion.
- Preserve ledger history; do not silently rewrite old transactions.
- Reconcile wallet balances from the ledger.

## 5. API and browser safety
- Configure CORS to allow only the deployed frontend origin(s) needed by the app.
- Do not use wildcard CORS with credentials.
- Restrict accepted input lengths and values.
- Do not render untrusted user input as raw HTML.
- Keep dependencies reasonably current and avoid unnecessary packages.
- Do not expose database files or environment files through static hosting.

## 6. Secrets and configuration
- Store deployment configuration in environment variables.
- Keep `.env` files out of Git.
- Provide a `.env.example` containing placeholder values only.
- Never commit API keys, tokens, passwords, or production credentials.
- Do not put backend secrets in `VITE_` variables; Vite variables are exposed to the browser.

## 7. Deployment and persistence
- Use HTTPS on the public deployment.
- Use persistent storage for SQLite on the backend host.
- Confirm the database path is outside temporary/ephemeral directories when required by the host.
- Verify data survives refresh and, where possible, a backend restart.
- Keep frontend API base URL configurable.
- Check that the deployed API does not expose debug mode or detailed internal errors.

## 8. Demo reset endpoint
The reset endpoint is intentionally destructive to demo data. Clearly label it as a demo reset action in the UI and require a confirmation step. It should restore only the fictional seed dataset. Do not use it against real user data.

## 9. Final security checklist
- [ ] No real personal data
- [ ] No secrets committed
- [ ] `.env` ignored by Git
- [ ] Backend validates every state-changing action
- [ ] Database constraints protect uniqueness and relationships
- [ ] Multi-step credit/session actions are transactional
- [ ] CORS is restricted appropriately
- [ ] HTTPS enabled
- [ ] SQLite uses persistent deployment storage
- [ ] Reset action is clearly labelled and confirmed
