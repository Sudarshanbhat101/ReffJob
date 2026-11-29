# Database

Schema: `server/prisma/schema.prisma`

## Core tables

| Table | Purpose |
|-------|---------|
| students | Student profiles, college, email verified |
| alumni | Alumni profiles, company, accepting referrals flag |
| admins | Internal admins, bcrypt password |
| referral_requests | Main referral entity + `currentState` |
| workflow_states | Audit trail of state transitions |
| job_links | Alumni-posted openings |
| uploaded_cvs | PDF CV storage metadata |
| b2b_leads | College partnership form submissions |
| otp_sessions | Hashed OTP codes, expiry, attempts |
| auth_sessions | Refresh token hashes for revocation |
| notifications | Student in-app notifications |
| audit_logs | Admin actions |
| system_config | Key-value platform settings |

## Soft delete

`deletedAt` on students, alumni, referrals, jobs, CVs, B2B leads.

## Migrations

```bash
npm run migrate:deploy
npm run seed
```

Initial migration: `server/prisma/migrations/20250523000000_init/`
