# [FEATURE] Person type list (backend)

## 1. Context
Every person linked to an event has a type: staff, participant, jury, mentor, guest, sponsor, partner, or anything HR needs next. The type is an attribute of that link, and its value comes from a list HR and executives can expand
without a developer. The list holds names only. `staff` and `participant` are built in and locked, because the few rules that depend on a type (staff must be club members, staff get no waitlist or rejection email,
review stages, the mandatory Discord ID field, only participants join teams) are keyed on them. Everything else about a type is decided by the workflow and the form HR builds.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/06-person-types.md).

## 2. User Story
As an HR member or executive,
I want to add new kinds of people an event can involve,
So that I can manage every human resource of an event without waiting for a code change.

## 3. Functional Requirements
- [ ] The API must let HR and executives add, rename and archive person types.
- [ ] The list is seeded with `staff`, `participant`, `jury`, `mentor`, `guest`, `sponsor`, `partner`.
- [ ] Type names are unique.
- [ ] The system must refuse to rename or archive the built-in `staff` and `participant`.
- [ ] The system must not hard-delete a type: archiving hides it from new workflows while existing workflows and event persons keep working.
- [ ] Other modules identify only the two built-in types by key and never hardcode any other type name.

## 4. User Flow
1. An executive opens Settings, then Person types.
2. They click "Add type" and enter a name such as "Speaker".
3. The frontend posts to the API; the backend validates uniqueness.
4. The type becomes selectable when HR creates a workflow.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/06-person-types.md).

## 6. Backend Requirements
- Module `person` (skeleton generated: replace its placeholder table and routes) with its first table `person_types` (name unique, position, is_builtin, archived_at).
- Seed: an idempotent Drizzle seed script under `src/migration/`, run by a script and never at boot, marking `staff` and `participant` as built in.
- Endpoints: list, get, create, update (rename), archive; `any` to read, `events.create` to write.
- Domain exposes `assertUsable(typeId)` (exists and not archived) and the keys of the built-in types for other modules.
- Typed exceptions: type not found, name already used, built-in type locked, type archived.

## 7. API Contract
Implemented by this issue.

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
- [ ] Given a fresh database, when the seed runs twice, then the seven types exist once each and `staff` and `participant` are built in.
- [ ] Given a name already used, when HR creates a type, then the API answers 409.
- [ ] Given the built-in `staff`, when HR renames or archives it, then the API answers 409.
- [ ] Given an archived type, when HR creates a workflow with it (issue 08), then it is refused; existing workflows are unaffected.
- [ ] Given HR adds "Speaker", then it can be chosen for a workflow with no code change.
- [ ] Unauthorized users cannot add or rename types (403).
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Per-type settings or flags, which email a type receives (issue 15), department mapping, hard deletion of a type, per-event type lists.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 04, 05; consumed by 07, 08, 09, 15.
- References: [data-model](../../guides/backend/data-model.md), scope S12 and "Rules that depend on the person type".
- Frontend counterpart: [frontend](../frontend/06-person-types.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including the idempotent seed.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated (status-code table, seed documented).
