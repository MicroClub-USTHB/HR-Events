# [FEATURE] Teams (frontend)

## 1. Context
Teams are for **participants only** (design change of 4 Nov 2026, issue #51): they group the participants of an event's competition (solo is allowed). A team belongs to one event, an event person is in at most one team
of its event and may be in none, and people of any other type, `staff` included, are never in a team. An event can have no teams. The club members working on an event are tracked by the separate
event staff records (issue #51: Discord ID and a department label).

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/05-teams.md).

## 2. User Story
As an HR member,
I want to define the participant teams of an event,
So that I can assign participants to them.

## 3. Functional Requirements
- [ ] The UI must let HR create, edit and archive teams of an event, with a name and a description. There is no kind picker.
- [ ] The team list shows the number of members once people exist (issue 07).
- [ ] The UI must handle an event with no teams, without error.

## 4. User Flow
1. HR opens an event and selects the Teams tab.
2. HR clicks "New team", enters a name and a description.
3. The frontend posts to the API; the backend validates uniqueness within the event.
4. The new team appears in the list.

## 5. Frontend Requirements
- Feature `teams`: list inside the event detail (no grouping by kind), create and edit dialog without a kind selector, archive confirmation.
- States: loading, empty ("No teams yet; an event without teams works as one team"), error with retry, success toast.
- Permissions: write controls only with `events.create`; others read-only.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/05-teams.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/05-teams.md); the types come from `packages/contracts`.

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
- [ ] Given an event, when HR creates a team, then it is listed under that event only.
- [ ] Given an event with no teams, then the Teams tab shows the empty state and nothing else breaks.
- [ ] Unauthorized users see no create or edit controls for teams.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Assigning people to teams (issue 07), jury panels, staff teams (replaced by event staff records, issue #51), team-based review or grouping views, hard deletion.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 04; used by 07.
- References: [module-map](../../guides/backend/module-map.md), scope S6 and the type rules.
- Needs the [backend counterpart](../backend/05-teams.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
