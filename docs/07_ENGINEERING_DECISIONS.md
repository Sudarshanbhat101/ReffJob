# Engineering decisions

## Monorepo root

Frontend and backend share `package.json` so `npm run dev:all` starts both. Prisma schema lives under `server/prisma/` to keep API code colocated.

## OTP integrated into existing login UI

**Why:** Spec requires real OTP; frontend must not be rebuilt.  
**How:** Signup returns HTTP 202; login accepts 6-digit OTP in the password field.  
**Tradeoff:** Slightly hidden UX vs. dedicated OTP screen (future improvement).

## Workflow auto-assign (v1)

**Why:** Frontend has no admin “assign alumni” UI.  
**How:** On student submit, system assigns first available verified alumni and moves to `REVIEWING`.  
**Tradeoff:** Admin assign API exists for manual override later.

## Status mapping

DB uses 8 states; UI uses Pending/Referred/Declined. Mapping in `workflowService.toFrontendStatus()` keeps UI unchanged.

## Local storage for CVs

**Why:** Fast dev setup.  
**How:** `STORAGE_DRIVER=local` writes to `./uploads`.  
**Production:** Switch to S3 without changing controllers (storage abstraction).

## Mailpit for dev SMTP

**Why:** No external account needed.  
**Where:** Docker service on ports 1025/8025.
