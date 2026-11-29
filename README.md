# RefJobb

Alumni referral platform for college students — React frontend, Node/Express/PostgreSQL
backend (Module A), and a Python/FastAPI AI service for resume scoring and mock interviews
(Module B).

## Quick start (local, no Docker)

```bash
cp .env.example .env          # edit ADMIN_PASSWORD, JWT secrets, ALLOWED_EMAIL_DOMAINS
npm install
npm run docker:up             # Postgres + Mailpit only (needs Docker Desktop running)
npm run generate
npm run migrate:deploy
npm run seed                  # creates the admin account from .env
npm run dev:all               # frontend + API + AI service together
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API | http://localhost:5000 |
| API docs (Swagger) | http://localhost:5000/api/docs |
| AI service | http://localhost:8000 |
| Mailpit (OTP/emails) | http://localhost:8025 |

`npm run dev:ai` on its own creates a Python virtualenv under `ai-service/.venv` and installs
`ai-service/requirements.txt` the first time it runs.

## Quick start (Docker, everything)

```bash
cp .env.example .env
docker compose up --build
```

This starts Postgres, Mailpit, the AI service, and the API (which runs migrations
automatically on boot and seeds the admin account on first boot). Then run
`npm install && npm run dev` separately for the Vite frontend, or `npm run build && npm run preview`
for a production-style frontend build.

## Sign-in

- **Admin:** `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`.
- **Students and alumni:** sign up with name, email, password → 6-digit OTP is emailed
  (check Mailpit) → verify → sign in with email + password. Google Sign-In also works if
  `GOOGLE_CLIENT_ID` is set.
- Sign-in is restricted to `@gmail.com` for both students and alumni
  (`ALLOWED_EMAIL_DOMAINS` in `.env`; comma-separate more domains if needed).
- `SIGNUP_MODE=open` (default) lets anyone with an allowed-domain email sign up.
  Set `SIGNUP_MODE=allowlist` once the HOD's data is imported, to restrict signup to
  imported/pre-approved emails only.

## Loading the HOD's data

Admin Dashboard → **Import Data** tab → upload a `.csv` with a header row (Name, Email,
USN, Branch, Batch/Year for students; Name, Email, Company, Designation for alumni — column
names are matched case-insensitively and support common variants). Preview with **dry run**
first, then re-run with dry run off. Optionally send invite emails to newly-imported people.
Imported alumni are marked verified automatically; imported students go through the normal
OTP signup once they create their account with the same email.

## Modules

- **Module A** (referral workflow): student request → admin review/verify → forward to
  alumnus → refer/decline/request-improvement → outcome tracking (interviewing/offer/
  hired/not selected). Admin has an Alumni Directory (verify/deactivate) and Analytics tab.
- **Module B** (AI): `ai-service/` is a standalone FastAPI app. Resume scoring is a
  deterministic rubric engine (section detection, skill extraction, quantified-impact
  detection — no external API key required to work). The mock interviewer adaptively picks
  from a question bank across DSA/DBMS/OS/Networks/OOP/Web/Projects/HR, scores answers by
  keyword-coverage + depth, and produces a competency report. Each student gets
  `INTERVIEW_QUOTA` attempts (default 3), admin can grant more from the Students tab.
  Set `LLM_PROVIDER=anthropic` and `LLM_API_KEY` in `ai-service`'s environment to layer an
  LLM on top of the CV suggestions — everything else keeps working without it.
  Voice-to-text (`/v1/transcribe`) is stubbed — wire a real STT backend in
  `ai-service/app/routers/transcribe.py` to enable it; typed answers work today.

## Docs

- [INSTALL.md](./INSTALL.md) — dependencies and commands
- [docs/](./docs/) — architecture, API, security, deployment (some detail predates this
  round of changes — the source code and this README are authoritative)
- [REQUIRED_MANUAL_SETUP.md](./REQUIRED_MANUAL_SETUP.md) — Docker + env only

## Scripts

`npm run dev` · `npm run dev:server` · `npm run dev:ai` · `npm run dev:all` · `npm test` ·
`npm run build:server` · `npm run migrate:deploy` · `npm run seed`
