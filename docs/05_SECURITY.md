# Security

## Controls implemented

- **Helmet** — secure HTTP headers  
- **CORS** — restricted to `CORS_ORIGIN`  
- **Rate limiting** — global + auth/OTP buckets  
- **Zod validation** — all write endpoints  
- **RBAC** — `requireRole` middleware  
- **bcrypt** — admin passwords, OTP codes, refresh token storage  
- **JWT** — signed access tokens; refresh revocation via `auth_sessions`  
- **IDOR prevention** — referrals filtered by `studentId` / `assignedAlumniId`  
- **PII isolation** — serializers hide alumni from students  

## Student privacy rules

Students never receive: alumni name, email, company contact, or referrer identity in API responses.

## CV uploads

- PDF only, size cap (`MAX_CV_SIZE_MB`)  
- One active CV per student  
- Alumni download only for assigned referrals  

## Threat mitigations

| Threat | Mitigation |
|--------|------------|
| SQL injection | Prisma parameterized queries |
| XSS | API returns JSON; frontend escapes by default |
| CSRF | Bearer tokens (no cookie session for API) |
| Brute force OTP | Attempt limits + rate limits |
