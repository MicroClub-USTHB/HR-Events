# [FEATURE] Responses dashboard (frontend)

## 1. Context
Once submissions are in, HR needs to read what people answered, search and filter, and see team groupings. Form answers are sensitive event data: only roles holding
`events.responses.read` may see them, and volunteers who check people in must not.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/12-responses-dashboard.md).

## 2. User Story
As an HR member,
I want to browse and search the responses to a form and open one in detail,
So that I can understand each person's application before deciding.

## 3. Functional Requirements
- [ ] The UI must let HR list the submissions of a form in a table with search (name, email, Discord ID, any answer), filters (current only, linked or unlinked, stage, team, date range) and paging.
- [ ] The UI must let HR open one submission and see every answer with its field label, the person and the event person it belongs to, and the time it arrived.
- [ ] Responses can be grouped or filtered by team for events that use teams.
- [ ] The UI must show older submissions of the same person as history, with the current one marked.
- [ ] The UI must handle forms with no submissions and very long answers without breaking the layout.

## 4. User Flow
1. HR opens a form's Responses tab.
2. HR types in the search box or applies filters.
3. The frontend requests the page; the backend filters and returns it.
4. HR clicks a row; a detail drawer shows every answer and the person's history.
5. HR moves on to review (issue 14) from the same drawer when permitted.

## 5. Frontend Requirements
- Feature `submissions` (responses part): `DataTable` with dynamic columns from the form's fields (first few) plus person, stage, team, received time; filter bar; detail drawer with answers and history; team grouping toggle.
- States: loading skeleton, empty ("No responses yet"), no-results for filters, error with retry.
- Permissions: the whole tab and every answer value only with `events.responses.read`; without it the tab is hidden and a direct URL shows a no-access state.
- Long text answers truncated in the table, full in the drawer.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/12-responses-dashboard.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/12-responses-dashboard.md); the types come from `packages/contracts`.

**Endpoint:** `GET /v1/staff/submission/list?formId=f31c…&search=sara&current=true&teamId=3f2a…&page=1&pageSize=20`

**Success response:** `200 OK`
```json
{
  "data": [
    { "id": "5d2e…", "receivedAt": "2026-11-20T09:58:00Z", "isCurrent": true,
      "person": { "id": "55e0…", "name": "Sara B.", "email": "sara@example.com" },
      "event person": { "id": "b7c1…", "stageName": "Screening", "teamName": "Les Codeurs" },
      "preview": { "name": "Sara B.", "team_name": "Les Codeurs" } }
  ],
  "total": 1, "page": 1, "pageSize": 20
}
```

**Other endpoint:** `GET /v1/staff/submission/get/:id` returns all answers.

**Expected errors:**
- `400` — invalid filters.
- `401` — not authenticated.
- `403` — lacks `events.responses.read`.
- `404` — form or submission not found.

## 8. Acceptance Criteria
- [ ] Given a role with `events.responses.read`, when it opens a submission, then every answer is shown.
- [ ] Given a check-in volunteer, then the Responses tab is hidden and a direct URL shows a no-access state.
- [ ] Given an event with teams, when HR filters by a team, then only that team's responses are shown.
- [ ] The UI shows the backend's values.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Exporting responses, charts, editing or deleting answers, reviewing from this screen beyond linking to issue 14.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 07, 09, 11; links into 14.
- References: scope S9, permission rules in the security guide.
- Needs the [backend counterpart](../backend/12-responses-dashboard.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
