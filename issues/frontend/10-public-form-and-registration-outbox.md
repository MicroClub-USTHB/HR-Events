# [FEATURE] Public form and registration outbox (frontend)

## 1. Context
People fill the form without an account. Their submission must never be lost, even when MCID is down, so it is written to a local outbox first and sent to the form's MCID webhook with
retries. MCID rejects a replayed signature, so each attempt is signed afresh. This issue builds what the participant sees and the sending side; pulling submissions back is issue 11.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/10-public-form-and-registration-outbox.md).

## 2. User Story
As a participant, applicant or guest,
I want to fill in a form from a link and know my answers were received,
So that I do not have to submit again if something goes wrong.

## 3. Functional Requirements
- [ ] Anyone with the link can open the public form while it is open; a closed form shows a clear "registration closed" page and an unknown link shows not found.
- [ ] The page must state what is stored and why (wording supplied before the first public event, decision #9).
- [ ] The UI must let HR see how many registrations are waiting for MCID.

## 4. User Flow
1. The participant opens the public link.
2. The page loads the form definition.
3. The participant fills in the fields and submits.
4. The frontend posts the answers; the backend validates and writes the outbox row.
5. The page shows a confirmation; the worker sends the registration to MCID in the background.

## 5. Frontend Requirements
- Feature `public-form` with a public route outside `dashboard/` (no auth guard, no dashboard chrome): form renderer built from the definition, field components per type, inline errors from the API, submit button with pending state.
- Pages: form, success, closed, not found, rate limited, generic error with retry.
- Accessibility: labelled fields, keyboard navigation, error summary announced to assistive technology; works on a phone.
- A short privacy notice area fed by configuration, not hardcoded text.
- No dashboard code or MCID data reaches this bundle.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/10-public-form-and-registration-outbox.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/10-public-form-and-registration-outbox.md); the types come from `packages/contracts`.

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
- [ ] Given MCID is down, when the participant submits, then they still see the success page.
- [ ] Given the API answers 422, then the form shows every error inline next to its field.
- [ ] Given a closed form, then the page shows "registration closed".
- [ ] Given the API answers 429, then the page shows a friendly rate-limited message.
- [ ] The public bundle contains no dashboard code.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Pulling submissions and creating people (issue 11), file uploads, editing a submission after sending (a correction is a new submission), the consent wording and retention rule (decision #9).
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 01, 09; blocked in a real environment by MCID change M2 (webhook exists) and the project key.
- References: [module-map](../../guides/backend/module-map.md) flow A, MCID inbound webhook documentation in the MCID repository.
- Needs the [backend counterpart](../backend/10-public-form-and-registration-outbox.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested (public bundle checked for leakage).
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
