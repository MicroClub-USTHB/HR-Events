# API endpoints

Two lists: the endpoints **this platform exposes** (every one to build in phase 1), and the **MCID endpoints it calls**, including the ones MCID does
not have yet. Rules for adding an endpoint: [http-routing.md](http-routing.md). Module boundaries: [module-map.md](module-map.md). Tables:
[data-model.md](data-model.md).

## 1. Platform endpoints

URL = `/v1/<scope>/<controller>/<action>`. Scopes: `staff` (MCID session cookie plus a permission) and `public` (no session, `@AppPublic()`).
Updates use `PUT`; "delete" on teams, person types, forms and events means **archive** (see [module-map.md](module-map.md)).
Lists use offset pagination (`page`, `pageSize`) and filters as query parameters. Responses follow the existing `IResponseReturn` shape.

Permission shorthand (names from MCID): **create** = `events.create`, **read** = `events.responses.read`, **email** = `events.email.send`,
**review** = `events.review`, **checkin** = `events.checkin`. **any** = at least one of the five. Executives hold everything HR holds, so anything
"HR and executives may edit" needs **create**. `events.templates.manage` is unused in phase 1.

### auth (S1)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/public/auth/login` | public | redirect to MCID's SSO with a signed one-time `state` cookie |
| `GET /v1/public/auth/callback` | public | verify state, exchange the code, check dashboard access, then set the session cookie and redirect to the web app, or redirect to its `/no-access` page with no cookie |
| `GET /v1/staff/auth/me` | any | Discord ID, display name, permission list (the web uses it for route access only) |
| `POST /v1/staff/auth/logout` | any | clear the session cookie |

### event (S2)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/staff/event/list` | any | list events (filters: archived, search) |
| `GET /v1/staff/event/get/:id` | any | one event |
| `POST /v1/staff/event/create` | create | create (name, dates, location, description); the web then calls `POST /v1/staff/workflow/seed-defaults` |
| `PUT /v1/staff/event/update/:id` | create | edit |
| `POST /v1/staff/event/archive/:id` | create | archive |

