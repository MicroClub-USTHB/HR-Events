# HR meeting follow-up: decisions and technical design

- **Date:** 7 Dec 2026
- **Source:** HR meeting (Reda's notes, Ramzy's notes) and the brainstorming session with the owner that followed
- **Status:** working record, **not built yet**. Each part is marked **Decided** (owner agreed), **Proposal** (our call, open to correction) or **Open**.
- **Scope note:** most of this is outside the approved phase 1 scope (`guides/general/scope-and-spec.md`). Nothing here gets built until the owner updates the
  scope guide (see section 9). This document is the input for that update and for the implementation plans.

---

## 0. Summary

| # | HR request | Status | Section |
| --- | --- | --- | --- |
| 8 + 9 | Custom access hierarchy + inviting members | **Decided** | 1 |
| new | Audit log (full platform history) | **Decided** | 2 |
| 6 | Event logs | **Decided** (MCID dependency for DMs) | 3 |
| 2 | Google Forms style builder with pages | **Decided**: exact Google Forms copy, with conditional sections | 4 |
| 1 | CSV import / export | Export **decided**; import **parked** | 5 |
| 3, 7, 9, 10 | Review, workflows, invitations, departments vs teams | **Not started**: user-journey redesigns | 6 |
| 4 | Discord server templates | **Parked**: Ramzy says drop it; ask HR again | 7 |
| 5 | Activity ledger | **Parked**: separate discussion | 7 |

**Working rule from the owner:** HR's UX requests (3, 7, 9, 10, and 1) are **user-journey** work: who does the task, the steps they take, where the
action lives and how it is presented. They are never "UI only" restyling.

---

## 1. Access management and invitations (8 + 9): Decided

### 1.1 Why

HR needs a hierarchy: an HR Lead is not an HR Member, and club members outside HR (an ops member doing check-in, a developer doing technical review) must
get access to **only** what they need, on **only** the event they work on.

### 1.2 What we found in the current code

- Today every permission comes from MCID. At login and on each guarded request, the API asks MCID for the member's permissions
  (`apps/api/src/common/mcid/services/mcid.permission.service.ts`, `getMemberPermissions`), caches them 60 s (`PERMISSION_CACHE_TTL_SECONDS`), and checks
  route permissions with `@RequirePermission` / `@RequireAnyPermission` (`apps/api/src/modules/auth/decorators/auth.permission.decorator.ts`,
  `apps/api/src/app/guards/app.permission.guard.ts`).
- The permission names are six fixed strings in `packages/contracts/src/auth.ts` (`EVENT_PERMISSIONS`): `events.create`, `events.responses.read`,
  `events.email.send`, `events.review`, `events.checkin`, `events.templates.manage`.
- **A member whose Discord role carries `ADMINISTRATOR` gets every event permission** (`getMemberPermissions` expands it). That is how the owner reached
  the deployed platform without any HR role. Today, anyone with Discord Administrator has full access to HR Event.
- MCID's own roles and access levels (`MCDI/packages/contracts/src/access.ts`: resources × `none < read < write < manage`, member overrides) control access
  to **MCID's admin panel**. They are not access rules for this platform.
- MCID already returns the member's Discord roles: at login (`McidTokenResponseSchema.roles`) and from the member endpoint (`McidMemberSchema.roles`,
  `GET /api/servers/:serverId/members/:discordId`). **No MCID work is needed for access management.**

### 1.3 Decisions

1. **This platform owns its access rules.** MCID provides identity: who the member is, whether they are a club member, and their Discord roles.
   This changes a boundary rule in the scope guide (section 9).
2. **Two layers:**
   - **Layer 1, club-wide, follows Discord roles automatically.** HR maps Discord roles to platform roles in Settings (Discord "HR Lead" → HR Lead,
     Discord "HR" → HR Member). Gaining or losing the Discord role gains or loses access. Only the **mapping** is stored here; the roles are read live
     from MCID.
   - **Layer 2, per event, by invitation.** HR invites a club member to one event with an event role (Reviewer, Check-in, Department lead…).
     **Invitations are for club members only**; juries and outsiders never get access.
