# Backend module map

Owner-approved design (24 Oct 2026) for how the phase-1 backend is split into modules. It follows [architecture.md](architecture.md)
(repository pattern, ack-style folders) and the scope in [../general/scope-and-spec.md](../general/scope-and-spec.md). Companion documents:
[data-model.md](data-model.md) (tables and class diagram), [api-endpoints.md](api-endpoints.md) (platform endpoints and every MCID endpoint we use).
The work is cut into issues in [../../issues/README.md](../../issues/README.md).

## Modules

Kit additions live in `src/common` (tier 1, injectable by anyone): `mcid` (client for every MCID contract), `email` (sender interface, the one
real swappable seam), `worker` (interval job harness, no tables). Features live in `src/modules`, each with the three Nest modules
(repository, domain, http) and its own tables.

| Module       | Scope IDs | Tables                                                                   | Depends on (domain modules)                    |
| ------------ | --------- | ------------------------------------------------------------------------ | ---------------------------------------------- |
| `auth`       | S1        | none                                                                     | kit only                                       |
| `event`      | S2        | `events`                                                                 | none                                           |
| `team`       | S6        | `teams`, `team_comments`                                                 | event                                          |
| `staff`      | S5, S6    | `event_staff`                                                            | event (+ kit `mcid` for the membership check)  |
| `person`     | S5, S12   | `person_types`, `persons`, `event_persons`, `person_identity_mismatches` | event, team                                    |
| `workflow`   | S11       | `workflows`, `workflow_stages`, `stage_transitions`                      | event, person                                  |
| `form`       | S7        | `forms`, `form_fields`                                                   | event, workflow, team                          |
| `submission` | S8, S9    | `submissions`, `answers`, `ingest_cursors`, `registration_outbox`        | form, workflow, person, team                   |
| `checkin`    | S13       | `qr_tokens`                                                              | workflow, person, team                         |
| `review`     | S10       | `review_decisions`                                                       | event, submission, workflow, checkin, person   |
| `email`      | S14       | `email_templates`, `email_sends`                                         | event, workflow, checkin, person (+ kit email) |
| `discord`    | S4        | `event_discord`, `discord_layout_templates`                              | event                                          |

**Planned (HR feedback round, S15-S19, owner 7 Dec 2026; not built yet, issues 21-25):** `access` (S15: roles, grants, Discord role mappings, overrides, the access
resolver; depends on kit `mcid`), `audit` (S16: `audit_entries`; every domain records into it in its own transaction), `agenda` (S19: agenda, marks, prompts; depends on
event, person, team, staff, checkin) and `event-log` (S19: entries and tags; depends on event, agenda). S18 extends `form`; S17 adds export actions to `submission`,
`person` and `staff`. When `access` lands, `auth` keeps sign-in only and every staff route moves from permission names to area and level.

```mermaid
flowchart LR
  team --> event
  person --> event
  person --> team
  workflow --> event
  workflow --> person
  form --> event
  form --> workflow
  form --> team
  submission --> form
  submission --> workflow
  submission --> person
  submission --> team
  checkin --> workflow
  checkin --> person
  checkin --> team
  review --> event
  review --> submission
  review --> workflow
  review --> checkin
  review --> person
  email --> event
  email --> workflow
  email --> checkin
  email --> person
  discord --> event
```

The graph is acyclic and every arrow is a dependency on the other module's **domain module** only. Skeletons of the nine table-backed feature modules were generated in this order, which fixed their status-code blocks (`team` first, `discord` last;
see [exceptions-status-codes.md](exceptions-status-codes.md)): `team`, `person`, `workflow`, `form`, `submission`, `checkin`, `review`, `email`, `discord`.
`event` already existed. `auth` (S1) is implemented with its status-code block (52000-52099), session token signing, timing-safe validation, and MCID SSO integration.

## Rules that follow from the structure

1. **Cross-module references are plain `uuid` columns with no database foreign key**, validated by the owning domain. A feature never imports another
   feature's table, so Drizzle cannot declare the constraint. Foreign keys exist only between tables of the same feature.
2. **Nothing is hard-deleted across a module boundary.** Teams, event staff records, person types and forms are _archived_ (`archived_at`), because the module that
   would have to be asked "is it in use?" sits above the one that owns the row. Events are archived too. Workflows and stages can be deleted:
   `workflow` sits above `person` and can count event persons.
3. **Type rules are few and live in code, keyed on the built-in `staff` and `participant` types** (the five rules in
   [../general/scope-and-spec.md](../general/scope-and-spec.md): staff must be club members, staff get the acceptance email only, their workflows need a
   review stage, the Discord ID field is mandatory on their forms, only `participant` event persons can be in a team). `person` owns the type list and the membership
   check. Every other type has no rule, and no module hardcodes any other type name. The type list itself is data that HR and executives expand.
