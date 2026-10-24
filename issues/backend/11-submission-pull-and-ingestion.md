# [FEATURE] Submission pull and ingestion (backend)

## 1. Context
Registrations pass through MCID's inbound webhook and the platform pulls them back, so MCID holds the raw submission until it is deleted and the platform owns the responses. The pull must be
idempotent, resume from a cursor, run on a schedule and on HR's request, and turn each new submission into answers and, for registration forms, a person and an event person at the workflow's intake stage.
MCID's current read endpoints need a member session and page by offset, so this issue depends on the project-key read endpoint (change M1).

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/11-submission-pull-and-ingestion.md).

## 2. User Story
As an HR member,
I want new registrations to appear in the platform automatically and be able to pull them on demand,
So that I can start reviewing people without any manual import.

## 3. Functional Requirements
- [ ] The system must pull, per form with a linked webhook, the submissions after the stored cursor, oldest first, and skip any `mcid_submission_id` it already holds.
- [ ] The system must run the pull on a schedule (`PULL_INTERVAL_SECONDS`) and on demand from HR; both use the same function and a per-form lock so they never run the same cursor together.
- [ ] For each new submission, one transaction must store the submission and answers and advance the cursor with the page.
- [ ] For a `registration` form the system must match or create the person (Discord ID first, then email), create the event person at the workflow's intake stage, and mark the newest submission per person and form as current.
- [ ] For any other form the system must link the submission to an existing event person when the Discord ID or email matches, and store it unlinked otherwise.
- [ ] If the pull fails, the cursor must not advance and the next pull must retry; MCID outages must never lose or duplicate data.
- [ ] A staff applicant who is not a club member must be stored as an unlinked submission with a visible reason, not silently dropped.
- [ ] The API must let HR see per form the last pull, the last error and the number of registrations waiting for MCID.
- [ ] Until M1 exists, HR can import an MCID CSV export through the same ingestion path.

## 4. User Flow
1. The scheduler wakes up and takes the lock for a form.
2. The backend asks MCID for submissions after the cursor.
3. For each new submission it stores the data and creates or updates the person and event person.
4. The cursor advances; the lock is released.
5. HR opens the form's responses (issue 12) and sees the new entries; "Pull now" repeats the same steps.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/11-submission-pull-and-ingestion.md).

## 6. Backend Requirements
- Module `submission` (exists from issue 10): tables `submissions`, `answers`, `ingest_cursors`; unique `mcid_submission_id` and `client_ref`.
- Depends on `form`, `workflow` (intake stage) and `person` (match and create); uses `McidWebhookService.listSubmissions` and the worker harness.
- Per-form Postgres advisory lock around the page transaction.
- Endpoints: `POST submission/pull/:formId`, `GET submission/status/:formId`, `POST submission/import-csv/:formId` (interim).
- Typed exceptions: form not linked, pull already running, MCID unavailable.
- Integration specs: duplicate skipped, cursor transaction rolls back on failure, concurrent pulls serialised.

## 7. API Contract
Implemented by this issue.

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
- [ ] Given a submission already stored, when it is pulled again, then it is skipped and nothing is duplicated.
- [ ] Given MCID fails halfway, when the pull is retried, then the cursor equals the last committed page and no submission is missing or doubled.
- [ ] Given a registration from a known Discord ID, then it reuses the person and creates the event person at the intake stage once.
- [ ] Given a resubmission from the same person, then it is a new submission and becomes the current one without a second event person.
- [ ] Given two pulls started together, then one runs and the other answers 409.
- [ ] Given a feedback form submission from a known email, then it is linked to that event person and creates no person.
- [ ] Unauthorized users cannot pull or import; MCID being down never loses a registration.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Webhook creation (M2), file answers, editing submissions, the Discord ID confirmation (phase 2), deleting submissions in MCID.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 07, 08, 09, 10; **MCID change M1** (project-key read with a stable cursor; the CSV bridge covers the gap).
- References: [module-map](../../guides/backend/module-map.md) flow A, [api-endpoints](../../guides/backend/api-endpoints.md) section 2.
- Frontend counterpart: [frontend](../frontend/11-submission-pull-and-ingestion.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including the concurrency and rollback integration specs.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