3. **Executive is built in, locked to full access.** It matches `ADMINISTRATOR` (or a chosen Discord role) and is the bootstrap: someone must hand out
   the first roles.
4. **Same model as MCID:** access = **area × level** (`none < read < write < manage`; each level includes the ones below). A role grants a level per
   area. A **member override** sets one area's level for one person and **wins over the role in both directions** (`none` = deny).
5. **No role, no access**, even for a club member who signs in.
6. **Roles are defined once (Settings) and given per event (layer 2).** "Reviewer" means the same thing on every event; Yacine can be a Lead on the
   hackathon and only do check-in on the workshop.

### 1.4 Areas and levels

**Proposal:** the closed list of areas, kept in `packages/contracts` like `EVENT_PERMISSIONS` today, so api and web share it.

| Area | Covers | read | write | manage |
| --- | --- | --- | --- | --- |
| `events` | events (S2) | see the event | create, edit | archive |
| `people` | persons, event persons, staff records | see lists | add, edit, move stage | remove, merge |
| `answers` | submission answers (personal data, S9) | read answers | (none) | (none) |
| `review` | review decisions (S10) | see decisions | decide, bulk decide | reopen |
| `forms` | forms and builder (S7) | see | build, edit | open, close, archive |
| `workflows` | workflows and stages (S11) | see | edit | delete stages, change type |
| `emails` | emails and templates (S14) | see sends | send | edit templates |
| `checkin` | QR and check-in (S13) | see check-ins | scan | undo a check-in |
| `logs` | agenda and event logs (section 3) | see | log, note, scan | edit agenda, delete |
| `teams` | participant teams, departments (S6) | see | edit, comment | archive |
| `access` | roles, mappings, invitations, overrides | see who has what | invite | edit roles and mappings |
| `audit` | audit log (section 2) | read | (none) | (none) |
| `settings` | person types, default workflows, templates | see | edit | (none) |

`events` and `settings` were not in the first list discussed; they are added because event creation and Settings need an owner area.

### 1.5 Default roles

**Proposal:** seeded defaults. HR can edit them, except Executive.

| Role | Layer | Grants |
| --- | --- | --- |
| Executive | 1 | `manage` on every area. Locked: not editable, not overridable |
| HR Lead | 1 | `manage` on every area, including `access` and `audit` |
| HR Member | 1 | `write` on events, people, review, forms, workflows, emails, checkin, logs, teams; `read` on answers and settings; `none` on access and audit |
| Reviewer | 2 | people `read`, answers `read`, review `write` |
| Check-in | 2 | people `read`, checkin `write`, logs `write` |
| Department lead | 2 | people `read`, teams `read`, logs `write` |

### 1.6 Data model

All new tables follow the repo rules: no foreign keys to MCID data (a member is a Discord ID only), repository pattern, Drizzle migrations.

```
access_roles
  id uuid pk
  key text unique            -- 'executive', 'hr_lead', 'reviewer', ...
  name text
  layer text                 -- 'club' | 'event'
  locked boolean             -- true for executive
  archived_at, created_at, updated_at

access_role_grants
  role_id uuid
  area text                  -- closed list from contracts
  level text                 -- 'read' | 'write' | 'manage'
  unique (role_id, area)

access_discord_role_mappings
  discord_role_id text       -- Discord role id from MCID (name read live)
  role_id uuid               -- a 'club' layer role
  unique (discord_role_id)

event_staff  (existing table, gains one column)
  + role_id uuid null        -- the invitation: an 'event' layer role on this event

access_overrides
  event_id uuid
  discord_id text
  area text
  level text                 -- 'none' | 'read' | 'write' | 'manage'
  created_by text, created_at
  unique (event_id, discord_id, area)
```

