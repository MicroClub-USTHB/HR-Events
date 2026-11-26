# [FEATURE] Teams (backend)

## 1. Context
Teams are for **participants only** (design change of 4 Nov 2026, issue #51): they group the participants of an event's competition (solo is allowed). A team belongs to one event, an event person is in at most one team
of its event and may be in none, and people of any other type, `staff` included, are never in a team. An event can have no teams. The club members working on an event are tracked by the separate
event staff records (issue #51: Discord ID and a department label).

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/05-teams.md).

## 2. User Story
As an HR member,
I want to define the participant teams of an event,
So that I can assign participants to them.

## 3. Functional Requirements
- [x] The API must let HR create, edit and archive teams of an event, with a name and a description. A team has no kind.
- [x] Team names are unique per event.
- [x] The system must not offer hard deletion; an archived team keeps its history and cannot receive new members.
- [x] The system must handle an event with no teams, without error.

## 4. User Flow
1. HR opens an event and selects the Teams tab.
2. HR clicks "New team", enters a name and a description.
3. The frontend posts to the API; the backend validates uniqueness within the event.
4. The new team appears in the list.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/05-teams.md).

## 6. Backend Requirements
- Module `team` (skeleton generated: replace its placeholder table and routes): table `teams` (event_id as a plain uuid, name, description, archived_at); unique (event_id, name).
- Depends on the `event` domain only (to confirm the event exists and is not archived). Whether a person may join a team is enforced by `person`: only `participant` event persons.
- Endpoints: list, get, create, update, archive; permissions `any` to read, `events.create` to write.
- Typed exceptions: team not found, name already used in this event, team archived.

## 7. API Contract
Implemented by this issue.

**Endpoint:** `POST /v1/staff/team/create`

**Request:**
```json
{ "eventId": "c0d7…", "name": "Team Alpha", "description": "Hackathon participants, track A" }
```

**Success response:** `201 Created`
```json
{ "data": { "id": "3f2a…", "eventId": "c0d7…", "name": "Team Alpha", "description": "Hackathon participants, track A", "archivedAt": null } }
```

**Expected errors:**
- `400` — invalid input.
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — event not found.
- `409` — name already used in this event, event archived.

## 8. Acceptance Criteria
- [x] Given an event, when HR creates a team, then it is listed under that event only and no `kind` is accepted or returned.
- [x] Given a team with the same name exists in the event, when HR creates another, then the API answers 409.
- [x] Given the same name in another event, when HR creates it, then it succeeds.
- [x] Given an archived team, when HR tries to edit it, then the API answers 409.
- [x] Unauthorized users cannot create or edit teams (403).
- [x] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Assigning people to teams (issue 07), jury panels, staff teams (replaced by event staff records, issue #51), team-based review or grouping views, hard deletion.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 04; used by 07.
- References: [module-map](../../guides/backend/module-map.md), scope S6 and the type rules.
- Frontend counterpart: [frontend](../frontend/05-teams.md).

## 11. Definition of Done
- [x] Backend implemented and tested, including the integration spec for the unique constraint.
- [x] Shared types in `packages/contracts` match the API and the parity spec passes.
- [x] Relevant automated tests pass; `pnpm check` is green.
- [x] Documentation updated where necessary.
