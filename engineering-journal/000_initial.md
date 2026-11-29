# Engineering journal — Backend foundation

## What

Built complete RefJobb backend under `server/`: Express API, Prisma/PostgreSQL schema, OTP auth, JWT sessions, referral workflow, CV upload, B2B leads, Docker Compose, tests, and documentation.

## Why

Frontend in `src/` was the source of truth but used localStorage mocks. Production requires real auth (no demo users), SMTP OTP, enforced workflow, and PostgreSQL persistence per product spec.

## How

- Mapped existing `ReferralContext` calls to REST endpoints (`/api/auth`, `/api/referrals`, etc.).  
- Replaced mock provider with `fetch` to `/api` (Vite proxy → port 5000).  
- Implemented OTP by sending codes on signup/login; user enters 6 digits in password field to avoid rebuilding Login UI.  
- Workflow states stored in DB; API returns `Pending` / `Referred` / `Declined` for UI compatibility.  
- Auto-assign alumni on submit until admin assignment UI exists.

## Where

| Area | Path |
|------|------|
| API entry | `server/src/server.ts` |
| Routes | `server/src/routes/` |
| Business logic | `server/src/services/` |
| DB schema | `server/prisma/schema.prisma` |
| Frontend integration | `src/context/ReferralContext.jsx` |
| Infra | `docker-compose.yml`, `.env.example` |

## Tradeoffs

- OTP-via-password field: faster integration, slightly opaque UX.  
- Auto-assign alumni: simplifies v1; admin API ready for override.  
- Local file storage: fastest path; S3 interface stubbed.

## Request lifecycle (beginner)

1. Browser → Vite → proxy `/api` → Express.  
2. JWT checked → controller → Prisma.  
3. JSON back to React state.

## Security

Students never get alumni fields in serializers. Admin bootstrap only via seed. Rate limits on auth.
