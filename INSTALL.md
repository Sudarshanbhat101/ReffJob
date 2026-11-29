# RefJobb — Installation Guide

## Prerequisites

- **Node.js** 20+
- **Docker Desktop** (PostgreSQL + Mailpit for local dev)
- **Git**

## What gets installed

| Package | Version | Purpose |
|---------|---------|---------|
| express | ^4.21 | REST API server (`server/src`) |
| @prisma/client | ^5.22 | PostgreSQL ORM |
| prisma | ^5.22 | Migrations & schema (`server/prisma`) |
| jsonwebtoken | ^9.0 | JWT access + refresh tokens |
| bcryptjs | ^2.4 | Password & OTP hashing |
| nodemailer | ^6.9 | SMTP email (OTP, notifications) |
| zod | ^3.24 | Request validation DTOs |
| helmet, cors, express-rate-limit | latest | Security middleware |
| multer | ^1.4 | PDF CV uploads |
| swagger-ui-express + yamljs | latest | `/api/docs` OpenAPI UI |
| vitest + supertest | latest | Tests (`server/test`) |
| vite + react | ^5 / ^18 | Frontend (`src/`) — unchanged |
| tsx | ^4.19 | Run TypeScript server in dev |
| concurrently | ^9.1 | `npm run dev:all` |

## Quick start

```bash
# 1. Clone and enter project
cd ReffJob

# 2. Environment
cp .env.example .env
# Edit JWT secrets and ADMIN_PASSWORD in .env

# 3. Install dependencies
npm install

# 4. Start infrastructure
npm run docker:up

# 5. Database
npm run generate
npm run migrate:deploy
npm run seed

# 6. Run full stack
npm run dev:all
```

- **Frontend:** http://localhost:5173  
- **API:** http://localhost:5000  
- **API docs:** http://localhost:5000/api/docs  
- **Mailpit (OTP emails):** http://localhost:8025  

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite frontend only |
| `npm run dev:server` | API with hot reload (`tsx watch`) |
| `npm run dev:all` | Frontend + API together |
| `npm run build:server` | Compile API to `server/dist` |
| `npm run migrate` | Prisma migrate dev (interactive) |
| `npm run migrate:deploy` | Apply migrations (production/CI) |
| `npm run seed` | Bootstrap admin from `.env` |
| `npm test` | Vitest test suite |
| `npm run docker:up` | Postgres + Mailpit |
| `npm run docker:down` | Stop containers |

## Admin login (no public registration)

Use credentials from `.env`:

- `ADMIN_EMAIL` (default `admin@refjobb.local`)
- `ADMIN_PASSWORD` (set a strong value)

## Student / Alumni auth (OTP)

1. **Sign up** with college/company email → OTP emailed via Mailpit.  
2. **Sign in** with the same email; first attempt sends OTP.  
3. Enter the **6-digit OTP as the password** field (frontend-compatible flow).

Student emails must match `STUDENT_EMAIL_DOMAINS` (default contains `edu`).

## Production notes

- Set `STORAGE_DRIVER=s3` and AWS vars for CV storage.  
- Use managed PostgreSQL; set `DATABASE_URL`.  
- Use real SMTP (SendGrid, SES, etc.).  
- Rotate `JWT_SECRET` and `JWT_REFRESH_SECRET`.
