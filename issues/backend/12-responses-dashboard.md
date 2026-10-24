# [FEATURE] Responses dashboard (backend)

## 1. Context
Once submissions are in, HR needs to read what people answered, search and filter, and see team groupings. Form answers are sensitive event data: only roles holding
`events.responses.read` may see them, and volunteers who check people in must not.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/12-responses-dashboard.md).

## 2. User Story
As an HR member,
I want to browse and search the responses to a form and open one in detail,
So that I can understand each person's application before deciding.

## 3. Functional Requirements
- [ ] The API must let HR list the submissions of a form with search (name, email, Discord ID, any answer), filters (current only, linked or unlinked, stage, team, date range) and paging.
- [ ] The API must let HR open one submission and see every answer with its field label, the person and the event person it belongs to, and the time it arrived.
- [ ] Responses can be grouped or filtered by team for events that use teams.
- [ ] The system must show answers only to roles with `events.responses.read` and refuse everyone else, including in list endpoints.
- [ ] The system must show older submissions of the same person as history, with the current one marked.

## 4. User Flow
1. HR opens a form's Responses tab.
2. HR types in the search box or applies filters.
3. The frontend requests the page; the backend filters and returns it.
4. HR clicks a row; a detail drawer shows every answer and the person's history.
5. HR moves on to review (issue 14) from the same drawer when permitted.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/12-responses-dashboard.md).

## 6. Backend Requirements
- Module `submission` (exists): endpoints `GET submission/list` and `GET submission/get/:id`, both guarded by `events.responses.read`.
- Search and filters in the repository (indexed columns for email, Discord ID, form, current flag); answer search over the `answers` table with a bounded query.
- Joins with event persons, stages and teams go through the other modules' domains, never their tables.
- Offset pagination; response DTO carries answers only on `get`, and on `list` only the columns the table shows.
- Integration specs for the search and the filters.

## 7. API Contract
Implemented by this issue.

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
- [ ] Given a check-in volunteer, when they call the list or get endpoint, then the API answers 403.
- [ ] Given a person with two submissions, then both are listed, the newest is marked current, and the filter "current only" hides the older one.
- [ ] Given a search term in an answer, then matching submissions are returned and the page counts are correct.
- [ ] Given an event with teams, when HR filters by a team, then only that team's responses are shown.
- [ ] The contract parity spec passes.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Exporting responses, charts, editing or deleting answers, reviewing from this screen beyond linking to issue 14.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 07, 09, 11; links into 14.
- References: scope S9, permission rules in the security guide.
- Frontend counterpart: [frontend](../frontend/12-responses-dashboard.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including the permission refusal.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
