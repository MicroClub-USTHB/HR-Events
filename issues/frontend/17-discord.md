# [FEATURE] Discord link, layout templates and provisioning (frontend)

## 1. Context
An event may have a Discord space or none. A human creates the server and invites the bot (Discord no longer lets bots create servers), after which the platform can attach the server to an event, create a category,
channels and roles from a stored layout template, and create a Discord scheduled event, always through MCID because the platform never holds a bot token. Only linking works today; the rest needs new MCID endpoints.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/17-discord.md).

## 2. User Story
As an HR member,
I want to attach a Discord server to an event and set up its channels and roles from a template,
So that the community space is ready without doing it by hand.

## 3. Functional Requirements
- [ ] The UI must let HR link an existing server to an event (guild id, optional invite link) and unlink it.
- [ ] The UI must let HR and executives create, edit and delete layout templates (a list of categories, channels and roles).
- [ ] The UI must let HR provision an event from a layout template and show the result of each step.
- [ ] The UI must let HR create a Discord scheduled event for the event and show it once created.
- [ ] An event with no Discord must work everywhere else; no row means no Discord.
- [ ] The UI must show partial results and allow a safe retry when provisioning fails midway.

## 4. User Flow
1. HR opens the event's Discord tab and enters the guild id of the server the bot already joined.
2. HR picks a layout template and clicks "Provision".
3. The frontend calls the API; the backend asks MCID to create each item and stores the results.
4. HR optionally creates the scheduled event and copies the invite link.

## 5. Frontend Requirements
- Feature `discord`: event Discord tab (not linked, linked, provisioned states), link dialog, provision action with a step-by-step result list, scheduled event dialog; Settings page for layout templates with a structured editor (no raw JSON as the only option).
- States: loading, not linked, linked, provisioning in progress, partial failure with retry, success, MCID endpoint not available yet (clear message).
- Permissions: write with `events.create`; read for any event permission.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/17-discord.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/17-discord.md); the types come from `packages/contracts`.

**Endpoint:** `POST /v1/staff/discord/provision/:eventId`

**Request:**
```json
{ "layoutTemplateId": "2c71…" }
```

**Success response:** `200 OK`
```json
{ "data": { "eventId": "c0d7…", "guildId": "900000000000000001", "categoryId": "910000000000000002", "inviteUrl": "https://discord.gg/abc123", "provisionedAt": "2026-11-25T10:00:00Z" } }
```

**Other endpoints:** `PUT discord/link/:eventId`, `DELETE discord/unlink/:eventId`, `POST discord/scheduled-event/:eventId`, `GET discord/get/:eventId`, and the layout template CRUD.

**Expected errors:**
- `400` — invalid input or an invalid layout definition.
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — event, link or template not found.
- `409` — event not linked, or already provisioned.
- `503` — MCID unreachable or the endpoint is not available yet.

## 8. Acceptance Criteria
- [ ] Given an event with no link, when its page loads, then it shows "no Discord" and every other feature works.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Creating the Discord server, granting roles to individual people, posting messages, syncing members, reacting to Discord events.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 04; **MCID change M3** (category, channel, role, invite and scheduled-event endpoints). Linking works without it.
- References: scope S4, decision 1 in the specification (bots cannot create servers).
- Needs the [backend counterpart](../backend/17-discord.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