4. **Only `workflow` changes an event person's stage**, and it writes a `stage_transitions` row each time. `review`, `checkin` and `submission` ask it to move.
5. **A person is matched, never merged silently**: Discord ID first, then normalised email. If the two point at different persons, the Discord ID wins and
   the mismatch is recorded in `person_identity_mismatches` (once per unresolved pair, not per event) and shown to HR in every event either person is in, who fix it, mark it resolved, or dismiss it (different people: never recorded again). Callers of
   `matchOrCreatePerson` pass the event and source when known; recording never makes the match fail.
6. **An event person is unique per event and person.** It stores the person's type in that event, and its workflow must be a workflow of that type.
   A team belongs to one event, groups participants only (no kind), and an event person is in at most one team of its event.
   Event staff are a separate record (`event_staff`: Discord ID and a free-text department label), not part of `team` or `person`.
7. **Review is the only way to `accepted`, `waitlisted` or `rejected`.** "Add directly" (HR) is a review decision with source `direct_add`.
8. **A workflow's person type cannot change** once the workflow holds event persons.
9. Everything the domain does for a request it also does for a queued job; HTTP services throw nothing ([http-routing.md](http-routing.md)).

## The three flows

### A. Registration: public form to event person (S7, S8)

1. `GET /v1/public/form/get/:slug` serves the definition while the form is open.
2. `POST /v1/public/submission/submit/:slug` validates the answers with a zod schema built from `form_fields`, writes a `registration_outbox` row
   first, tries to send at once, and always answers `202` (the participant is never asked to submit again).
3. The outbox **signs at send time**: MCID rejects a replayed signature, so every attempt carries a fresh timestamp and HMAC. The stored payload
   carries a `client_ref` so a lost response cannot create two submissions on our side.
4. The pull (schedule or "pull now") reads submissions after the form's cursor. Per new `mcid_submission_id`, one transaction stores the submission
   and answers; for a `registration` form it also finds or creates the person and the event person at the workflow's intake stage. A registration
   whose Discord ID belongs to a person with another stored email is a claim, not a link: it is stored unlinked with a reason HR sees, and nothing
   changes on that person (no demotion, team or registration). For any other
   form the submission is linked to an existing event person when the Discord ID or email matches, otherwise stored unlinked. The cursor advances
   with the page, so a failed pull simply retries.

### B. Review, QR and email (S10, S13, S14)

1. A reviewer records a decision (`events.review`, fail closed). One transaction: `review` stores it, `workflow` moves the event person to a stage of
   the outcome's kind (the request names the stage when several exist), and for `accepted` `checkin` issues the QR token.
2. HR previews and sends emails by event, workflow and kind. Recipients are the event persons at a stage of that kind who were not already sent it;
   waitlist and rejection never include `staff`. Confirming inserts `email_sends` rows (unique per event person and kind); the worker sends them.

### C. Check-in (S13)

`POST /v1/staff/checkin/scan` looks the token up in our database only. Unknown token, wrong event or an event person not yet `accepted` is rejected;
an already checked-in event person is a flagged success; otherwise one conditional update (`WHERE checked_in_at IS NULL`) records the time and
`workflow` moves it to its `attended` stage. The response has name, type and team, never form answers.

## MCID client, auth, permissions

- **Client** (`src/common/mcid`): Node `fetch` with an `AbortSignal` timeout and the project key in the `X-API-Key` header, one service per contract,
  every response parsed with zod, failures mapped to one `McidUnavailableException`, retries only for idempotent calls, nothing sensitive logged.
  All contracts are listed, with their real status in the MCID repository, in [api-endpoints.md](api-endpoints.md).
- **Webhook signing secrets** are encrypted with AES-256-GCM (`node:crypto`) before they reach `forms`; the key is an environment variable.
- **Login:** `GET /v1/public/auth/login` redirects to MCID's `/api/auth/sso/authorize` with a signed one-time `state` cookie;
  `GET /v1/public/auth/callback` verifies it, exchanges the code (`POST /api/auth/token`), asks MCID's batch permission check about the six event
  permissions (MCID returns the names uppercased; the client lowercases them and, as MCID's own checks do, gives an `administrator` every event permission), refuses a member who holds none (no cookie; the browser is redirected to the web app's `/no-access`, not shown an error), and sets **our own** signed, httpOnly, Secure, SameSite cookie (Discord ID, expiry,
  cached check-in grant). No user table, no database session.
