# [FEATURE] Review decisions (frontend)

## 1. Context
No one is accepted, waitlisted or rejected without a recorded human decision: who, when, outcome and a reason. Reviewers (HR or delegated members) decide one person at a time or in bulk. A decision moves the
event person along its workflow and, on acceptance, issues the QR code. HR can also add a person directly, which is recorded as an accepted decision so the same rule holds for people who never filled a form.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/14-review-decisions.md).

## 2. User Story
As a reviewer,
I want to record accept, waitlist or reject decisions with a reason,
So that every outcome is traceable and the platform moves people to the right stage.

## 3. Functional Requirements
- [ ] The UI must let a reviewer record a decision on an event person or submission: outcome (accepted, waitlisted, rejected), an optional reason (required for rejected), and an optional target stage when the workflow has several stages of that kind.
- [ ] The UI must let a reviewer decide in bulk and receive a per-item result; one failure never blocks the others.
- [ ] The UI must let HR add a person directly to a workflow (name, email, optional Discord ID, organization, team).
- [ ] Staff and participant workflows always have a review stage; for other types the review screen is optional but the decision rules still hold.

## 4. User Flow
1. The reviewer opens an event's Review page and picks a workflow and a stage.
2. They see the people waiting there and open one, with answers if they may read them.
3. They choose an outcome, write a reason and confirm.
4. The frontend posts the decision; the backend stores it, moves the person and issues the QR on acceptance.
5. The person disappears from the queue and appears at the new stage; the decision shows in the history.

## 5. Frontend Requirements
- Feature `review`: queue table per workflow and stage with multi-select for bulk, decision dialog (outcome radio, reason textarea, target stage select when needed), decision history list, "Add person" dialog for HR.
- Reasons are required for rejection with an inline message; bulk dialog shows how many are affected and the per-item results afterwards.
- States: loading, empty queue ("Nothing waiting for review"), error with retry, partial-success summary for bulk, success toast.
- Permissions: decide with `events.review`; add directly with `events.create`; answers only with `events.responses.read`.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/14-review-decisions.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/14-review-decisions.md); the types come from `packages/contracts`.

**Endpoint:** `POST /v1/staff/review/decide`

**Request:**
```json
{ "eventPersonId": "b7c1…", "outcome": "rejected", "reason": "Not enough experience for this track", "targetStageId": null }
```

**Success response:** `200 OK`
```json
{ "data": { "decisionId": "2e90…", "eventPersonId": "b7c1…", "outcome": "rejected", "stageId": "a4…", "decidedBy": "123456789012345678", "decidedAt": "2026-11-22T14:03:00Z" } }
```

**Other endpoints:** `POST review/decide-bulk` (`{ "items": [ … ] }` with per-item results), `POST review/add-directly`, `GET review/list`.

**Expected errors:**
- `400` — invalid input or missing reason for a rejection.
- `401` — not authenticated.
- `403` — lacks `events.review` (or `events.create` for add-directly).
- `404` — event person, workflow or stage not found.
- `409` — no stage of that kind, event archived, ambiguous target stage.
- `503` — MCID unreachable during the permission check.

## 8. Acceptance Criteria
- [ ] Given a volunteer without `events.review`, then the decision controls are hidden; the history lists every decision in order.
- [ ] Given a rejection without a reason, then the dialog shows the inline message and does not submit.
- [ ] Given a bulk decision, then the results dialog lists each item's outcome.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Sending emails (issue 16), the Discord ID confirmation (phase 2), automatic decisions or rules, review per team application beyond the event person, changing a decision's history.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 08, 11, 13; feeds 16.
- References: [module-map](../../guides/backend/module-map.md) flow B, scope S10.
- Needs the [backend counterpart](../backend/14-review-decisions.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
