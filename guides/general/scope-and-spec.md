# Scope and specification

Two sources, with a fixed order:

1. **This file** holds the **owner-approved scope** (decided with the owner on 23 Oct 2026, extended on 7 Dec 2026 after the HR meeting: S15-S19, issue #133).
   Where it differs from the PDF, this file wins.
2. `docs/Event Platform Specification v2.pdf` (read-only; 22 pages; 21 Oct 2026) remains authoritative for everything this file does not change:
   MCID boundaries and contracts, privacy, security, non-functional requirements, failure behaviour.

Never edit `docs/`. If this file and the PDF disagree on something not listed under "Changes from spec v2", this file is a bug: report it.

## What the product is

The **staff-only** tool HR uses to run a club event, built on top of **MCID** (the club's identity service). Participants never have accounts;
public forms are their only surface. This repo is the Event Platform: a separate application with its own database, calling MCID (never the reverse).

## Vocabulary

- **Event start**: a new event is created from its name, dates, location and description only. It starts from the club **default workflows** (one per built-in
  person type, edited in Settings), copied into the event when it is created; its page then asks HR once whether they need a change. There is no event phase
  (removed on owner request, 27 Nov 2026: it drove no behaviour and HR never used it).
- **Person**: a global identity (name, email, optional Discord ID, optional organization), reused across events. A returning person is matched by
  **Discord ID first, then normalised email**; a different person is never merged silently.
- **Person type**: an attribute of the event person (see below). Its value comes from an **expandable list** that HR and executives add to, rename and archive;
  the list holds names only. `staff` and `participant` are **built in** and locked, because the few rules that depend on a type key on them. A **staff** is a
  club member who works on the event; a jury, mentor, guest, sponsor or partner is not staff. Seeded values: `staff`, `participant`, `jury`, `mentor`,
  `guest`, `sponsor`, `partner`.
- **Workflow**: created and managed by HR and executives inside one event; an event has several. Each is attached, by HR, to **one person type** from the list, and is made of **stages**.
- **Stage**: a step of a workflow, with a **kind** from a closed list the code relies on: `intake`, `review`, `accepted`, `waitlisted`, `rejected`, `checkpoint`, `attended`.
  Names, order and extra `checkpoint` stages are free; the kinds are not.
- **Event person**: the many-to-many link between a person and an event, one per person and event. It carries the person's **type** in that event, the workflow,
  the current stage, the optional team (at most one per event) and the QR token. An event may have no participants at all: a stand-only event has only staff.
- **Team**: belongs to one event and groups the **participants** of its competition (solo is allowed). A team has no kind; only `participant` event persons can be in a team,
  a person of any other type, `staff` included, never is.
- **Staff** (event staff record): puts one club member on one event's staff with a **department label** (free text, e.g. "Logistics", "Design", "Sponsoring"; at most 100 characters).
  It belongs to one event, identifies the member by **Discord ID only** (no profile data, no foreign key: MCID boundary rule 2), is unique per event and Discord ID **including archived records** (an archived member cannot be added again to the same event: 409, owner decision, issue #51), is refused for a non-member
  (checked through MCID, fail closed) and is archived, never deleted. It is separate from the `staff` event person, which still goes through forms, a workflow and check-in;
  linking the two is not built yet.
- **Form**: a schema owned by this platform and mirrored as an **MCID inbound webhook** (one webhook per form). It has a **purpose** (`registration`, or `other` such as feedback), targets one workflow (required for `registration`, optional otherwise) and has its own open/closed state.
- **Submission**: one response to a form. A `registration` form creates (or reuses) the person and an event person at its workflow's intake stage. Any other form (feedback, survey) creates nobody: the submission is linked to an existing event person when its Discord ID or email matches one, and stored unlinked otherwise.
- **Access role**: a named set of **area × level** grants owned by this platform (S15). Areas are a closed list in code; levels are `none < read < write < manage`,
  each including the ones below. **Club roles** (layer 1) follow the member's Discord roles through a mapping HR edits in Settings; **event roles** (layer 2) are given
  by invitation on one event. **Executive** is built in and locked to full access.
- **Invitation**: an event staff record that carries an event role. Only club members can be invited (juries and outsiders never get access); archiving the record ends it.
- **Override**: one member's level for one area on one event, replacing what their roles give, up or down (`none` denies).
- **Audit entry**: one recorded change in the platform: who, their roles, what, on which record, when, and which fields changed (names only, never values). Append-only (S16).
  It is **not** the phase 2 activity ledger.
- **Agenda item**: a planned moment of an event (dinner, opening, stand shift) with a time, an audience and an optional quota. **Event log entry**: what actually happened,
  written by HR or by the system, optionally tagged with people, teams, departments or types (S19). Agenda and logs are HR tracking, not workflow stages.
- **Section**: a page of a form; a form's sections can route the respondent to a later section after the section or by an answer (S18).
- "Stage" only ever means a workflow step. "Phase" is used only for the delivery phases of this project (table below).

## Phases of delivery (build **phase 1 only** unless the owner says otherwise)

| Phase | Scope | Gate |
| --- | --- | --- |
| **1** | everything under "Phase 1 scope" below | one internal event end to end: forms published, submissions pulled, people reviewed, emails sent, QR check-in |
| 2 | activity ledger (outbox, batch writes to MCID, replay) and Discord ID confirmation by a reviewer | full replay reproduces the ledger with no duplicates |
| deferred | rules, triggers, actions, event results, cloned workflow-template bundles | not scheduled |

Anything outside phase 1, or not listed below, is **out of scope**: stop and ask.

**HR feedback round (owner, 7 Dec 2026, issue #133):** S15-S19 below, and the extensions of S6 and S7, were added to phase 1 after the HR meeting. They are in scope but are
**not** part of the phase 1 gate. Parked from the same round, still out of scope: **CSV import** (a general import of participants, staff and responses; the MCID-export CSV
bridge of S8 stays), **Discord server templates** (HR to be asked again whether S4 provisioning is needed at all), the **activity ledger** (phase 2, separate discussion), and the
journey redesigns of review and workflows (no scope change until designed).

## Phase 1 scope

| ID | Module | What it is |
| --- | --- | --- |
| S1 | Auth | "Login with Micro Club" (MCID SSO); no user table, no participant accounts; **dashboard access** is itself authorised: a member who signs in but holds no access is refused a session, and each dashboard area needs its own access (a check-in volunteer cannot open responses). Access was MCID's permission check; S15 replaces it with access rules owned here |
| S2 | Events | create/edit/archive: name, dates, location, description; a new event is seeded with the default workflows of the built-in person types (S11) |
| S3 | ~~Event phases~~ | removed (owner request, 27 Nov 2026); the id is retired and not reused |
| S4 | Discord | optional per event: `discord_guild_id` (a human created and invited the bot), optional Discord scheduled event, provisioning of categories/channels/roles from a **layout template** (a stored list of channels and roles, editable by HR and executives); everything through MCID |
| S5 | Persons | the global person (matching rule above) and its **event person** link (type, workflow, stage, optional team, QR token); created by a submission **or added directly by HR**; a **headcount summary** of an event's people (total, per type, per stage, unresolved mismatches) for the event overview (owner-approved 20 Nov 2026, cadre redesign); sponsors and partners are persons too (a representative, with an optional organization); the department of a club member on an event is stored as a free-text label on the **staff record** (see Staff in the vocabulary) |
| S6 | Teams and staff | **participant teams** per event (no kind); an event person is in at most one team of its event, may be in none, and only a `participant` event person can join; an event without teams behaves as one team. **Staff records**: a club member with a department label on one event's staff (list, add, edit the department, archive); a typed team name is matched to an existing team by similarity (80% or more of its letters, case, accents and spacing ignored; names with different numbers, or that differ in one short word such as "Team A" and "Team B", never match), the team is created at submit time so the next teammate sees it, the person's record keeps what they typed, and HR can leave internal comments on a team (owner request, 27 Nov 2026). **Staff and participant teams are shown entirely apart** (owner, 7 Dec 2026): a Staff area grouped by department, separate from participant teams; departments stay a free-text label for now and become their own data later |
| S7 | Forms | several per event; each has a purpose (`registration` or `other`, e.g. feedback) and targets one workflow (required for `registration`); fields (short/long text, single/multiple choice, dropdown, email, phone, **team**; file upload **disabled** until MCID supports files); a **team** field (at most one, registration forms whose workflow is for `participant`) lists the event's teams and lets the participant name a new one, joined or created when the submission is pulled; required toggle; the **Discord ID field is mandatory** on forms whose workflow is for `staff` or `participant`; public URL; open/closed; schema mirrored as an MCID webhook; every form has its own **form URL** (`POST /v1/public/submission/submit/:slug`, fields at `GET /v1/public/form/get/:slug`) shown in the builder, and opening a form creates its MCID webhook automatically; the builder has Build (field palette, fields, properties), Preview and Settings screens; extra field types (`url`, `number`, `date`, `yes_no`) and per-field limits (text length, number and date bounds) (owner request, 27 Nov 2026); **sections and the Google Forms builder: see S18** |
| S8 | Submission intake | registrations are signed and sent to the form's MCID webhook (local outbox + retry when MCID is down), then **pulled** with a cursor, skipping known `mcid_submission_id`, on schedule and on HR request; a resubmission is a new submission |
| S9 | Responses | per event and form: table with search, filters, detail; answers only for roles with the answers-read permission |
| S10 | Review | a human decision on a submission: `accepted` / `waitlisted` / `rejected` + reason; single and bulk; HR adding a person directly is recorded as an `accepted` decision |
| S11 | Workflows | created and managed per event by HR and executives; attached to one person type; dynamic stages; "start from the default workflow of a type"; see the invariants below |
| S12 | Person types | the expandable list of type names (add, rename, archive; `staff` and `participant` are built in and locked). Rules that depend on a type: see "Rules that depend on the person type". QR and check-in apply to **every** type |
| S13 | QR and check-in | one opaque token per accepted event person (any type), bound to one event, validated server-side; scan on a phone; repeat scan flagged; invalid or wrong-event rejected; entering an `attended` stage |
| S14 | Emails | **manual**: HR previews the recipient count, then sends with a button. Every type receives an acceptance email carrying its QR code. Waitlist and rejection emails are sent by HR the same way, but never to `staff`. Queue with retries, per-recipient status, resend failures only. Templates: a **shared default** (editable by HR and executives) plus an optional **per-event override**, each optionally per person type; fixed variables, no scripting |
| S15 | Access management | this platform owns its access rules (MCID provides identity, membership and Discord roles). Access = **area × level** (`none < read < write < manage`). **Club roles** follow Discord roles automatically through a mapping HR edits; **event roles** are given by **invitation** of a club member to one event (on the staff record); **overrides** per event, member and area win over roles in both directions. Effective access = Executive → full; otherwise the higher of the club and event levels, then the override. **No role, no access.** Executive (`ADMINISTRATOR`) is built in and locked. Seeded roles: Executive, HR Lead, HR Member, Reviewer, Check-in, Department lead; HR edits them except Executive. Nobody grants above their own level. A member with only invitations sees only those events |
| S16 | Audit log | a full history of the platform: every change recorded automatically in the same transaction (actor, their roles, action, target, event, changed field names, non-personal metadata), never edited or deleted (enforced in the database); a club-wide view with filters and a history panel on each record; no answer values or personal data in entries |
| S17 | CSV export | Export on Responses (per form), People and Staff (per event): what is on screen with its filters; CSV UTF-8 with BOM; formula cells neutralised; answers need answers access; every export is an audit entry. Import is parked |
| S18 | Form sections | the builder copies **Google Forms** (cards edited in place, add toolbar, sections, preview). Sections are pages; after a section: next, go to a later section, or submit; a single choice or dropdown field can route each option to a later section (at most one per section; forward only, so no loops). Mandatory fields (Discord ID, team) stay in section 1. `required` applies only to visited sections; answers of skipped sections are dropped. MCID's flat schema marks a field required only when it is on every path. Not copied: file upload (S7 rule), collect emails / one response (need a Google sign-in), quiz mode, new field types unless HR asks |
| S19 | Agenda and event logs | each event has an **agenda** (items with a time, an audience of types, teams, departments or people, an optional quota and responsible members). At an item's time the platform prompts HR (in the platform, and as a Discord DM through MCID once it can) to **log it** or **delay** it; the log keeps planned and actual time. Per-person tracking by QR scan (the check-in token), mark-all or one by one; `received` or `missed` with a reason; a scan past the quota is logged on the person. HR adds **free notes** (author and time saved; only the author edits them). Every entry can be tagged; a person, team, staff-only or whole-event view is a filter on tags. Works for events without participants. Not workflow stages |

### Rules that depend on the person type (in code, keyed on the built-in types)

1. A `staff` event person must be a club member: checked through MCID when it is created, refused otherwise.
2. A `staff` event person receives the acceptance email only, never a waitlist or rejection email.
3. A workflow for `staff` or `participant` needs at least one `review` stage; for any other type a review stage is optional.
4. On forms whose workflow is for `staff` or `participant`, the Discord ID field is mandatory; on other forms it is present and optional.
5. Only `participant` event persons can be in a team; every other type, `staff` included, cannot be in a team.

Everything else about a type is decided by the workflow HR builds, the form HR builds and the emails HR chooses to send.

### Workflow invariants (enforced by the platform, whatever admins edit)

1. Exactly one `intake` stage per workflow, plus the review-stage rule above; a required review stage cannot be deleted.
2. No event person reaches `accepted`, `waitlisted` or `rejected` without a recorded human decision. Nothing automatic makes that move.
3. Check-in works only for event persons in an `accepted` (or later) stage, for every type.
4. A stage that holds event persons cannot be deleted until they are moved; a workflow's type cannot change once it holds event persons.
5. "Start from the default workflow" copies it; later edits to the default never change an existing workflow.

## Changes from spec v2 (owner decisions)

| Area | Spec v2 | Now |
| --- | --- | --- |
| Persons | participants only; staff are just sign-ins | global `person` reused across events, linked to events by an `event person` that carries the type; an expandable list of type names; five small type rules in code |
| Forms | one registration form per event | several, each targeting a workflow (S7) |
| Webhooks | assumed one shared webhook (decision 11) | **one per form**; MCID needs a project endpoint to create webhooks |
| Review outcome | accepted / rejected | adds `waitlisted` and a reason |
| Teams | participant teams | per-event **participant-only** teams, no kind (staff are not in teams, see the Department row) |
| Discord | always provisioned | optional, plus an optional scheduled event |
| Workflow stages | phase 3, customisable | workflows with dynamic stages now (S11), **without** rules, triggers, actions |
| Event timeline | none | none: the event phase attribute (S3) was removed; stages (S11) carry a person's progress |
| Email | acceptance only; none for rejected | manual acceptance for every type (with QR); waitlist and rejection sent by HR, never to staff |
| Discord ID | optional claim, reviewer confirms (F12) | mandatory on staff and participant forms, stored as typed; confirmation moves to phase 2 with the ledger |
| Team on registration | HR assigns teams by hand | a **team** form field: the participant joins one of the event's teams or names a new one, case ignored; no size limit; an archived team is never joined (owner decision, 20 Nov 2026) |
| Department | not modelled | a free-text department label on the event **staff record** (S5, S6); not derived from MCID roles. Reverses the earlier "never stored" decision (design change of 4 Nov 2026) |
| Team acceptance-email rule (F8 assumption) | open | obsolete: emails are manual, per person |
| Permissions | event permissions defined in MCID | access rules owned by this platform (S15); MCID provides identity, membership and Discord roles (owner, 7 Dec 2026) |
| History | none | an audit log of every change (S16), distinct from the phase 2 ledger |
| Event-day tracking | none | agenda and event logs (S19) |
| Form pages | single page | sections and answer-based routing, Google Forms builder (S18) |

## Roles and permissions

**Target (S15, owner decision 7 Dec 2026):** this platform owns its access rules. MCID answers who the member is, whether they are a club member and which Discord roles they
hold; the platform turns that into access through its roles, Discord role mappings, invitations and overrides (see S15). It stores **no users**: a member stays a Discord ID,
their Discord roles are read live from MCID and never stored; only the mappings, roles, invitations and overrides are. Areas: `events`, `people`, `answers`, `review`, `forms`,
`workflows`, `emails`, `checkin`, `logs`, `teams`, `access`, `audit`, `settings` (closed list in `packages/contracts`). Adding an area is an owner decision.

**Until S15 ships**, routes keep MCID's permission names: `events.create`, `events.responses.read`, `events.email.send`, `events.review`, `events.checkin`,
`events.templates.manage`; `ADMINISTRATOR` counts as all of them. HR **and** executives edit email templates, layout templates, the person-type list and workflows.
Writing staff records (add, edit, archive) needs `events.create` (owner decision, issue #51); reading needs any dashboard permission. No new MCID permission names are added:
new capabilities wait for S15 areas.

## Boundaries with MCID (three rules; rule 1 amended 7 Dec 2026)

1. **One owner per fact.** MCID owns sign-in, member profile, membership, **Discord roles**, Discord actions, the activity ledger. The Event Platform owns
   events, forms, submissions, persons, event persons, teams, workflows, review decisions, QR tokens, check-in, email, and **its own access rules** (roles, grants,
   Discord role mappings, invitations, overrides), the audit log, the agenda and event logs.
2. **Reference, never copy.** A member is a Discord ID only, with **no foreign key**. Membership and Discord roles are read from MCID, never stored (a mapping stores a
   Discord role **id**, a reference, not the member's roles).
   Deliberate copies: raw submissions that pass through the webhook (and the ledger in phase 2).
3. **Dependencies point one way**: Event Platform -> MCID. No Discord bot token here; Discord actions go through MCID.

MCID work this scope needs (not ours to build, ours to call): submission read endpoint (contract 7), project endpoint to create/edit inbound webhooks
(the signing secret is shown once: store it encrypted, never log it), Discord scheduled event and provisioning endpoints. Interim bridge for intake:
CSV import by HR. For S15 and S19: list a server's Discord roles (to verify), and **send a Discord DM to a member** for a project (not built in MCID yet;
until it exists, agenda prompts are in-platform only).

## Data model (own database, phase 1)

Event, Form, Field, Submission, IngestCursor, Answer, PersonType (names only), Person, EventPerson, Team, EventStaff, Workflow, Stage, ReviewDecision,
DiscordLayoutTemplate, EmailTemplate (default and per-event override), EmailSend (recipient, status), Outbox (registrations waiting for MCID).
HR feedback round: AccessRole, AccessRoleGrant, AccessDiscordRoleMapping, AccessOverride, an event role on EventStaff (S15); AuditEntry (S16); FormSection (S18);
AgendaItem, AgendaMark, EventLogEntry, EventLogTag, Notification, NotificationOutbox (S19). AuditEntry is **not** the phase 2 ledger.
The QR token and check-in time live on the event person. Phase 1 needs the subset its modules use; **do not create phase 2 or deferred tables** (ledger, rules, results).
A global person keeps non-members' data across events: decision #9 (retention, deletion, consent) must cover it before the first public event, and now also the audit log
and the event logs.

## Non-functional and failure behaviour (from the PDF, unchanged)

QR payload opaque, never containing personal data; check-in works on a phone and tolerates poor connectivity; emails go through a queue with retries and
per-recipient status; answers readable only with the answers-read permission; submission pulls are idempotent. If MCID is down: registrations wait in the
local outbox, new sign-ins fail, review and template actions fail **closed**, check-in keeps working (validates against our DB). Email provider fails -> retries, resend failures only.

## Open decisions (not yours to settle: ask)

#2 email provider (Gmail API expected: keep it behind an interface), #5 offline check-in, #9 retention/deletion/consent text (before the first public event, now also
covering the global person), #13 HR access when MCID is down. Also open: the seed content of the
default workflows; permission names for new capabilities (person types, workflows) until S15 replaces them. From the HR round: whether an invitation gives access at once or
after the member accepts (default: at once), whether club-wide overrides are needed, whether Executive also matches a named Discord role, who receives agenda prompts
(default: the item's responsible members, else everyone with logs write access), and whether a future CSV import of responses enters the workflow. (Decision #11 is closed: one webhook per form. Decision #12 is deferred with the rules engine.)
