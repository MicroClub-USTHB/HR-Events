# [FEATURE] Workflows and stages (frontend)

## 1. Context
Each person type moves through its own steps in an event: for example a participant goes from intake through review to accepted or rejected and finally attended, while a
guest may only be invited, confirmed and attended. HR and executives define these workflows per event, each attached to one person type, with free stage names and a closed list of
stage kinds the code relies on. The workflow module is also the only place that moves a person between stages.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/08-workflows-and-stages.md).

## 2. User Story
As an HR member or executive,
I want to design the workflow each type of person follows in an event,
So that the platform reflects how we actually run that event.

## 3. Functional Requirements
- [ ] The UI must let HR create several workflows per event, each attached to exactly one person type, optionally starting from a default workflow of that type.
- [ ] The UI must let HR and executives create and edit the default workflows.
- [ ] The UI must let HR add, rename, reorder and delete stages; each stage has a kind: intake, review, accepted, waitlisted, rejected, checkpoint, attended.
- [ ] The UI must handle an event with no workflow for a type without error (intake simply cannot admit anyone yet).

## 4. User Flow
1. HR opens an event and selects Workflows.
2. HR clicks "New workflow", picks a person type and optionally a default to start from.
3. HR adds or reorders stages and picks a kind for each.
4. The frontend saves each change; the backend validates the invariants and rejects a violation with a clear reason.
5. The workflow appears in the forms builder and the people filters.

## 5. Frontend Requirements
- Feature `workflows`: list per event, editor with a sortable stage list (drag or move buttons), kind select with an explanation of what each kind means, add and delete stage, "start from default" action, defaults page under Settings.
- Show invariant violations inline (for example "A review stage is required for participants").
- Event person history component (reused by the people drawer).
- States: loading, empty ("No workflow for this type yet"), error with retry, success toast, disabled delete with the reason when a stage holds people.
- Permissions: write controls with `events.create`; others read-only.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/08-workflows-and-stages.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/08-workflows-and-stages.md); the types come from `packages/contracts`.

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
- [ ] Given a stage holds event persons, then its delete action is disabled and explains why.
- [ ] Unauthorized users see workflows read-only.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Rules, triggers and actions, automatic moves, event results, per-stage permissions, workflow templates beyond the per-type default.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 06, 07; used by 09, 11, 13, 14, 16.
- References: [module-map](../../guides/backend/module-map.md), workflow invariants in the scope guide (S11).
- Needs the [backend counterpart](../backend/08-workflows-and-stages.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
