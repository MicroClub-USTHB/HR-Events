# [FEATURE] Persons and event persons (backend)

## 1. Context
A person (name, email, optional Discord ID, optional organization) is a global identity reused across events; an event person puts that person in one event through
one workflow, with an optional team and a current stage. The same email or Discord ID must resolve to the same person. This issue builds the identity and
event person model and everything HR does with people once they exist; people arrive through submissions (issue 11) and direct adds (issue 14).

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/07-persons-and-event-persons.md).

## 2. User Story
As an HR member,
I want to see everyone involved in an event, edit their details and put them in teams,
So that I know who is who and who works with whom.

## 3. Functional Requirements
- [ ] The system must match a returning person by Discord ID first, then by normalised (lower-case, trimmed) email, and never merge two persons silently.
- [ ] If the Discord ID matches person A and the email matches person B, the Discord ID wins and the mismatch is logged for HR.
- [ ] An event person is unique per event and person; it stores the person's type in that event, and its workflow must be a workflow of that type.
- [ ] The API must let HR list the event persons of an event with filters (workflow, stage, team, person type, search by name or email) and open one.
- [ ] The API must let HR edit a person's name, email, organization, phone and Discord ID, and can assign or clear an event person's team.
- [ ] The system must refuse a team that is archived, from another event, or whose kind does not match the event person's type (a `staff` team takes only staff, a `participant` team only participants); every other type can never be in a team.
- [ ] When the event person is `staff`, the system must check club membership through MCID before creating it and refuse a non-member.
- [ ] An event person may have no team; sponsors and partners are persons with an organization.
- [ ] This module never reads or returns form answers.

## 4. User Flow
1. HR opens an event and selects the People tab.
2. HR filters by workflow or team and opens a person.
3. HR edits the details or picks a team from a select.
4. The frontend sends the update; the backend validates the team and saves.
5. The list and the detail show the new values.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/07-persons-and-event-persons.md).

## 6. Backend Requirements
- Module `person` (exists from issue 06): tables `persons` (email unique and lower-cased, discord_id unique when present) and `event_persons` (event_id, person_id fk, type_id fk to `person_types`, workflow_id,
  stage_id, team_id, source_submission_id, added_by; unique event + person).
- Domain API for other modules, validated by the caller for workflow and stage ids (this module cannot depend on `workflow`): `matchOrCreatePerson`, `createEventPerson`,
  `findBySubmitter`, `moveStage` (only called by `workflow`).
- Member check through `McidMemberService` for `staff` event persons; an MCID outage fails closed with 503.
- Endpoints: `person/list`, `person/get/:eventPersonId`, `PUT person/update/:eventPersonId`, `PUT person/assign-team/:eventPersonId`.
- Offset pagination; typed exceptions for not found, conflict, team kind mismatch, member required.
- Integration specs for the unique constraints and the matching rule.

## 7. API Contract
Implemented by this issue.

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
- [ ] Given a person with Discord ID X exists, when an event person is created with X and a different email, then it reuses the person.
- [ ] Given Discord ID matches person A and email matches person B, when matching, then person A is used and the mismatch is logged.
- [ ] Given a `staff` event person and MCID says the Discord ID is not a member, when it is created, then it is refused.
- [ ] Given a `staff` team, when HR assigns a participant to it, then the API answers 409; given a jury event person, when HR assigns any team, then the API answers 409.
- [ ] Given HR clears the team, then the event person has no team and the list still shows it.
- [ ] Unauthorized users cannot edit people (403); answers are never part of any response of this module.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Creating event persons from the UI (issue 14, "add directly") or from submissions (issue 11), merging two persons, deleting persons, department display, the
Discord ID confirmation by a reviewer (phase 2).
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 05, 06; used by 08, 11, 13, 14, 16.
- References: [module-map](../../guides/backend/module-map.md), scope S5, decision #9 (retention) covers the global person.
- Frontend counterpart: [frontend](../frontend/07-persons-and-event-persons.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including integration specs.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
