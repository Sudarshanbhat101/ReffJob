# Architecture

```
┌─────────────┐     HTTPS/JSON      ┌──────────────────┐
│  React SPA  │ ◄─────────────────► │  Express API     │
│  (Vite)     │   /api/* proxy      │  server/src      │
└─────────────┘                     └────────┬─────────┘
                                               │
                    ┌──────────────────────────┼──────────────────────────┐
                    ▼                          ▼                          ▼
             ┌────────────┐            ┌────────────┐            ┌────────────┐
             │ PostgreSQL │            │  SMTP      │            │  Uploads   │
             │  (Prisma)  │            │ (Mailpit)  │            │ local / S3 │
             └────────────┘            └────────────┘            └────────────┘
```

## Request path

1. Browser calls `/api/...` (Vite proxies to port 5000).  
2. `helmet` → `cors` → rate limit → JSON body → route handler.  
3. `requireAuth` validates JWT; RBAC checks role.  
4. Controller calls Prisma + services (workflow, OTP, mail).  
5. JSON response shaped for existing frontend fields (`status: Pending|Referred|Declined`).

## Design principles

- Frontend contract preserved in `ReferralContext.jsx`.  
- Workflow states enforced server-side (`workflowService.ts`).  
- Student responses strip alumni PII at serialization layer.