- **Permissions:** every staff route carries `@RequirePermission(...)` (or the any-of form); a staff route without one is denied and `check:arch`
  flags it. The check is live with a short in-memory cache and **fails closed**; `events.checkin` may use the cached grant while MCID is down.
  Anything "HR and executives may edit" (templates, person types, workflows, defaults) needs `events.create`, which executives
  also hold.
- **Public scope** (prefix `/public`, `@AppPublic()` with a reason): the form definition, the submit endpoint, and the login bootstrap.
  Submit and login are rate limited.

## Background work

Three jobs: the registration outbox, the submission pull, the email queue. A tiny harness in `src/common/worker` runs named jobs on an interval
(skipping a tick while the previous run is active, started on bootstrap, stopped on shutdown, disabled by `WORKERS_ENABLED=false`).
Queue tables share one shape (`status`, `attempts`, `next_attempt_at`, `locked_until`, unique `idempotency_key`, `last_error` without payloads) and
are claimed with `FOR UPDATE SKIP LOCKED`. The registration outbox never gives up (capped backoff; HR sees "N registrations waiting for MCID"; while a form's webhook is gone (MCID `410`) its rows wait without calling MCID and go out on the first tick after a relink);
emails fail after five attempts and are re-queued by "resend failures". The pull takes a per-form advisory lock so the schedule and a manual
pull never run the same cursor together. Only a `log` email sender exists until the provider decision (#2); the app refuses to start in
production with it. Known limit: a crash between the provider accepting an email and the row being marked sent can send it twice.

Environment variables to introduce (each added to `.env.example`, the AGENTS table and [config-env.md](config-env.md) in the same change):
`MCID_BASE_URL`, `MCID_API_KEY`, `MCID_PROJECT_ID`, `MCID_SERVER_ID`, `MCID_REDIRECT_URI`, `SESSION_SECRET`, `SESSION_TTL_SECONDS`,
`SECRETS_ENCRYPTION_KEY`, `PERMISSION_CACHE_TTL_SECONDS`, `WORKERS_ENABLED`, `PULL_INTERVAL_SECONDS`, `QUEUE_INTERVAL_SECONDS`, `EMAIL_PROVIDER`,
`WEB_LOGIN_REDIRECT`.

## Errors

Each module owns one 100-code block ([exceptions-status-codes.md](exceptions-status-codes.md)); the kit's MCID failures get their own block.
Rule exceptions are 409/422: stage still holds event persons, missing intake stage, required review stage, workflow type locked, decision
required, invalid transition, wrong event, not accepted, form closed, answers invalid, member required, not a participant (team), no recipients, template missing.
"Already checked in" is a flagged success, not an error. MCID being unreachable is 503.

## Testing

Domain specs cover every invariant and exception. Repository integration tests run against **real Postgres** (queue claim, conditional check-in
update, cursor transaction, unique constraints). The MCID client is tested with a stubbed `fetch` and zod fixtures taken from the MCID repository.
Existing patterns stay: contract parity specs, the boot e2e spec. Two security specs: a pinned list of `@AppPublic()` routes (a new public route is
a deliberate change) and a `check:arch` rule (added with the auth issue) that every staff route has a permission decorator.

## Approved additions (owner, 24 Oct 2026)

- `qrcode` (API only): QR image embedded in the acceptance email as an inline attachment.
- `@nestjs/throttler` (API only): per-IP and per-form limits on the public endpoints.
- Real PostgreSQL for tests: a CI service container and a local `docker-compose.yml`.
- **Not adopted:** `@mcid/form-schema` (spec decision 3 is open). Phase 1 needs field types and required checks only; our own zod builder covers it
  and maps our fields to MCID's webhook schema. Revisit when the owner decides.

Adding a package means adding it to the stack list in [architecture.md](architecture.md) in the same change.

## Blockers on the MCID side and their interim bridges

| Needed from MCID                                                                        | Blocks                            | Interim bridge                                                        |
| --------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------- |
| Project-key read of submissions (list with a stable cursor, get one, list own webhooks) | submission pull                   | CSV export from the MCID admin panel, imported by HR                  |
| Project-key creation and update of inbound webhooks, secret returned once               | automatic webhook per form        | an admin creates the webhook; HR pastes its id and secret on the form |
| `events.*` permission names assigned to Discord roles                                   | real sign-in and every permission | a fake MCID for local development and tests                           |
| Discord category, channel, role, invite and scheduled-event endpoints                   | the `discord` module              | none; `discord` is built last and is not an MVP blocker               |
| Send a Discord DM to a member for a project (S19)                                        | agenda prompts by DM              | prompts in the platform only                                          |

## Build order

Vertical slices (API, contract and web feature), each ending green with `pnpm check`. The order and the detailed requirements are the issues in
[../../issues/README.md](../../issues/README.md). Gate: one internal event runs end to end.
