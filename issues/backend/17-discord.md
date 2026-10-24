# [FEATURE] Discord link, layout templates and provisioning (backend)

## 1. Context
An event may have a Discord space or none. A human creates the server and invites the bot (Discord no longer lets bots create servers), after which the platform can attach the server to an event, create a category,
channels and roles from a stored layout template, and create a Discord scheduled event, always through MCID because the platform never holds a bot token. Only linking works today; the rest needs new MCID endpoints.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/17-discord.md).

## 2. User Story
As an HR member,
I want to attach a Discord server to an event and set up its channels and roles from a template,
So that the community space is ready without doing it by hand.

## 3. Functional Requirements
- [ ] The API must let HR link an existing server to an event (guild id, optional invite link) and unlink it; unlinking changes nothing in Discord.
- [ ] The API must let HR and executives create, edit and delete layout templates (a list of categories, channels and roles).
- [ ] The API must let HR provision an event from a layout template: the system asks MCID to create the category, channels and roles and stores their ids and the invite link.
- [ ] The API must let HR create a Discord scheduled event for the event and the system stores its id.
- [ ] An event with no Discord must work everywhere else; no row means no Discord.
- [ ] Every MCID write carries an idempotency key so a retry never creates a second channel, role or event.
- [ ] The system must show partial results and allow a safe retry when provisioning fails midway.
- [ ] The system must never hold a Discord bot token.

## 4. User Flow
1. HR opens the event's Discord tab and enters the guild id of the server the bot already joined.
2. HR picks a layout template and clicks "Provision".
3. The frontend calls the API; the backend asks MCID to create each item and stores the results.
4. HR optionally creates the scheduled event and copies the invite link.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/17-discord.md).

## 6. Backend Requirements
- Module `discord` (skeleton generated: replace its placeholder table and routes): tables `event_discord` (event_id unique, guild_id, invite_url, category_id, scheduled_event_id, provisioned_at) and `discord_layout_templates` (name unique, definition jsonb, updated_by); depends on `event`.
- Uses `McidDiscordService` for category, channel, role, invite and scheduled-event creation with idempotency keys derived from event, template item and kind.
- Endpoints: `discord/get/:eventId`, `PUT discord/link/:eventId`, `DELETE discord/unlink/:eventId`, `POST discord/provision/:eventId`, `POST discord/scheduled-event/:eventId`, and `discord-layout` list, get, create, update, delete.
- Typed exceptions: not linked, already provisioned, template not found, MCID endpoint unavailable.
- Specs run against the fake MCID until M3 exists.

## 7. API Contract
Implemented by this issue.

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
- [ ] Given an event with no link, when its Discord state is read, then it returns none and every other endpoint works.
- [ ] Given a linked event, when HR provisions, then the category, channels and roles are created once and their ids stored.
- [ ] Given provisioning fails after two channels, when HR retries, then no channel is created twice.
- [ ] Given HR unlinks, then the row is removed and no Discord call is made.
- [ ] Given a layout template with an invalid structure, then the API answers 400.
- [ ] Unauthorized users cannot link or provision; no bot token exists anywhere in the code or configuration.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Creating the Discord server, granting roles to individual people, posting messages, syncing members, reacting to Discord events.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 04; **MCID change M3** (category, channel, role, invite and scheduled-event endpoints). Linking works without it.
- References: scope S4, decision 1 in the specification (bots cannot create servers).
- Frontend counterpart: [frontend](../frontend/17-discord.md).

## 11. Definition of Done
- [ ] Backend implemented and tested against the fake MCID, then against MCID once M3 lands.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