**Invitation = an `event_staff` row with a `role_id`.** The staff record already identifies a member by Discord ID on one event, is unique per event
including archived rows, checks membership through MCID, and fails closed. The department label stays; the role is added beside it. Archiving the
staff record ends the access.

### 1.7 Resolving access

For a member and (optionally) an event, per area:

1. Read the member from MCID (cached 60 s, as today): club membership, Discord roles, `ADMINISTRATOR`.
2. `ADMINISTRATOR` or the Executive Discord role → `manage` everywhere. Stop: overrides do not apply.
3. **Club level** = the highest level granted by any club role mapped from one of the member's Discord roles.
4. If an event is given: **event level** = the level granted by the role on the member's active (not archived) `event_staff` row for that event.
5. **Effective** = the higher of the two.
6. If an `access_overrides` row exists for (event, member, area), it **replaces** the effective level (up or down).

**Who can enter the dashboard:** Executive, or a mapped club role, or at least one active invitation. Everyone else is refused a session
(`/no-access`, as today).

**Event list:** members with a club role see every event; members with only invitations see only the events they are invited to.

### 1.8 Implementation

- **API**
  - New module `access` (generator: `pnpm --filter @hr-event/api new:module access`): roles, grants, mappings, overrides, and a resolver service.
  - Replace `@RequirePermission('events.review')` with `@RequireAccess('review', 'write')`. Event-scoped routes read the event id from the route
    params; club-wide routes (Settings, event list) use the club level.
  - `app.permission.guard.ts` calls the resolver instead of comparing permission strings. It keeps the 60 s cache, now keyed by (Discord ID, event).
  - `GET /v1/staff/auth/me` returns club access; event pages fetch the member's effective access for that event.
  - MCID down → fail closed (unchanged rule).
  - **Proposal (anti-escalation):** a member can only grant, invite or override **up to their own level** in an area, and only with `access: write`
    or higher.
  - Every access change writes an audit entry (section 2).
