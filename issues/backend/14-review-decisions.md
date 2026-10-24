# [FEATURE] Review decisions (backend)

## 1. Context
No one is accepted, waitlisted or rejected without a recorded human decision: who, when, outcome and a reason. Reviewers (HR or delegated members) decide one person at a time or in bulk. A decision moves the
event person along its workflow and, on acceptance, issues the QR code. HR can also add a person directly, which is recorded as an accepted decision so the same rule holds for people who never filled a form.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/14-review-decisions.md).

## 2. User Story
As a reviewer,
I want to record accept, waitlist or reject decisions with a reason,
So that every outcome is traceable and the platform moves people to the right stage.

## 3. Functional Requirements
- [ ] The API must let a reviewer record a decision on an event person or submission: outcome (accepted, waitlisted, rejected), an optional reason (required for rejected), and an optional target stage when the workflow has several stages of that kind.
- [ ] The API must let a reviewer decide in bulk and receive a per-item result; one failure never blocks the others.
- [ ] One transaction must store the decision, move the event person to a stage of the outcome's kind, write the stage transition, and for accepted issue the QR token.
- [ ] The API must let HR add a person directly to a workflow (name, email, optional Discord ID, organization, team); the system matches or creates the person and records an accepted decision with source `direct_add`.
- [ ] The system must refuse a decision for a type or workflow that has no stage of the outcome's kind, and a decision on an archived event.
- [ ] A later decision on the same event person is a new row; the history keeps every decision and the current stage follows the latest.
- [ ] The system must check `events.review` live and fail closed when MCID is unreachable.
- [ ] Staff and participant workflows always have a review stage; for other types a review stage is optional but the decision rules still hold.

## 4. User Flow
1. The reviewer opens an event's Review page and picks a workflow and a stage.
2. They see the people waiting there and open one, with answers if they may read them.
3. They choose an outcome, write a reason and confirm.
4. The frontend posts the decision; the backend stores it, moves the person and issues the QR on acceptance.
5. The person disappears from the queue and appears at the new stage; the decision shows in the history.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/14-review-decisions.md).

## 6. Backend Requirements
- Module `review` (skeleton generated: replace its placeholder table and routes): table `review_decisions`; depends on `submission`, `workflow`, `checkin` and `person`.
- Domain: decision rules, orchestration in one transaction (decision, `workflow.moveToKind`, `checkin.issue`), `addDirectly` (match or create person via `person`, create the event person at the intake stage, then decide accepted).
- Endpoints: `POST review/decide`, `POST review/decide-bulk`, `POST review/add-directly`, `GET review/list`.
- Typed exceptions: no stage for this outcome, reason required, event archived, event person not found, staff member required.
- Domain specs for every rule; integration specs for the transaction (rollback leaves no decision without its move).

## 7. API Contract
Implemented by this issue.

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
- [ ] Given an event person in review, when a reviewer accepts it, then a decision exists, the person is at an accepted stage, a transition row exists and a QR token is issued.
- [ ] Given a rejection without a reason, then the API answers 400.
- [ ] Given a bulk request with one invalid item, then the others succeed and the failure is reported per item.
- [ ] Given a failure after the decision insert, then nothing is committed.
- [ ] Given HR adds a person directly, then the person is matched or created, the event person is accepted and the decision source is `direct_add`.
- [ ] Given MCID is down, when a reviewer decides, then the API answers 503 and nothing changes.
- [ ] Given a caller without `events.review`, then the API refuses to record a decision; the history returns every decision in order.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Sending emails (issue 16), the Discord ID confirmation (phase 2), automatic decisions or rules, review per team application beyond the event person, changing a decision's history.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 08, 11, 13; feeds 16.
- References: [module-map](../../guides/backend/module-map.md) flow B, scope S10.
- Frontend counterpart: [frontend](../frontend/14-review-decisions.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including the transaction integration spec.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