### team (S6)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/staff/team/list` | any | teams of an event (`eventId`) |
| `GET /v1/staff/team/get/:id` | any | one team |
| `POST /v1/staff/team/create` | create | create (name, description); participant teams only |
| `PUT /v1/staff/team/update/:id` | create | edit |
| `POST /v1/staff/team/archive/:id` | create | archive |
| `GET /v1/staff/team/comment/list/:id` | create or review | the internal comments of a team, oldest first |
| `POST /v1/staff/team/comment/create/:id` | create or review | leave a comment (the author's club name is stored with it; their Discord ID when MCID cannot say) |
| `DELETE /v1/staff/team/comment/delete/:id` | create | delete a comment |

### staff (S5, S6)

Event staff records: a club member on one event's staff with a free-text department label. The module is `staff` under the `/v1/staff` prefix, so the paths read `/v1/staff/staff/...`.

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/staff/staff/list` | any | staff records of an event (`eventId`; filter by `department`, search by Discord ID) |
| `GET /v1/staff/staff/get/:id` | any | one staff record |
| `POST /v1/staff/staff/create` | create | add a club member (`eventId`, `discordId`, `department`); 422 if not a club member, 409 if already on this event's staff, 503 if MCID is down |
| `PUT /v1/staff/staff/update/:id` | create | change the department (409 once archived) |
| `POST /v1/staff/staff/archive/:id` | create | archive (never deleted; the member cannot be re-added to this event afterwards: 409) |

### person (S5, S12)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/staff/person-type/list` | any | the person-type list |
| `GET /v1/staff/person-type/get/:id` | any | one type |
| `POST /v1/staff/person-type/create` | create | add a type name |
| `PUT /v1/staff/person-type/update/:id` | create | rename (409 for the built-in `staff` and `participant`) |
| `POST /v1/staff/person-type/archive/:id` | create | archive (409 for the built-in types; hidden from new workflows, existing ones keep working) |
| `GET /v1/staff/person/list` | create, review or read | event persons of an event (filters: workflow, stage, team, type, search); each item has `hasUnresolvedMismatch` |
| `GET /v1/staff/person/summary` | create, review or read | headcount of an event's people (`eventId`): `total`, `byType` (`typeId`, `count`), `byStage` (`workflowId`, `stageId`, `count`) and `unresolvedMismatches`; feeds the event overview (owner-approved 20 Nov 2026) |
| `GET /v1/staff/person/get/:eventPersonId` | create, review or read | one event person with its person and `hasUnresolvedMismatch` (any unresolved mismatch of that person, whichever event found it; never answers) |
| `GET /v1/staff/person/mismatch/list` | create, review or read | identity mismatches of an event: found in it, or either person is in it (`eventId`, `resolved` default false, `page`); both persons side by side with their `eventPersonId` in that event (null when not in it) |
| `PUT /v1/staff/person/mismatch/resolve/:id` | create | mark a mismatch resolved (records who and when; 404 unknown, 409 already resolved). Corrections go through `person/update` |
| `PUT /v1/staff/person/mismatch/dismiss/:id` | create | the two really are different people: resolves it with `dismissed: true`, and the pair is never recorded again (404 unknown, 409 already resolved) |
| `PUT /v1/staff/person/update/:eventPersonId` | create | edit the person's name, email, organization, phone, Discord ID |
| `PUT /v1/staff/person/assign-team/:eventPersonId` | create | set or clear the team (409 unless the event person's type is `participant`) |

### workflow (S11)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/staff/workflow/list` | any | workflows of an event (`eventId`), or the defaults when omitted |
| `GET /v1/staff/workflow/get/:id` | any | one workflow with its stages |
| `POST /v1/staff/workflow/create` | create | create for an event, optionally `fromWorkflowId` (a default); without `eventId` it creates a default |
| `POST /v1/staff/workflow/seed-defaults` | create | copy the default workflow of each built-in person type into an event (`eventId`); a type the event already covers is skipped, so it is safe to repeat |
| `PUT /v1/staff/workflow/update/:id` | create | rename, set the person type (409 once it holds event persons) |
| `DELETE /v1/staff/workflow/delete/:id` | create | delete (409 while it holds event persons) |
| `POST /v1/staff/workflow/stage/create` | create | add a stage (name, kind, position) |
| `PUT /v1/staff/workflow/stage/update/:stageId` | create | rename or change kind (invariants enforced) |
| `PUT /v1/staff/workflow/stage/reorder/:workflowId` | create | reorder stages |
| `DELETE /v1/staff/workflow/stage/delete/:stageId` | create | delete (409 while it holds event persons or breaks an invariant) |
| `GET /v1/staff/workflow/history/:eventPersonId` | create, review or read | stage transitions of an event person |

### form (S7)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/staff/form/list` | any | forms of an event (`eventId`) |
| `GET /v1/staff/form/get/:id` | any | one form with its fields |
| `POST /v1/staff/form/create` | create | create (purpose, workflow, name, slug) |
| `PUT /v1/staff/form/update/:id` | create | edit |
| `POST /v1/staff/form/archive/:id` | create | archive |
| `POST /v1/staff/form/field/create` | create | add a field |
| `PUT /v1/staff/form/field/update/:fieldId` | create | edit a field |
| `PUT /v1/staff/form/field/reorder/:formId` | create | reorder fields |
| `DELETE /v1/staff/form/field/delete/:fieldId` | create | delete a field |
| `POST /v1/staff/form/open/:id` | create | open registration (validates the schema, then creates the form's MCID webhook itself when it has none; MCID unreachable keeps it a draft) |
| `POST /v1/staff/form/close/:id` | create | close |
| `POST /v1/staff/form/link-webhook/:id` | create | **fallback:** store an MCID webhook id and secret an admin created (opening a form creates the webhook by itself) |
| `POST /v1/staff/form/sync-webhook/:id` | create | create or update the MCID webhook from the fields (needs MCID contract M2) |
| `GET /v1/public/form/get/:slug` | public | the public form definition while open (404 unknown, 410 closed); a `team` field's `options` are the event's non-archived team names |

### submission (S8, S9)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `POST /v1/public/submission/submit/:slug` | public, rate limited | validate, write the outbox, answer `202` |
| `POST /v1/staff/submission/pull/:formId` | create | pull now |
| `GET /v1/staff/submission/status/:formId` | create | registrations waiting for MCID, last pull, last error |
| `GET /v1/staff/submission/list` | read | submissions of a form (filters: search, current only, date range) |
| `GET /v1/staff/submission/get/:id` | read | one submission with its answers |
| `POST /v1/staff/submission/import-csv/:formId` | create | **interim:** import an MCID CSV export (only if MCID contract M1 is late) |

### checkin (S13)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `POST /v1/staff/checkin/scan` | checkin | token and event in, person details and a first-scan time out; flags a repeat scan; rejects unknown, wrong-event or not-accepted |
| `GET /v1/staff/checkin/list` | checkin or create | attendance of an event |
| `POST /v1/staff/checkin/reissue/:eventPersonId` | create | revoke the old token and issue a new one |

### review (S10)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `POST /v1/staff/review/decide` | review | one decision (event person, outcome, reason, optional target stage) |
| `POST /v1/staff/review/decide-bulk` | review | many decisions, per-item results |
| `POST /v1/staff/review/reopen` | review | sends people back to review (review stage, else intake); history kept, QR token revoked, per-item results |
| `POST /v1/staff/review/add-directly` | create | add a person to a workflow and record the `accepted` decision (`source = direct_add`) |
| `GET /v1/staff/review/list` | review or read | decisions of an event or an event person |

### email (S14)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/staff/email-template/list` | create or email | defaults, and the event's overrides (`eventId`) |
| `GET /v1/staff/email-template/get/:id` | create or email | one template |
| `POST /v1/staff/email-template/create` | create | create a default (no event) or an override |
| `PUT /v1/staff/email-template/update/:id` | create | edit subject and body |
| `DELETE /v1/staff/email-template/delete/:id` | create | remove a template; sends fall back to the next one in the lookup order |
| `POST /v1/staff/email-template/preview` | create or email | render unsaved `kind`, `subject`, `body` for a sample event person (`eventId` fills the event variables, `sample` overrides name, personType, teamName); the rendered body is HTML (template text and values escaped, line breaks as `<br>`), the subject plain text; unknown variables answer 400 with `unknown` and `allowed` in the error `metadata` |
| `POST /v1/staff/email/preview` | email | recipient count and a sample, by event, workflow and kind |
| `POST /v1/staff/email/send` | email | queue the emails after the preview |
| `GET /v1/staff/email/list` | email | sends with per-recipient status |
| `POST /v1/staff/email/resend/:id` | email | requeue one failed send |
| `POST /v1/staff/email/resend-failed` | email | requeue every failed send of an event and kind |

### discord (S4)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /v1/staff/discord/get/:eventId` | any | the event's Discord state, or none |
| `PUT /v1/staff/discord/link/:eventId` | create | attach an existing server (guild id, optional invite) |
| `DELETE /v1/staff/discord/unlink/:eventId` | create | detach (the platform changes nothing in Discord) |
| `POST /v1/staff/discord/provision/:eventId` | create | create category, channels and roles from a layout template, through MCID |
| `POST /v1/staff/discord/scheduled-event/:eventId` | create | create the Discord scheduled event through MCID |
| `GET /v1/staff/discord-layout/list` | any | layout templates |
| `GET /v1/staff/discord-layout/get/:id` | any | one layout template |
| `POST /v1/staff/discord-layout/create` | create | add |
| `PUT /v1/staff/discord-layout/update/:id` | create | edit |
| `DELETE /v1/staff/discord-layout/delete/:id` | create | delete |

### Planned: HR feedback round (S15-S19, owner 7 Dec 2026)

Not built yet. Full contracts are in issues 21-25 ([../../issues/README.md](../../issues/README.md)); each issue moves its rows into a section above when it lands.
Access is written as area and level (S15) instead of permission names.

| Scope | Endpoints |
| --- | --- |
| S15 access | `GET /v1/staff/access/me`, `access/role/list|create|update|archive`, `access/discord-role/list|map`, `access/member/list`, `access/override/set`; `staff/update` takes `roleId` |
| S16 audit | `GET /v1/staff/audit/list`, `GET /v1/staff/audit/target/:targetType/:targetId` |
| S17 export | `GET /v1/staff/submission/export`, `GET /v1/staff/person/export`, `GET /v1/staff/staff/export` (CSV) |
| S18 sections | `form/section/create|update|delete`; `form/get` and `public/form/get` return sections; `form/field/update` takes `sectionId` and routing |
| S19 agenda and logs | `agenda/list|create|update|cancel|done|delay|scan|mark`, `event-log/list`, `event-log/note/create|update|delete`, `notification/list` |

## 2. MCID endpoints we use

Checked against the MCID repository (`dev` at `2baf7cb`, its generated OpenAPI reference) on 18 Nov 2026. Every endpoint we need exists: the gaps M1-M4
were built in MCID as EP-01 to EP-13 (MicroClub-USTHB/MCDI#238 to #250). All paths are under `/api`. Server-to-server calls send the project
key in the `X-API-Key` header, and the project needs access to the call's server with the scope in the table; MCID answers `403` when the
scope is missing and `404` for a webhook or server the project cannot reach. Setting up a real MCID per environment:
[config-env.md](config-env.md#connecting-to-a-real-mcid). Every MCID API change also needs its docs page and a regenerated OpenAPI
reference, because MCID's CI fails when they drift.

### Contracts we call

| Contract | Method and path | Scope | Our use |
| --- | --- | --- | --- |
| Sign-in | `GET /api/auth/sso/authorize` (`client_id` = the project's UUID, `redirect_uri`, `server_id`, `state`) | browser redirect | the login redirect |
| Sign-in | `POST /api/auth/token` `{ clientId, code, redirectUri }` | project key | exchange the one-time code; returns `token`, `refreshToken`, `expiresAt`, `member`, `roles` |
| Authorisation | `GET /api/permissions/:serverId/:discordId` | `check_permissions` | the permission list behind every guard, the login check and `/auth/me`. MCID returns the names uppercased (`EVENTS.CREATE`) and leaves `ADMINISTRATOR` unexpanded; the client lowercases them and expands `administrator` ([module-map.md](module-map.md)) |
| Member lookup | `GET /api/servers/:serverId/members/:discordId` | `read_members` | member check (`isClubMember`) for event staff records and `staff` event persons, and the display name |
| Submission intake | `POST /api/inbound-webhooks/:id/submit` flat object of the webhook's fields, header `X-MCID-Signature: t=<unix>,v1=<hmac-sha256 of "t.<raw body>">` | project key | send a registration. `201` accepted; `401` bad signature, `403` origin not allowed, `404` unknown for this project, `409` signature replayed (so **sign every attempt afresh**), `410` webhook inactive, `422` payload failed the schema, `429` rate limited |
| Submission pull | `GET /api/project/inbound-webhooks/:id/submissions?serverId=&cursor=&limit=&dateFrom=&dateTo=` returns `{ items, nextCursor }` | `read_inbound_submissions` | the scheduled pull: oldest first, keyset cursor on (`receivedAt`, id) so rows arriving between pages are neither skipped nor repeated; `limit` up to 200 |
| Webhook creation | `POST /api/project/inbound-webhooks?serverId=` `{ name, slug, schema, allowedRoleIds? }` returns `{ id, slug, secret }` | `manage_inbound_webhooks` | one webhook per form; the secret is returned **once** and stored encrypted |
| Webhook update | `PATCH /api/project/inbound-webhooks/:id?serverId=` `{ name?, schema? }` | `manage_inbound_webhooks` | syncing a form again: the webhook keeps its id, slug and secret; a `404` makes us create a new one |
| Discord | `POST /api/servers/:serverId/categories` `{ name }`, `POST /api/servers/:serverId/channels` `{ name, type: text or voice, parentId? }` | `manage_channels` | provisioning (S4); MCID refuses these two without an `Idempotency-Key` |
| Discord | `POST /api/servers/:serverId/roles` `{ name, color?, mentionable? }` | `manage_roles` | provisioning (S4) |
| Discord | `POST /api/servers/:serverId/channels/:channelId/invites` `{ maxAgeSeconds?, maxUses? }` returns `{ code, url, expiresAt }` | `manage_channels` | the event invite link |
| Discord | `POST /api/servers/:serverId/scheduled-events` `{ name, startsAt, endsAt?, description?, location? or channelId? }` | `manage_events` | the Discord scheduled event |

`serverId` in the query of the project webhook calls is the main server (`MCID_SERVER_ID`). Every Discord create sends an `Idempotency-Key`
derived from the event, the template item and the kind; a retry with the same key returns the first result, so a retry never creates a second
channel, role or event. `manage_channels`, `manage_roles` and `manage_events` are opt-in scopes, granted on each event's Discord server.

### Available in MCID, unused in phase 1

- `POST /api/permissions/check` and `POST /api/permissions/check-batch` (`ALL` or `ANY`; `matched` and `missing` come back uppercased).
- `POST /api/auth/validate` and `POST /api/auth/logout`: our cookie is the session; available if we later need live revocation.
- `GET /api/servers/:serverId/members` (`search`, `roleId`, `isClubMember`, `page`, `limit`): reviewer search belongs to phase 2.
- `GET /api/project/inbound-webhooks`, `GET /api/project/inbound-webhooks/:id/submissions/:submissionId` and
  `POST /api/project/inbound-webhooks/:id/rotate-secret`.
- `PUT` and `DELETE /api/servers/:serverId/members/:discordId/roles/:roleId`, `PATCH` and `DELETE /api/servers/:serverId/scheduled-events/:eventId`.
- `GET /api/servers/:serverId/channels` and channel messages.
- M5, the ledger batch write and read endpoints (**phase 2**), is not built in MCID.

## 3. How our fields map to an MCID webhook schema

Each form is mirrored as one webhook with a **flat** `fields` schema (MCID also supports `steps`; we do not need them). The payload is the flat
object of answers plus `client_ref`. MCID field types that exist: `string`, `text`, `number`, `boolean`, `email`, `url`, `phone`, `date`,
`datetime`, `enum`, `multi_enum`, `object`, `array`, `file`, `files`, `json`.

| Our field type | MCID field type |
| --- | --- |
| `short_text` | `string` (with `maxLength`, and `minLength` when set) |
| `long_text` | `text` (with `maxLength` when set; MCID's `text` has no minimum, the platform validator enforces it) |
| `single_choice`, `dropdown` | `enum` (options) |
| `multiple_choice` | `multi_enum` (options) |
| `email` | `email` |
| `phone` | `phone` |
| `url` | `url` (`allowedSchemes`: `http`, `https`) |
| `number` | `number` (`min`, `max`, `integer` from the field's settings) |
| `date` | `date` (`min`, `max` from the field's settings) |
| `yes_no` | `boolean` (a required one must be true: a box to tick) |
| `team` | `string` (with `maxLength` 120): the team name; the team list changes after the schema is locked, so it is not an `enum` |
| `file` | `file`; **disabled** until MCID can receive files on inbound webhooks |
| `client_ref` (added by the platform) | `string`, required |
