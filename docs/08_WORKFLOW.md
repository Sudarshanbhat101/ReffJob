# Referral workflow

## States

```
CREATED → SUBMITTED → UNDER_REVIEW → ALUMNI_ASSIGNED → REVIEWING
                                                              ↓
                    REFERRED / REJECTED / FEEDBACK_GIVEN ←────┘
```

## Happy path

1. **Student** logs in (OTP), submits job URL + resume link.  
2. System sets `SUBMITTED`, emails student, auto-assigns alumni → `REVIEWING`.  
3. **Alumni** sees request (student name + college only).  
4. Alumni approves → `REFERRED` (UI: Referred) or declines → `REJECTED` (UI: Declined).  
5. Student receives email notification; dashboard updates.

## Illegal transitions

Blocked by `assertTransition()` — e.g. cannot go from `REFERRED` back to `SUBMITTED`.

## Admin path

- `POST /api/referrals/:id/review` — SUBMITTED → UNDER_REVIEW  
- `POST /api/referrals/:id/assign` — assign specific alumni  

## Email events

| Event | Recipient |
|-------|-----------|
| OTP | Student / Alumni |
| Request submitted | Student |
| State changed | Student |
| B2B submit | Contact email |
