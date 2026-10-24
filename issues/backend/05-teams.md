# [FEATURE] Teams (backend)

## 1. Context
Work inside an event is organised in teams of two kinds: **staff teams**, which group the club members working on the event and carry their responsibilities, and **participant teams**, which group
participants (solo is allowed). A team belongs to one event, an event person is in at most one team of its event and may be in none, and people of any other type (jury, mentor, guest, sponsor, partner)
are never in a team. An event can have no teams, and a stand-only event may have staff teams and no participant teams at all.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/05-teams.md).

## 2. User Story
As an HR member,
I want to define the staff teams and participant teams of an event,
So that I can assign people to them and know who does what.

## 3. Functional Requirements
- [ ] The API must let HR create, edit and archive teams of an event, with a name, a description of responsibilities and a kind: `staff` or `participant`.
- [ ] Team names are unique per event.
- [ ] The system must not offer hard deletion; an archived team keeps its history and cannot receive new members.
- [ ] The system must not allow a team's kind to change once it has members.
- [ ] The system must handle an event with no teams, or with only staff teams, without error.

## 4. User Flow
1. HR opens an event and selects the Teams tab.
2. HR clicks "New team", picks the kind, enters a name and responsibilities.
3. The frontend posts to the API; the backend validates uniqueness within the event.
4. The new team appears in the list under its kind.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/05-teams.md).

## 6. Backend Requirements
- Module `team` (skeleton generated: replace its placeholder table and routes): table `teams` (event_id as a plain uuid, name, description, kind, archived_at); unique (event_id, name).
- Depends on the `event` domain only (to confirm the event exists and is not archived). Whether a person may join a team is enforced by `person` using the team's kind.
- Endpoints: list (filter by kind), get, create, update, archive; permissions `any` to read, `events.create` to write.
- Typed exceptions: team not found, name already used in this event, team archived, kind locked.

## 7. API Contract
Implemented by this issue.

**Endpoint:** `POST /v1/staff/team/create`

**Request:**
```json
{ "eventId": "c0d7…", "name": "Logistics", "description": "Rooms, food, badges", "kind": "staff" }
```

**Success response:** `201 Created`
```json
{ "data": { "id": "3f2a…", "eventId": "c0d7…", "name": "Logistics", "description": "Rooms, food, badges", "kind": "staff", "archivedAt": null } }
```

**Expected errors:**
- `400` — invalid input or unknown kind.
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — event not found.
- `409` — name already used in this event, event archived, or kind locked by existing members.

## 8. Acceptance Criteria
- [ ] Given an event, when HR creates a staff team, then it is listed under that event only and under the staff kind.
- [ ] Given a team with the same name exists in the event, when HR creates another, then the API answers 409.
- [ ] Given the same name in another event, when HR creates it, then it succeeds.
- [ ] Given an archived team, when HR tries to edit it, then the API answers 409.
- [ ] Unauthorized users cannot create or edit teams (403).
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Assigning people to teams (issue 07), jury panels or any third kind of team, team-based review or grouping views, hard deletion.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 04; used by 07.
- References: [module-map](../../guides/backend/module-map.md), scope S6 and the type rules.
- Frontend counterpart: [frontend](../frontend/05-teams.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including the integration spec for the unique constraint.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
