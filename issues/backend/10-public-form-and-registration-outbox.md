# [FEATURE] Public form and registration outbox (backend)

## 1. Context
People fill the form without an account. Their submission must never be lost, even when MCID is down, so it is written to a local outbox first and sent to the form's MCID webhook with
retries. MCID rejects a replayed signature, so each attempt is signed afresh. This issue builds what the participant sees and the sending side; pulling submissions back is issue 11.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/10-public-form-and-registration-outbox.md).

## 2. User Story
As a participant, applicant or guest,
I want to fill in a form from a link and know my answers were received,
So that I do not have to submit again if something goes wrong.

## 3. Functional Requirements
- [ ] The public definition endpoint answers while the form is open, `410` when it is closed and `404` for an unknown link.
- [ ] The system must validate every answer against the form's fields (required, format, options) and return every error at once.
- [ ] The system must write a `registration_outbox` row before any network call and always answer "received" once validation passes.
- [ ] A worker must send outbox rows to the form's MCID webhook, signing at send time, with exponential backoff and jitter, and never give up on a registration.
- [ ] The payload must carry a `client_ref` so a lost response cannot produce a duplicate submission on our side.
- [ ] The system must honour MCID's `429` and `410` responses (back off; mark the form's webhook inactive for HR) and never log answers.
- [ ] The public routes must be rate limited per IP and per form.
- [ ] The API must let HR see how many registrations are waiting for MCID.

## 4. User Flow
1. The participant opens the public link.
2. The page loads the form definition.
3. The participant fills in the fields and submits.
4. The frontend posts the answers; the backend validates and writes the outbox row.
5. The page shows a confirmation; the worker sends the registration to MCID in the background.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/10-public-form-and-registration-outbox.md).

## 6. Backend Requirements
- Module `submission` (skeleton generated: replace its placeholder table and routes); table `registration_outbox` (payload, idempotency_key, status, attempts, next_attempt_at, locked_until, last_error, sent_at).
- Public endpoints in the `public` scope with `@AppPublic()` and the throttler policy; `form` serves the definition, `submission` accepts the submit.
- Domain builds a zod schema from the form fields, writes the outbox row, and exposes the send handler; the worker claims rows with `FOR UPDATE SKIP LOCKED`.
- `McidWebhookService.send` signs `t=<unix>,v1=<hmac>` per attempt; error mapping per the MCID contract (`401`, `403`, `404`, `409`, `410`, `422`, `429`).
- Status endpoint for HR: waiting count, last error.
- Integration specs for the claim query and the retry state machine; domain specs for validation.

## 7. API Contract
Implemented by this issue.

**Endpoint:** `POST /v1/public/submission/submit/:slug`

**Request:**
```json
{ "answers": { "discord_id": "123456789012345678", "name": "Sara B.", "email": "sara@example.com", "team_name": "Les Codeurs" } }
```

**Success response:** `202 Accepted`
```json
{ "data": { "received": true } }
```

**Other endpoints:** `GET /v1/public/form/get/:slug` (definition), `GET /v1/staff/submission/status/:formId` (`events.create`).

**Expected errors:**
- `404` — unknown slug.
- `410` — form closed.
- `422` — validation errors, every field listed.
- `429` — rate limited.

## 8. Acceptance Criteria
- [ ] Given an open form and valid answers, when the participant submits, then the API answers 202 and one outbox row exists.
- [ ] Given MCID is down, when the participant submits, then the row stays pending and is sent when MCID returns.
- [ ] Given two send attempts of one row, then their signatures differ and neither is replayed.
- [ ] Given invalid answers, when submitted, then the API answers 422 listing every error and no outbox row is written.
- [ ] Given a closed form, then the submit endpoint answers 410.
- [ ] Given more requests than the limit from one IP, then the API answers 429.
- [ ] No answers or secrets appear in logs.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Pulling submissions and creating people (issue 11), file uploads, editing a submission after sending (a correction is a new submission), the consent wording and retention rule (decision #9).
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 01, 09; blocked in a real environment by MCID change M2 (webhook exists) and the project key.
- References: [module-map](../../guides/backend/module-map.md) flow A, MCID inbound webhook documentation in the MCID repository.
- Frontend counterpart: [frontend](../frontend/10-public-form-and-registration-outbox.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including integration specs.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary; the public routes added to the pinned security spec.
