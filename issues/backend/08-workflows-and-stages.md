# [FEATURE] Workflows and stages (backend)

## 1. Context
Each person type moves through its own steps in an event: for example a participant goes from intake through review to accepted or rejected and finally attended, while a
guest may only be invited, confirmed and attended. HR and executives define these workflows per event, each attached to one person type, with free stage names and a closed list of
stage kinds the code relies on. The workflow module is also the only place that moves a person between stages.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/08-workflows-and-stages.md).

## 2. User Story
As an HR member or executive,
I want to design the workflow each type of person follows in an event,
So that the platform reflects how we actually run that event.

## 3. Functional Requirements
- [ ] The API must let HR create several workflows per event, each attached to exactly one person type, optionally starting from a default workflow of that type.
- [ ] The API must let HR and executives create and edit the default workflows.
- [ ] The API must let HR add, rename, reorder and delete stages; each stage has a kind: intake, review, accepted, waitlisted, rejected, checkpoint, attended.
- [ ] The system must enforce: exactly one intake stage; at least one review stage in workflows for `staff` and `participant` (optional for other types); a required review stage cannot be deleted.
- [ ] The system must refuse to delete a stage that holds event persons, and to change a workflow's type once it holds event persons.
- [ ] The system must record every stage change (who, when, from, to, reason) and expose an event person's history.
- [ ] Moving an event person to accepted, waitlisted or rejected is only possible on behalf of a recorded review decision (called by the review module).
- [ ] Editing the default never changes an existing workflow.
- [ ] The system must handle an event with no workflow for a type without error (intake simply cannot admit anyone yet).

## 4. User Flow
1. HR opens an event and selects Workflows.
2. HR clicks "New workflow", picks a person type and optionally a default to start from.
3. HR adds or reorders stages and picks a kind for each.
4. The frontend saves each change; the backend validates the invariants and rejects a violation with a clear reason.
5. The workflow appears in the forms builder and the people filters.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/08-workflows-and-stages.md).

## 6. Backend Requirements
- Module `workflow` (skeleton generated: replace its placeholder table and routes): tables `workflows` (event_id nullable for defaults, name, person_type_id, is_default), `workflow_stages` (workflow_id fk, name, kind, position),
  `stage_transitions` (append-only). Depends on `event` and `person`.
- Domain: invariants above, `moveToStage` and `moveToKind` (used by review, checkin, submission), `getIntakeStage(workflowId)`, counting event persons through the `person` domain.
- Seed: provisional default workflows per seeded type (participant and staff: intake, review, accepted, waitlisted, rejected, attended; others: intake, accepted, attended),
  **to confirm with the owner before merging** (seed content is an open decision).
- Endpoints: workflow list, get, create, update, delete; stage create, update, reorder, delete; history. `any` to read, `events.create` to write.
- Typed exceptions: workflow not found, stage not found, missing intake, review required, stage holds event persons, type locked, type archived.
- Integration specs for the transition writes; domain specs for every invariant.

## 7. API Contract
Implemented by this issue.

**Endpoint:** `POST /v1/staff/workflow/create`

**Request:**
```json
{ "eventId": "c0d7…", "name": "Participants", "personTypeId": "1d9e…", "fromWorkflowId": "7c52…" }
```

**Success response:** `201 Created`
```json
{
  "data": {
    "id": "e4b8…", "eventId": "c0d7…", "name": "Participants", "personTypeId": "1d9e…",
    "stages": [
      { "id": "a1…", "name": "Registered", "kind": "intake", "position": 1 },
      { "id": "a2…", "name": "Screening", "kind": "review", "position": 2 },
      { "id": "a3…", "name": "Accepted", "kind": "accepted", "position": 3 }
    ]
  }
}
```

**Other endpoints:** workflow `list`, `get/:id`, `update/:id`, `delete/:id`; `stage/create`, `stage/update/:stageId`, `stage/reorder/:workflowId`, `stage/delete/:stageId`; `history/:eventPersonId`.

**Expected errors:**
- `400` — invalid input.
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — event, workflow, stage or person type not found.
- `409` — invariant broken, stage or workflow still holds event persons, type locked, type archived.

## 8. Acceptance Criteria
- [ ] Given a workflow for participants, when HR deletes its only review stage, then the API answers 409 with the invariant named; given a workflow for a jury, it may have no review stage.
- [ ] Given a workflow with event persons, when HR changes its person type, then the API answers 409.
- [ ] Given a stage holds event persons, when HR deletes it, then the API answers 409.
- [ ] Given a default workflow is edited, then workflows already created from it are unchanged.
- [ ] Given an event person is moved, then a transition row with actor and times exists and the history endpoint returns it in order.
- [ ] Given a direct request to move an event person to accepted without a review decision, then it is refused.
- [ ] Unauthorized users cannot change workflows (403).
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Rules, triggers and actions, automatic moves, event results, per-stage permissions, workflow templates beyond the per-type default.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 06, 07; used by 09, 11, 13, 14, 16.
- References: [module-map](../../guides/backend/module-map.md), workflow invariants in the scope guide (S11).
- Frontend counterpart: [frontend](../frontend/08-workflows-and-stages.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including integration specs.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
