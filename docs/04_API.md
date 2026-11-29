# API Reference

Base URL: `http://localhost:5000`

Interactive docs: **http://localhost:5000/api/docs**

OpenAPI file: `server/docs/openapi.yaml`

## Frontend-compatible endpoints

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| POST | /api/auth/signup | — | Student/alumni; sends OTP |
| POST | /api/auth/login | — | Admin password or OTP |
| POST | /api/auth/logout | — | Body: `{ refreshToken }` |
| GET | /api/jobs | — | Public job list |
| POST | /api/jobs | Alumni | Post opening |
| GET | /api/referrals | Bearer | Role-filtered |
| POST | /api/referrals | Student | Submit request |
| PUT | /api/referrals/:id | Alumni | `{ status: Referred\|Declined }` |
| GET | /api/admin/stats | Admin | Dashboard counts |
| GET | /api/admin/b2b | Admin | B2B leads |
| POST | /api/b2b | — | Landing page form |
| POST | /api/v1/cv/upload | Student | multipart PDF |
| GET | /api/v1/cv/:id/download | Bearer | PDF download |
| GET | /api/health | — | Health + DB ping |

## Additional endpoints

| Method | Path | Purpose |
|--------|------|---------|
| POST | /api/auth/otp/request | Explicit OTP request |
| POST | /api/auth/otp/verify | Verify OTP → tokens |
| POST | /api/referrals/:id/assign | Admin assign alumni |
| POST | /api/referrals/:id/review | Admin move to UNDER_REVIEW |
