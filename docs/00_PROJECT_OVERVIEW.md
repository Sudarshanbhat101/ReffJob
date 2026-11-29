# RefJobb — Project Overview

**RefJobb** is a referral management platform for a single college (v1), connecting students with verified alumni referrers. Admins operate internally; students and alumni use email OTP authentication.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, React Router (existing `src/`) |
| Backend | Node.js, Express, TypeScript (`server/src/`) |
| Database | PostgreSQL, Prisma (`server/prisma/`) |
| Auth | JWT + refresh sessions, OTP via SMTP |
| Files | Local disk (dev), S3-ready abstraction |
| Email | Nodemailer + Mailpit (dev) |

## Actors

- **Student** — college email OTP, submit referrals, never sees alumni identity  
- **Alumni** — self-register via OTP, review assigned requests  
- **Admin** — bootstrap only, email/password, B2B leads & stats  

## Repository layout

```
src/                 # Frontend (source of truth UI)
server/src/          # API implementation
server/prisma/       # Schema & migrations
server/docs/         # OpenAPI spec
docs/                # Architecture & runbooks
docker-compose.yml   # Postgres + Mailpit + API
```

See `INSTALL.md` for setup and `08_WORKFLOW.md` for referral lifecycle.