- **Contracts:** `ACCESS_AREAS`, `ACCESS_LEVELS`, `levelAtLeast()` in `packages/contracts` (mirrors MCID's `access.ts`). `EVENT_PERMISSIONS` is
  removed after migration.
- **Web**
  - `apps/web/src/shared/lib/route-access.ts` becomes area-based: an area opens when the member has at least `read` on one of its areas.
  - Screens hide or disable actions using the same levels; the server still enforces everything.
  - Settings → Roles: role definitions (area × level grid) and the Discord role mapping (Discord roles listed from MCID).
  - Event → Access: invited members with their role and department, overrides, and each person's effective access **with its source**
    ("Answers: none (override)", "Review: write (role Reviewer)").
- **Migration**
  1. Create tables and seed default roles.
  2. Map the old permissions to areas, for reference: `events.create` → events/people/forms/workflows/teams/settings write;
     `events.responses.read` → answers read; `events.review` → review write; `events.email.send` → emails write; `events.checkin` → checkin write;
     `events.templates.manage` → emails manage.
  3. Until HR has saved a Discord role mapping, Executive (`ADMINISTRATOR`) is the only way in. They set up the mapping first.

### 1.9 Open

- **Invitation timing:** does access start immediately when HR invites, or does the member accept first (pending state + "my invitations" screen)?
  Asked, not yet answered. Our default if unanswered: **immediate**.
- **Club-wide overrides:** overrides are per event. Is a layer-1 override needed (e.g. an HR Member denied `answers` on every event)?
- **Executive matching:** `ADMINISTRATOR` only, or also a named Discord role?

---

## 2. Audit log: Decided

### 2.1 Decisions

- A **full history of the platform**: every change is recorded automatically.
- **Two views of the same history:** a club-wide log with filters, and a **history panel on each record** (person, event person, submission, form,
  workflow, team…) showing the entries for that record.
- **Append-only:** entries cannot be edited or deleted.
- It is separate from **event logs** (section 3: what happened during an event, written by HR) and from the **activity ledger** (parked: participation
  records sent to MCID).

### 2.2 What is recorded

Every write: role and mapping changes, invitations, overrides, review decisions (single and bulk), stage moves, persons added or edited, emails sent,
check-ins, form and workflow edits, form open/close, imports and exports, agenda and log changes, settings changes.

Each entry holds: when, **who** (Discord ID, or `system`), **their roles at that moment**, the action, the target (type + id), the event (if any), and
**which fields changed, without their values**. Answers and personal data are never copied into the audit log (`guides/backend/security.md`).

### 2.3 Data model

```
audit_entries
  id uuid pk
  occurred_at timestamptz
  actor_discord_id text null      -- null = system (worker, pull, prompt engine)
  actor_roles text[]              -- role keys at that moment
  action text                     -- e.g. 'review.decision.create', 'access.override.set', 'export.people'
  target_type text                -- 'submission', 'event_person', 'form', ...
  target_id uuid null
  event_id uuid null
  changed_fields text[]           -- names only
  metadata jsonb                  -- non-personal context: from/to stage ids, counts, bulk size
  index (event_id, occurred_at), (target_type, target_id, occurred_at), (actor_discord_id, occurred_at), (action, occurred_at)
```

**Append-only is enforced in the database:** a trigger rejects `UPDATE` and `DELETE` on `audit_entries`. The repository exposes insert and read only.

### 2.4 Implementation

- New module `audit`. Domains call `auditDomain.record(entry, tx)` **in the same transaction** as the change, so a change without its entry can't
  happen. An HTTP interceptor isn't used: it can't see which fields changed and isn't part of the transaction.
- `GET /v1/staff/audit` (filters: actor, action, target type, event, date range; cursor pagination) and `GET /v1/staff/audit/:targetType/:targetId`.
- Access: `audit: read` (HR Lead and Executive by default).
- Web: Settings → Audit (club-wide), Event → Activity (one event), and a reusable `HistoryPanel` component on record pages.

### 2.5 Open

- **Retention:** how long entries are kept falls under open decision #9 (retention, deletion, consent), which is due before the first public event.

---

## 3. Event logs and agenda (6): Decided

### 3.1 Why and framing

The owner's framing: **HR tracking, not operational event management.** The agenda gives the timeline; the event log records what actually happened,
both for the event as a whole and for each person. It must work for **every kind of event**, including stand events with no participants.

### 3.2 Decisions

- **The log follows the event's agenda.** Each event has an agenda (e.g. hackathon starts Friday 08:00, dinner 12:00).
- **At an item's planned time the platform prompts HR:** "Dinner is planned now. **Log it** · **Delay**".
  - **Log it** writes "Dinner served at 12:00".
  - **Delay** (+15 / +30 / custom) moves the item and prompts again later; the entry ends up as "Dinner served at 12:30 (planned 12:00, +30 min)".
  - HR can also change an item's time by hand.
- **The prompt goes out both inside the platform and as a Discord DM through MCID.**
- **Per-person entries are written by the system:** a QR scan at dinner logs "Yacine got dinner, 12:41", tagged Yacine. When the **quota** runs out,
  the next scan logs "Amina: no dinner, quota finished", tagged Amina. It works the same for staff.
- **Notes:** free text written by HR, saving **who** wrote it and **when**, added at any time, optionally linked to an agenda item and tagged.
- **Every entry can be tagged** with people, teams, departments or person types. **Scoping is filtering on tags:** one person's timeline, one team,
  staff only, the whole event.
- **Workflow stages are not used for this.** A person has exactly one current stage, stages are ordered, and each person type has its own workflow.
  Hand-outs happen in parallel and in any order, and often span several types. Stages stay a person's **progress** (registered → reviewed → accepted
  → attended); a `checkpoint` stage is for a milestone that moves someone forward ("Project submitted").

**Proposal (our call):**

- The prompt goes to the item's **responsible** members, or to everyone with `logs: write` on the event if none are set.
- Only the author can edit or delete their own note, and every change goes into the audit log.

### 3.3 Data model

