# Student workspace features (prototype-aligned)

## What
Implemented full student dashboard functionality per prototype reference, using existing ReffJob UI only (glass cards, gradients, no sidebar clone).

## Backend
- `/api/student/*` routes for dashboard, requests, request create, activity, resume, notifications, profile.
- Activity built from `workflow_states` + `notifications` + CV uploads.
- Stats derived from workflow states mapped to In review / Referred / Rejected.

## Frontend
- Expanded `/student` dashboard with stats, list, activity, resume, search.
- Sub-routes: `/student/new`, `/student/profile`, `/student/notifications`, `/student/settings`.
- `StudentWorkspaceNav` reuses tab-bar visual pattern from original student dashboard.

## UI preservation
No theme changes. No prototype sidebar. Navbar unchanged.
