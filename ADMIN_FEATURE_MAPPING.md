# Admin Feature Mapping

## UI preserved confirmation

| Rule | Status |
|------|--------|
| No redesign / prototype sidebar | YES |
| Reuse `glass-card`, `btn-blue`, `form-input`, tab bar, stat cards | YES |
| Keep B2B Leads + Simulator tabs | YES |
| Navbar unchanged | YES |
| **Styling changes** | **NONE** |

## Existing components reused

| Pattern | Source | Used for |
|---------|--------|----------|
| 4-column stat cards | `AdminDashboard.jsx` | Queue metrics |
| Tab underline nav | `AdminDashboard.jsx` | Queue / Leads / Simulator |
| `glass-card` | `index.css` | List, review panel |
| Status badges | `StudentDashboard.jsx` pattern | Request status pills |
| `form-input`, textarea | `index.css` | Notes, alumni select |
| Toast | `StudentDashboard.jsx` | Action feedback |
| Workspace sub-nav | `StudentWorkspaceNav` pattern | `AdminWorkspaceNav` |

## DB changes

### `WorkflowState` enum (replaced)

`REQUESTED` → `ADMIN_REVIEW` → `ADMIN_VERIFIED` → `FORWARDED_TO_ALUMNI` → `ALUMNI_REVIEW` → `REFERRED` | `REJECTED` | `IMPROVEMENT_REQUIRED` | `CLOSED`

### `referral_requests` new fields

- `verifiedByAdminId`, `verifiedAt`
- `rejectedByAdminId`, `rejectedAt`
- `forwardedAt`
- `adminNote` (internal/review notes)

Migration maps legacy enum values to new ones.

## Status transitions

| Action | From (typical) | To |
|--------|----------------|-----|
| Student submit | — | `ADMIN_REVIEW` |
| Verify | `ADMIN_REVIEW`, `REQUESTED` | `ADMIN_VERIFIED` |
| Approve & Forward | `ADMIN_VERIFIED` | `FORWARDED_TO_ALUMNI` → `ALUMNI_REVIEW` |
| Request improvements | `ADMIN_REVIEW`, `ADMIN_VERIFIED` | `IMPROVEMENT_REQUIRED` |
| Reject | pre-`REFERRED` | `REJECTED` |
| Alumni refer | `ALUMNI_REVIEW` | `REFERRED` |
| Resubmit | `IMPROVEMENT_REQUIRED` | `ADMIN_REVIEW` |

## APIs added

| Method | Path |
|--------|------|
| GET | `/api/admin/dashboard` |
| GET | `/api/admin/requests?filter=` |
| GET | `/api/admin/request/:id` |
| GET | `/api/admin/alumni` |
| POST | `/api/admin/request/:id/verify` |
| POST | `/api/admin/request/:id/forward` |
| POST | `/api/admin/request/:id/improvement` |
| POST | `/api/admin/request/:id/reject` |
| GET | `/api/admin/activity` |

Legacy: `/api/admin/stats`, `/api/admin/b2b` unchanged.

## Student / alumni reflection

- Student labels: Admin Review, Admin Reviewed, Forwarded To Alumni, Improvements Requested, Referred, Rejected
- Alumni queue: requests in `ALUMNI_REVIEW` assigned to them
- No auto-assign on submit (admin must forward)

## Files modified

- `server/prisma/schema.prisma`
- `server/prisma/migrations/.../migration.sql`
- `server/src/services/workflowService.ts`
- `server/src/services/adminWorkflowService.ts`
- `server/src/services/studentReferralService.ts`
- `server/src/controllers/adminWorkspaceController.ts`
- `server/src/controllers/referralController.ts`
- `server/src/routes/admin.ts`
- `server/src/utils/serializers.ts`
- `server/src/services/studentService.ts`
- `src/pages/AdminDashboard.jsx`
- `src/components/admin/AdminWorkspaceNav.jsx`
- `src/context/ReferralContext.jsx`
- `src/utils/studentHelpers.js`
- `src/App.jsx`
