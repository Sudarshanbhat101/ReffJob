# Runbook

## API won't start

1. Check `.env` has all required vars (see `.env.example`).  
2. `npm run generate`  
3. Verify port 5000 free.

## Database connection failed

1. `docker ps` — ensure `refjobb-postgres` is healthy.  
2. `DATABASE_URL` must match docker-compose credentials (`refjobb` / `refjobb_dev`).  
3. `npm run migrate:deploy`

## OTP not received

1. Open Mailpit UI: http://localhost:8025  
2. Check `SMTP_HOST` / `SMTP_PORT` in `.env`  
3. Check spam if using real SMTP.

## Admin cannot login

1. Run `npm run seed`  
2. Use `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`  
3. Use **Admin** tab on login page with real password (not OTP).

## Frontend shows network errors

1. Ensure `npm run dev:server` is running.  
2. Vite proxy requires `/api` paths — do not hardcode port 5000 in frontend.

## Reset database

```bash
docker compose down -v
docker compose up -d postgres mailpit
npm run migrate:deploy
npm run seed
```
