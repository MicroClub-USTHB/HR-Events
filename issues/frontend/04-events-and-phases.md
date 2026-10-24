# [FEATURE] Events and the event phase list (frontend)

## 1. Context
An event is the root everything else hangs from. The reference `event` module built during scaffolding follows an older shape (team flag, registration status,
Discord invite). In the agreed model registration open/closed belongs to forms, Discord belongs to its own module, and an event has one current
phase taken from a club-wide list that HR and executives edit.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/04-events-and-phases.md).

## 2. User Story
As an HR member,
I want to create and manage events and set which phase each one is in,
So that the team always sees where every event stands.

## 3. Functional Requirements
- [ ] The UI must let HR create an event with name, dates, location, description.
- [ ] The UI must let HR edit an event, archive it, and set its current phase from the phase list.
- [ ] The UI must let HR and executives add, rename, reorder and delete phase names.

## 4. User Flow
1. HR opens Events and sees the list with search and phase filters.
2. HR clicks "New event", fills the form and submits.
3. The frontend posts to the API; the backend validates and stores it.
4. The new event opens on its detail page, from which later features are reached.
5. HR changes the phase from a select on the detail page; the list reflects it.

## 5. Frontend Requirements
- Feature `events` (exists; adapt): list page with `DataTable` (search, filters, paging), create and edit dialog, event detail layout with tabs for the later features
  (shown only for roles allowed to use them), archive confirmation.
- Settings page "Event phases": sortable list with add, rename, delete.
- Form: required name and dates, phase select; inline validation messages from zod.
- States: loading skeleton, empty state with a "New event" action, error with retry, success toast.
- Permissions: create, edit and archive controls only with `events.create`; read-only for others.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/04-events-and-phases.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/04-events-and-phases.md); the types come from `packages/contracts`.

**Endpoint:** `POST /v1/staff/event/create`

**Request:**
```json
{
  "name": "Hackathon 2026",
  "description": "24h hackathon",
  "location": "USTHB",
  "startsAt": "2026-12-05T09:00:00Z",
  "endsAt": "2026-12-06T09:00:00Z",
  "phaseId": "6b1f0b0e-2a56-4a54-9b0f-0c1d9f3a7a10"
}
```

**Success response:** `201 Created`
```json
{ "data": { "id": "c0d7…", "name": "Hackathon 2026", "phaseId": "6b1f…", "archivedAt": null } }
```

**Other endpoints:** `GET list`, `GET get/:id`, `PUT update/:id`, `POST archive/:id`, and `event-phase` `list`, `create`, `update/:id`, `reorder`, `delete/:id`
(see the endpoints guide).

**Expected errors:**
- `400` — invalid input or `endsAt` before `startsAt`.
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — event or phase not found.
- `409` — phase still used by an event; event is archived.

## 8. Acceptance Criteria
- [ ] Given valid input, when HR creates an event, then it appears in the list with its phase.
- [ ] Given the API answers 400 for the dates, when HR submits, then the form shows the message.
- [ ] Given a reviewer without `events.create`, when they open an event, then no edit controls are shown.
- [ ] The UI shows the values returned by the backend.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Discord fields (issue 17), registration open/closed (forms, issue 09), teams, dates on phases or a timeline view, event results.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 03; 05 to 17 hang off an event.
- References: [data-model](../../guides/backend/data-model.md), scope S2 and S3.
- Needs the [backend counterpart](../backend/04-events-and-phases.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
