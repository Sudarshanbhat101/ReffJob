# Required manual setup

Only steps that cannot be automated from the repository:

## 1. Start Docker Desktop

Docker must be running before:

```bash
npm run docker:up
```

If Docker is not installed, install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and ensure the Linux engine is running on Windows.

## 2. Configure `.env`

Copy `.env.example` to `.env` and set:

- `JWT_SECRET` — random string, 32+ characters  
- `JWT_REFRESH_SECRET` — different random string  
- `ADMIN_PASSWORD` — strong password for bootstrap admin  
- `SMTP_*` — production mail provider (Mailpit works locally with defaults)

## 3. Production SMTP

For real OTP delivery outside local dev, configure a transactional email provider and update `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.

No other OS-level setup is required beyond Node.js and Docker.
