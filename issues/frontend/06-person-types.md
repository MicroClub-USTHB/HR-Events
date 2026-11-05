# [FEATURE] Person type list (frontend)

## 1. Context
Every person linked to an event has a type: staff, participant, jury, mentor, guest, sponsor, partner, or anything HR needs next. The type is an attribute of that link, and its value comes from a list HR and executives can expand
without a developer. The list holds names only. `staff` and `participant` are built in and locked, because the few rules that depend on a type (staff must be club members, staff get no waitlist or rejection email,
review stages, the mandatory Discord ID field, only participants join teams) are keyed on them. Everything else about a type is decided by the workflow and the form HR builds.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/06-person-types.md).

## 2. User Story
As an HR member or executive,
I want to add new kinds of people an event can involve,
So that I can manage every human resource of an event without waiting for a code change.

## 3. Functional Requirements
- [ ] The UI must let HR and executives add, rename and archive person types.

## 4. User Flow
1. An executive opens Settings, then Person types.
2. They click "Add type" and enter a name such as "Speaker".
3. The frontend posts to the API; the backend validates uniqueness.
4. The type becomes selectable when HR creates a workflow.

## 5. Frontend Requirements
- Feature `person-types`: a settings page with the list, an add dialog, inline rename, archive confirmation, archived types in a collapsed section, built-in types shown with a lock and no rename or archive action.
- Form: a single required, unique name field with inline validation.
- States: loading, error with retry, success toast, archived-only section renders.
- Permissions: write controls with `events.create`; others see the list read-only.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/06-person-types.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/06-person-types.md); the types come from `packages/contracts`.

**Endpoint:** `POST /v1/staff/person-type/create`

**Request:**
```json
{ "name": "Speaker" }
```

**Success response:** `201 Created`
```json
{ "data": { "id": "9a41…", "name": "Speaker", "isBuiltin": false, "archivedAt": null } }
```

**Other endpoints:** `GET list`, `GET get/:id`, `PUT update/:id`, `POST archive/:id`.

**Expected errors:**
- `400` — invalid input.
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — type not found.
- `409` — name already used, or an attempt to rename or archive `staff` or `participant`.

## 8. Acceptance Criteria
- [ ] Given HR adds "Speaker", then it can be chosen for a workflow with no code change.
- [ ] Unauthorized users see the list read-only.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Per-type settings or flags, which email a type receives (issue 15), department mapping, hard deletion of a type, per-event type lists.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 04, 05; consumed by 07, 08, 09, 15.
- References: [data-model](../../guides/backend/data-model.md), scope S12 and "Rules that depend on the person type".
- Needs the [backend counterpart](../backend/06-person-types.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