```
agenda_items
  id uuid pk
  event_id uuid
  title text, description text null, location text null
  planned_at timestamptz          -- original plan, never changed by delays
  scheduled_at timestamptz        -- current time after delays or edits
  ends_at timestamptz null
  done_at timestamptz null        -- when it was logged as done
  status text                     -- 'planned' | 'prompted' | 'done' | 'cancelled'
  next_prompt_at timestamptz null
  audience jsonb                  -- { personTypeIds[], teamIds[], departments[], eventPersonIds[], staffIds[] }; empty = whole event
  quota integer null
  tracks_people boolean           -- per-person tracking on/off
  responsible_discord_ids text[]
  created_by, created_at, updated_at

agenda_marks                      -- per-person tracking
  agenda_item_id uuid
  event_person_id uuid null
  staff_id uuid null              -- staff records have no QR (see 3.5)
  status text                     -- 'received' | 'missed'
  reason text null                -- required when missed
  marked_by text, marked_at timestamptz
  unique (agenda_item_id, event_person_id), unique (agenda_item_id, staff_id)

event_log_entries
  id uuid pk
  event_id uuid
  agenda_item_id uuid null
  occurred_at timestamptz
  kind text                       -- 'item_done' | 'item_delayed' | 'person_received' | 'person_missed' | 'quota_exhausted' | 'note'
  body text
  author_discord_id text null     -- null = system
  edited_at, deleted_at           -- notes only, author only

event_log_tags
  entry_id uuid
  tag_type text                   -- 'event_person' | 'staff' | 'team' | 'department' | 'person_type'
  tag_ref text
  index (tag_type, tag_ref)

notifications                     -- in-platform prompts
  id uuid pk
  discord_id text
  event_id uuid
  kind text                       -- 'agenda_prompt'
  payload jsonb                   -- agenda item id, title, scheduled time
  created_at, read_at, acted_at

notification_outbox               -- Discord DMs through MCID, with retries (same pattern as the email queue)
  id uuid pk
  notification_id uuid
  status text, attempts int, last_error text, next_attempt_at
```

### 3.4 Implementation

- New modules: `agenda` (items, marks, prompts) and `event-log` (entries, tags, notes), created with the generator.
- **Prompt engine:** a named interval job on the existing `WorkerService` (`apps/api/src/common/worker/services/worker.service.ts`, the same mechanism
  as the queue and pull jobs). Every 30 s it selects items with `next_prompt_at <= now()` and status `planned`. For each, in one transaction: set status
  `prompted`, create `notifications` rows for the recipients, and enqueue DMs in `notification_outbox`. It is idempotent (row lock with
  `FOR UPDATE SKIP LOCKED`), so a restart never sends a prompt twice.
- **Actions:**
  - `POST .../agenda/:itemId/done` → status `done`, `done_at = now()`, `item_done` entry with the delay against `planned_at`.
  - `POST .../agenda/:itemId/delay { minutes }` → `scheduled_at` and `next_prompt_at` move forward, status back to `planned`, `item_delayed` entry.
- **Scan:** `POST /v1/staff/events/:eventId/agenda/:itemId/scan { qrToken }` reuses the check-in token validation (`apps/api/src/modules/checkin`,
  `qr_tokens`: opaque token bound to one event). It then checks that the person is in the item's audience, counts `received` marks against the quota,
  writes the mark plus a `person_received` or `quota_exhausted` entry, and flags a repeat scan like check-in does. The phone screen reuses the
  check-in scanner.
- **Manual marking:** "mark all received", then flag exceptions with a required reason, or tick one by one.
- **In-platform prompt:** the web app polls notifications (TanStack Query `refetchInterval`, no new library) and shows a banner with **Log it** and
  **Delay** for members with `logs: write`.
- **Discord DM:** a worker drains `notification_outbox` through a new MCID call with retries and per-message status, like emails.
- **Web screens:** Event → Agenda (timeline with planned vs actual time, counts per item, Scan / Mark all / Add note), Event → Logs (timeline filtered
  by tag), and a "Log" section on person, team and staff pages.
