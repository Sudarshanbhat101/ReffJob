# Known limitations (v1)

- S3 storage adapter declared but not fully implemented (local only).  
- Admin UI in frontend does not expose assign/review APIs (auto-assign used).  
- Job metadata extraction is URL parsing only (no HTML scraping).  
- OTP UX uses password field (no dedicated OTP input screen).  
- Demo login buttons on Login page will fail (no demo users by design).  
- Single-college mode; no multi-tenant isolation yet.  
- Refresh token rotation not enforced on every refresh call.  
- No CI/CD pipeline in repo.
