# [FEATURE] Submission pull and ingestion (frontend)

## 1. Context
Registrations pass through MCID's inbound webhook and the platform pulls them back, so MCID holds the raw submission until it is deleted and the platform owns the responses. The pull must be
idempotent, resume from a cursor, run on a schedule and on HR's request, and turn each new submission into answers and, for registration forms, a person and an event person at the workflow's intake stage.
MCID's current read endpoints need a member session and page by offset, so this issue depends on the project-key read endpoint (change M1).

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/11-submission-pull-and-ingestion.md).

## 2. User Story
As an HR member,
I want new registrations to appear in the platform automatically and be able to pull them on demand,
So that I can start reviewing people without any manual import.

## 3. Functional Requirements
- [ ] The UI must let HR see per form the last pull, the last error and the number of registrations waiting for MCID.
- [ ] Until M1 exists, HR can import an MCID CSV export through the same ingestion path.

## 4. User Flow
1. The scheduler wakes up and takes the lock for a form.
2. The backend asks MCID for submissions after the cursor.
3. For each new submission it stores the data and creates or updates the person and event person.
4. The cursor advances; the lock is released.
5. HR opens the form's responses (issue 12) and sees the new entries; "Pull now" repeats the same steps.

## 5. Frontend Requirements
- Feature `submissions` (status part): a status card on the form page with last pull time, last error, waiting count, a "Pull now" button with pending state, and an "Import CSV" action while the interim bridge exists.
- States: idle, pulling, success with the number of new submissions, error with the reason, never-pulled.
- Permissions: pull and import with `events.create`.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/11-submission-pull-and-ingestion.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/11-submission-pull-and-ingestion.md); the types come from `packages/contracts`.

**Endpoint:** `POST /v1/staff/submission/pull/:formId`

**Request:** no body.

**Success response:** `200 OK`
```json
{ "data": { "formId": "f31c…", "newSubmissions": 12, "skipped": 3, "unlinked": 1, "lastPulledAt": "2026-11-20T10:15:00Z" } }
```

**Other endpoints:** `GET /v1/staff/submission/status/:formId`, `POST /v1/staff/submission/import-csv/:formId` (multipart, interim).

**Expected errors:**
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — form not found.
- `409` — pull already running, or the form has no linked webhook.
- `503` — MCID unreachable (the cursor is unchanged).

## 8. Acceptance Criteria
- [ ] Given HR clicks "Pull now", then the button shows a pending state and then the number of new submissions.
- [ ] Given the last pull failed, then the status card shows the error and offers a retry.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Webhook creation (M2), file answers, editing submissions, the Discord ID confirmation (phase 2), deleting submissions in MCID.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 07, 08, 09, 10; **MCID change M1** (project-key read with a stable cursor; the CSV bridge covers the gap).
- References: [module-map](../../guides/backend/module-map.md) flow A, [api-endpoints](../../guides/backend/api-endpoints.md) section 2.
- Needs the [backend counterpart](../backend/11-submission-pull-and-ingestion.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