- **Access:** `logs: read` to see, `logs: write` to log, scan and add notes, `logs: manage` to edit the agenda and delete.
- Every change also writes an audit entry (section 2).

### 3.5 Dependencies and open points

- **MCID cannot send DMs today.** It can post to a channel (`MCDI/apps/api/src/modules/channels/channels.controller.ts` `sendMessage`), not DM a member.
  It needs a new MCID project endpoint (for example `POST /api/projects/messages/direct`) and a project scope (for example `send_direct_messages`).
  This is MCID work, like the webhook endpoints were. **Fallback until it exists:** post the prompt in the event's Discord staff channel, or in-platform
  only.
- **Staff by QR:** staff **records** (`event_staff`) have no QR; staff **event persons** do. Linking the two is "not built yet" in the scope guide.
  Until that link exists, staff records are marked by hand, not scanned.
- **Timezone:** agenda times are stored as `timestamptz`, shown in the club's timezone (Africa/Algiers). An event timezone setting is not needed
  unless the club runs events abroad.

---

## 4. Form builder: pages and conditional sections (2)

### 4.1 Decisions

- The builder should work **like Google Forms**, since HR already uses it: **sections (pages)** and **conditional sections** ("if they answer *Team*,
  go to page 3").

### 4.2 What we found in the current code

- Fields are a flat list: `form_fields` (`apps/api/src/modules/form/tables/form.field.table.ts`) with `position` unique per form and `required` per field.
- The MCID webhook schema is built from those fields (`apps/api/src/modules/form/utils/form.mcid-schema.util.ts`) with one `required` flag per field.
- The schema **locks once the form is opened** (`assertSchemaEditable` in `form.domain.ts`): a closed form can be reopened, so the lock holds.

### 4.3 Behaviour

**Proposal:** copy Google Forms where it fits our rules.

- **Section:** title, description, its fields.
- **After a section:** continue to next, go to section X, or submit.
- **Branch on an answer:** single choice and dropdown fields can send each option to a section ("Team → section 3", "Solo → section 4").
  At most one branching field per section, so the route is never ambiguous.
- **Forward only:** a jump can only target a later section, so a form can never loop.
- **Required fields that can't be skipped** (Discord ID on staff and participant forms, the team field) must be in section 1.
- **Answers from sections the person skipped are dropped** at submit and never reach responses.
- **Preview** walks the pages exactly as a participant would.

### 4.4 Data model

```
form_sections  (new)
  id uuid pk
  form_id uuid
  title text, description text null
  position integer                -- unique (form_id, position)
  after_action text               -- 'next' | 'goto' | 'submit'
  after_goto_section_id uuid null

form_fields  (existing)
  + section_id uuid not null      -- migration: each existing form gets one section holding all its fields
  position becomes unique per section: unique (section_id, position) replaces unique (form_id, position)
  settings.routing (in the existing settings jsonb, single choice and dropdown only):
    { "<option>": "<sectionId>" | "submit" }
```

### 4.5 Implementation

- **One shared path function:** `resolveFormPath(sections, fields, answers) → visitedSectionIds`, in `packages/contracts` (compiled and
  dependency-free), so the public form, the builder preview and the API use the exact same logic.
- **Save-time validation (API):** targets exist and are later sections, at most one branching field per section, mandatory fields are in section 1,
  options in `routing` still exist.
- **Submit (`POST /v1/public/submission/submit/:slug`):** compute the path from the answers, enforce `required` **only for visited sections**, drop
  answers of unvisited sections, then continue the existing pipeline (sign, outbox, MCID webhook).
- **MCID schema:** a field is sent as `required: true` only if it is required **and** its section is on every possible path. The form is a small DAG,
  so we enumerate the paths and intersect them. Every other field goes as optional, because MCID's copy is flat; this platform enforces the rule.
- **Public form (web):** paged with Back / Next, using `resolveFormPath` to choose the next page; `GET /v1/public/form/get/:slug` returns sections and
  routing.
- **CSV import** (section 5) runs the same path validation.
- The schema lock is unchanged: sections and routing lock with the fields.

### 4.6 Builder journey: Decided

- **Copy Google Forms exactly** (owner, 7 Dec 2026): same layout, same editing flow (one card per question, edited in place, add-question toolbar,
  sections as blocks, "after section" and "go to section based on answer"), same preview. Improvements come later, once HR uses it.
- **Limits that still apply, because of our rules (not choices):**
  - **File upload** stays disabled until MCID supports files (S7).
  - **"Collect emails" / "limit to 1 response"** need a Google sign-in; participants have no accounts here, so the email is a normal field and
    duplicates are handled by person matching (Discord ID, then email).
  - **Quiz mode** has no use in HR forms and isn't copied.
  - **Field types Google has that we don't** (linear scale, checkbox grid, multiple-choice grid, time) need new types in the MCID schema mirror;
    they are added only if HR asks.

---

## 5. CSV import and export (1)

### 5.1 What we found

- **Import exists, but nobody finds it.** The API endpoint is `POST /v1/staff/.../import-csv/:formId`
  (`apps/api/src/modules/submission/controllers/submission.staff.controller.ts`), built as the interim bridge while MCID's submission read endpoint
  wasn't ready. In the web app, `ImportCsvAction` sits inside `SubmissionStatusCard`, which only renders on the **form builder page**
  (`apps/web/src/routes/dashboard/events.$eventId_.forms.$formId.tsx`). HR looks for data actions on Responses and People.
- **Export doesn't exist.**
- **The current import is not a general import.** It only accepts the CSV exported from **MCID's admin panel**: every row needs an MCID submission id
  (`id` / `submission_id` / `mcid_submission_id`), otherwise it fails with `row N has no submission id`, and the form must be linked to its MCID webhook.
  A Google Forms or Google Sheets CSV is rejected.

### 5.2 Export: Decided (owner, 7 Dec 2026: build export now, import later)

- **What HR exports:** participant and staff lists, and form responses.
- **Where:** an **Export** button on **Responses** (per form), **People** (per event) and **Staff** (per event). It exports what is on screen, with
  the current filters (type, stage, team, search).
- **Format:** CSV, UTF-8 **with BOM** so accents and Arabic display correctly in Excel; opens directly in Google Sheets.
- **Endpoints:**
  - `GET /v1/staff/forms/:formId/submissions/export`: one row per submission, one column per field (labels as headers, in section order),
    plus submitted-at and person. Needs `answers: read`.
  - `GET /v1/staff/events/:eventId/people/export`: name, email, Discord ID, organization, type, workflow stage, team, check-in time. No answers.
    Needs `people: read`.
  - `GET /v1/staff/events/:eventId/staff/export`: Discord ID, display name (read from MCID), department, event role. Needs `people: read`.
- **CSV injection protection:** cells starting with `=`, `+`, `-` or `@` are prefixed with `'`.
- **Audit:** every export writes an entry (who, what, filters, row count), because exports carry personal data out of the platform.
- **Implementation:** a shared CSV writer next to the existing `SubmissionCsvUtil`; responses are streamed so large forms don't load in memory;
  the web button downloads through the existing API client with the same filters the table uses.

### 5.3 Import: Parked (owner, 7 Dec 2026)

Proposal kept for when import comes back:

- **One import flow** for participants, staff and form responses: choose file → choose what it is (people of a type / responses to a form) →
  **match columns** (auto-matched by header, HR fixes the rest) → **preview** (ready / already here / errors per row) → import → summary, with the
  error rows downloadable as a CSV to fix and re-upload.
- **People:** HR picks the type and stage. Matching: Discord ID first, then email; never merged silently; possible duplicates shown in the preview.
- **Staff:** Discord ID required, membership checked through MCID, optional department column.
- **MCID-export CSV:** still accepted, detected by its submission id column.
- Every import writes an audit entry.
- **Open:** when HR imports responses from a Google Form, do those people enter the workflow like a normal registration (intake → review), or are
  the answers only kept on record?

---

## 6. User-journey redesigns (3, 7, 9, 10): Not started

Each one starts from **who does the task and the steps they take**, then the screens are redesigned around that journey.

| # | Journey | Known so far |
| --- | --- | --- |
| 3 | Review | Must be intuitive and smooth for reviewers; with section 1, reviewers may only hold `review` + `answers` on one event |
| 7 | Workflows | Needs a large rework of how workflows and stages are presented and edited |
| 9 | Invitations | The model is decided (section 1); the journey isn't: Event → Access, invite, choose role, see effective access |
| 10 | Departments vs participant teams | **Decided (MVP, 7 Dec 2026): separate them visually now, as data later.** Today the web app has a single "Teams" tab (participant teams) and **no screen for staff records or departments at all**, although the API exists (S6). MVP: a separate **Staff** area (staff records grouped by department, with the event role from section 1) beside **Teams** (participant teams only); nothing mixes the two. Later: departments become real data (a department list per event) |

**Method (proposal):** map the journeys per role (HR Lead, HR Member, Reviewer, Check-in volunteer, Department lead), then redesign the screens.

---

## 7. Parked

- **4. Discord server templates:** Reda asked for the club's real Discord server templates; Ramzy thinks provisioning isn't needed because the club's
  bot already does it. **Ask HR again.** Our suggestion: freeze S4 provisioning and keep only `discord_guild_id` and the scheduled event.
- **5. Activity ledger:** phase 2 in the scope guide, and MCID owns it there. The owner wants a separate discussion.

---

## 8. Dependencies on MCID

| Need | Exists? | Used by |
| --- | --- | --- |
| Member's Discord roles | Yes (login token, member endpoint) | Section 1 |
| List of the server's Discord roles (for the mapping screen) | To verify | Section 1 |
| Club membership check | Yes | Sections 1, 3 |
| Send a Discord DM to a member | **No**: new endpoint + scope | Section 3 |
| Post a message in a channel | Yes (`channels.controller.ts`); project access to verify | Fallback for section 3 |

---

## 9. Changes to the scope guide (owner to approve)

`guides/general/scope-and-spec.md` must change before any of this is built:

1. **Boundaries rule 1 and "Roles and permissions":** "MCID owns permissions; this repo stores no users or roles" becomes "MCID owns identity,
   membership and Discord roles; **this platform owns its access rules** (roles, area × level grants, Discord role mappings, invitations, overrides)".
2. **New scope IDs** (suggested S15+): access management, audit log, agenda and event logs, form sections and conditional sections, CSV export.
3. **Data model:** add the new tables from sections 1–4. The audit log is not the phase 2 activity ledger, which stays separate.
4. **S7:** add sections and conditional sections.
5. **S4:** record the outcome of the Discord question when HR answers.

---

## 10. Suggested build order

1. **Access management** (section 1): every new screen and action depends on it.
2. **Audit log** (section 2): needed from day one so the history is complete.
3. **Form sections** (section 4), then the builder journey once section 4.6 is answered.
4. **Import / export** (section 5), together with the responses and people journeys.
5. **Agenda and event logs** (section 3): in-platform prompts first; DMs once MCID ships the endpoint.
6. **Journey redesigns** (section 6), one role at a time.

---

## 11. Other findings from this session

- **Security:** today, anyone holding Discord `ADMINISTRATOR` has full access to HR Event (section 1.2). Section 1 keeps that only for Executive,
  on purpose and locked.
- **Local MCID setup:** `MCDI/apps/api/.env` points at a database named `mcdi`; the Docker Postgres has `mcid`. The API was started with an override;
  the file is unchanged.
- **MCID web:** Next.js 16.4.2 reported a known security vulnerability and suggested `next upgrade --agent=security`. Not run.
