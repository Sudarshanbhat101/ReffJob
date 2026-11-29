# Backend tutorial

## Start here

1. `server/src/server.ts` — entry point.  
2. `server/src/app.ts` — middleware + route mounting.  
3. `server/prisma/schema.prisma` — data model.

## Add a new endpoint

1. Define Zod schema in `server/src/schemas/`.  
2. Add controller in `server/src/controllers/`.  
3. Register route in `server/src/routes/`.  
4. Mount in `app.ts` if new prefix.  
5. Document in `server/docs/openapi.yaml`.

## Auth on a route

```typescript
router.get('/protected', requireAuth, requireRole(UserRole.admin), handler);
```

## Referral lifecycle

See `referralController.ts` + `workflowService.ts`. Every state change should write to `workflow_states`.

## Frontend connection

`src/context/ReferralContext.jsx` calls `/api/*`. Vite proxies to port 5000 — no CORS issues in dev.

## Run API alone

```bash
npm run dev:server
```

## Debug email

Open Mailpit: http://localhost:8025
