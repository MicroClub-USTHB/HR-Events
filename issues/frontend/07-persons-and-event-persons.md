# [FEATURE] Persons and event persons (frontend)

## 1. Context
A person (name, email, optional Discord ID, optional organization) is a global identity reused across events; an event person puts that person in one event through
one workflow, with an optional team and a current stage. The same email or Discord ID must resolve to the same person. This issue builds the identity and
event person model and everything HR does with people once they exist; people arrive through submissions (issue 11) and direct adds (issue 14).

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/07-persons-and-event-persons.md).

## 2. User Story
As an HR member,
I want to see everyone involved in an event, edit their details and put them in teams,
So that I know who is who and who works with whom.

## 3. Functional Requirements
- [ ] The UI must let HR list the event persons of an event with filters (workflow, stage, team, person type, search by name or email) and open one.
- [ ] The UI must let HR edit a person's name, email, organization, phone and Discord ID, and can assign or clear an event person's team.

## 4. User Flow
1. HR opens an event and selects the People tab.
2. HR filters by workflow or team and opens a person.
3. HR edits the details or picks a team from a select.
4. The frontend sends the update; the backend validates the team and saves.
5. The list and the detail show the new values.

## 5. Frontend Requirements
- Feature `people`: `DataTable` with filters and search, detail drawer, edit dialog, team select, link to the event person's history (issue 08) and to the submission (issue 12) when the viewer may read it.
- Form validation: name and valid email required, Discord ID format (17 to 20 digits) when present.
- States: loading, empty ("Nobody has joined this event yet"), error with retry, success toast.
- Permissions: edit and team assignment with `events.create`; the list needs `events.create`, `events.review` or `events.responses.read`.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/07-persons-and-event-persons.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/07-persons-and-event-persons.md); the types come from `packages/contracts`.

**Endpoint:** `PUT /v1/staff/person/assign-team/:eventPersonId`

**Request:**
```json
{ "teamId": "3f2a…" }
```

**Success response:** `200 OK`
```json
{ "data": { "eventPersonId": "b7c1…", "personId": "55e0…", "eventId": "c0d7…", "teamId": "3f2a…", "stageId": "d0f4…" } }
```

**Other endpoints:** `GET /v1/staff/person/list?eventId=&workflowId=&stageId=&teamId=&personTypeId=&search=&page=`, `GET get/:eventPersonId`,
`PUT update/:eventPersonId`.

**Expected errors:**
- `400` — invalid input.
- `401` — not authenticated.
- `403` — lacks the required permission.
- `404` — event person or team not found.
- `409` — team archived, in another event, or of a kind that does not match the event person's type; email or Discord ID already belongs to another person.
- `503` — MCID unreachable during a required membership check.

## 8. Acceptance Criteria
- [ ] Given HR clears the team, then the event person has no team and the list still shows it.
- [ ] Unauthorized users see people read-only and no answers anywhere.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Creating event persons from the UI (issue 14, "add directly") or from submissions (issue 11), merging two persons, deleting persons, department display, the
Discord ID confirmation by a reviewer (phase 2).
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 05, 06; used by 08, 11, 13, 14, 16.
- References: [module-map](../../guides/backend/module-map.md), scope S5, decision #9 (retention) covers the global person.
- Needs the [backend counterpart](../backend/07-persons-and-event-persons.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
