# [FEATURE] Events and the event phase list (backend)

## 1. Context
An event is the root everything else hangs from. The reference `event` module built during scaffolding follows an older shape (team flag, registration status,
Discord invite). In the agreed model registration open/closed belongs to forms, Discord belongs to its own module, and an event has one current
phase taken from a club-wide list that HR and executives edit.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/04-events-and-phases.md).

## 2. User Story
As an HR member,
I want to create and manage events and set which phase each one is in,
So that the team always sees where every event stands.

## 3. Functional Requirements
- [ ] The API must let HR create an event with name, dates, location, description.
- [ ] The API must let HR edit an event, archive it, and set its current phase from the phase list.
- [ ] The API must let HR and executives add, rename, reorder and delete phase names.
- [ ] The system must reject `endsAt` before `startsAt`.
- [ ] The system must refuse to delete a phase an event uses.
- [ ] The system must not offer hard deletion of events; archived events stay readable and cannot be edited.
- [ ] The reference module is adapted: remove the team flag, registration status and Discord invite; add the phase; migrate the table.

## 4. User Flow
1. HR opens Events and sees the list with search and phase filters.
2. HR clicks "New event", fills the form and submits.
3. The frontend posts to the API; the backend validates and stores it.
4. The new event opens on its detail page, from which later features are reached.
5. HR changes the phase from a select on the detail page; the list reflects it.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/04-events-and-phases.md).

## 6. Backend Requirements
- Module `event` (exists): tables `events` (name, description, location, starts_at, ends_at, phase_id, archived_at, created_by) and `event_phases` (name unique, position).
- New migration altering the existing table; update repository, domain, util, DTOs and the contract.
- Endpoints: see section 7; permissions `any` to read, `events.create` to write.
- Rules in the domain: date order, archived events immutable, phase in use not deletable. Typed exceptions for each.
- Offset pagination on the list, never an unbounded list.

## 7. API Contract
Implemented by this issue.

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
- [ ] Given `endsAt` before `startsAt`, when an event is created, then the API answers 400.
- [ ] Given an event uses a phase, when HR deletes that phase, then it answers 409.
- [ ] Given an archived event, when HR edits it, then it answers 409.
- [ ] Given a caller without `events.create`, when it calls a write endpoint, then the API answers 403.
- [ ] The contract parity spec passes.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Discord fields (issue 17), registration open/closed (forms, issue 09), teams, dates on phases or a timeline view, event results.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 03; 05 to 17 hang off an event.
- References: [data-model](../../guides/backend/data-model.md), scope S2 and S3.
- Frontend counterpart: [frontend](../frontend/04-events-and-phases.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including the integration spec for the repository.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated (data model matches the migration).
