# Feature Mapping — Student Workspace (Prototype → Existing UI)

## UI preserved confirmation

| Rule | Status |
|------|--------|
| No color / typography / theme changes | YES |
| No new design system | YES |
| Reuse `glass-card`, `form-input`, `btn-blue`, `btn-outline-purple` | YES |
| Reuse blobs, container, section header pattern from Alumni/Student dashboards | YES |
| No sidebar (prototype sidebar NOT copied) | YES — workspace nav uses existing tab-style controls |
| Navbar unchanged | YES |

**Styling changes: NONE** (only new content blocks using existing classes and inline patterns already in `StudentDashboard.jsx` / `AlumniDashboard.jsx`).

---

## Existing components / patterns reused

| Pattern | Source file | Used for |
|---------|-------------|----------|
| `glass-card` | `index.css` | Stats, request rows, resume, activity, forms |
| `form-input` | `index.css` | New request, profile, settings, search |
| `btn-blue` / `btn-outline-purple` | `index.css` | CTAs, nav actions |
| Tab toggle grid | `StudentDashboard.jsx` | Workspace sub-nav (Dashboard / New / Profile / etc.) |
| Stats card grid (4-col) | `AlumniDashboard.jsx` | Dashboard stats |
| Status badges | `StudentDashboard.jsx` | Request list statuses |
| Toast notifications | `StudentDashboard.jsx` | Success / error |
| `glowing-blob-container` | All dashboards | Background |
| Header label + h2 + subtext | `StudentDashboard.jsx` | Welcome area |
| Empty state + icon | `StudentDashboard.jsx` | Lists, resume |

---

## New components created

| Component | Path | Purpose |
|-----------|------|---------|
| `StudentWorkspaceNav` | `src/components/student/StudentWorkspaceNav.jsx` | In-page links (same visual as tab bar) |
| `studentHelpers` | `src/utils/studentHelpers.js` | Status labels, progress %, filters |
| `StudentNewRequest` | `src/pages/student/StudentNewRequest.jsx` | New referral form |
| `StudentProfile` | `src/pages/student/StudentProfile.jsx` | Profile view/edit |
| `StudentNotifications` | `src/pages/student/StudentNotifications.jsx` | Notification list |
| `StudentSettings` | `src/pages/student/StudentSettings.jsx` | Preferences |

---

## Files modified

| File | Change |
|------|--------|
| `src/pages/StudentDashboard.jsx` | Stats, requests list, activity, resume, search |
| `src/context/ReferralContext.jsx` | Student API methods |
| `src/App.jsx` | Student sub-routes |
| `server/src/app.ts` | Mount `/api/student` |
| `server/src/utils/serializers.ts` | Student payload fields |
| `server/src/controllers/referralController.ts` | Accept `jobTitle`, `jobUrl` on create |

## APIs added

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/student/dashboard` | Welcome data + stats |
| GET | `/api/student/requests` | Paginated/filterable requests |
| POST | `/api/student/request` | Create referral |
| GET | `/api/student/activity` | Recent activity feed |
| GET | `/api/student/resume` | Active CV metadata |
| POST | `/api/student/resume` | Upload PDF (multipart) |
| GET | `/api/student/notifications` | Notifications |
| PATCH | `/api/student/profile` | Update name/college |

Existing `/api/referrals` and `/api/v1/cv/upload` remain; student routes aggregate for the workspace.

---

## Prototype → implementation mapping

| Prototype section | Implementation |
|-------------------|----------------|
| Welcome + helper text | Top of `StudentDashboard` (existing header extended) |
| Stats cards | 4-card grid (Alumni pattern) |
| My referral requests | List with badges, dates, progress |
| Recent activity | Timeline list from workflow logs + notifications |
| Resume | Upload/view/replace using existing CV API |
| New request | `/student/new` form with validation |
| Profile / Notifications / Settings | Dedicated routes, same UI language |
| Search | Filter input on dashboard (client + `?q=` API) |

---

## Verification note

Before/after: layout remains centered dashboard with glass cards and gradient buttons; no RefJobs purple sidebar or prototype-specific chrome added.
