# Authentication

## Admin

- Email + password only (`POST /api/auth/login` or `/api/auth/admin/login`).  
- Created via `npm run seed` from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.  
- **No** public admin registration.

## Student

- College-domain email required (`STUDENT_EMAIL_DOMAINS`).  
- OTP on signup and login (`otp_sessions` table).  
- Frontend flow: signup returns 202 + message; user signs in with **6-digit OTP as password**.

## Alumni

- Corporate email OTP (signup + login).  
- Same OTP-as-password integration for the existing login form.

## Tokens

- **Access JWT** — short-lived (`JWT_ACCESS_EXPIRES`, default 15m).  
- **Refresh JWT** — stored hashed in `auth_sessions`; revoke on logout.  
- Frontend stores `reffjob_token` and `reffjob_refresh` in localStorage.

## Security

- OTP hashed with bcrypt; max attempts; expiry.  
- Rate limits on `/api/auth/*`.  
- No demo/mock users in seed.
