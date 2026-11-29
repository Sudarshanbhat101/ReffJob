# Deployment

## Local (development)

```bash
npm run docker:up
npm install
npm run generate
npm run migrate:deploy
npm run seed
npm run dev:all
```

## Docker Compose (full stack)

```bash
docker compose up -d --build
```

Services: `postgres`, `mailpit`, `api`.

## Production checklist

1. Managed PostgreSQL — set `DATABASE_URL`.  
2. Run `npm run migrate:deploy` on release.  
3. Set strong `JWT_*` secrets.  
4. Configure production SMTP.  
5. Set `STORAGE_DRIVER=s3` + AWS credentials.  
6. Build API: `npm run build:server` → run `node server/dist/server.js`.  
7. Build frontend: `npm run build` → serve `dist/` via CDN or nginx.  
8. Point frontend `VITE_API_URL` to production API origin.  

## Backup

```bash
bash scripts/backup-db.sh
```

Requires running `refjobb-postgres` container.

## Health

`GET /api/health` — returns `200` when DB is reachable.
