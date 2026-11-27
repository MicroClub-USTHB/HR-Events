# Scope and specification

Two sources, with a fixed order:

1. **This file** holds the **owner-approved scope** (decided with the owner on 23 Oct 2026). Where it differs from the PDF, this file wins.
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
- "Stage" only ever means a workflow step. "Phase" is used only for the delivery phases of this project (table below).

## Phases of delivery (build **phase 1 only** unless the owner says otherwise)

| Phase | Scope | Gate |
| --- | --- | --- |
| **1** | everything under "Phase 1 scope" below | one internal event end to end: forms published, submissions pulled, people reviewed, emails sent, QR check-in |
| 2 | activity ledger (outbox, batch writes to MCID, replay) and Discord ID confirmation by a reviewer | full replay reproduces the ledger with no duplicates |
| deferred | rules, triggers, actions, event results, cloned workflow-template bundles | not scheduled |

Anything outside phase 1, or not listed below, is **out of scope**: stop and ask.

## Phase 1 scope

| ID | Module | What it is |
| --- | --- | --- |
| S1 | Auth | "Login with Micro Club" (MCID SSO) and MCID's permission check; no user table, no participant accounts; **dashboard access** is itself authorised: a member who signs in but holds none of the event permissions is refused a session, and each dashboard area needs its own permission (a check-in volunteer cannot open responses) |
| S2 | Events | create/edit/archive: name, dates, location, description; a new event is seeded with the default workflows of the built-in person types (S11) |
| S3 | ~~Event phases~~ | removed (owner request, 27 Nov 2026); the id is retired and not reused |
| S4 | Discord | optional per event: `discord_guild_id` (a human created and invited the bot), optional Discord scheduled event, provisioning of categories/channels/roles from a **layout template** (a stored list of channels and roles, editable by HR and executives); everything through MCID |
| S5 | Persons | the global person (matching rule above) and its **event person** link (type, workflow, stage, optional team, QR token); created by a submission **or added directly by HR**; a **headcount summary** of an event's people (total, per type, per stage, unresolved mismatches) for the event overview (owner-approved 20 Nov 2026, cadre redesign); sponsors and partners are persons too (a representative, with an optional organization); the department of a club member on an event is stored as a free-text label on the **staff record** (see Staff in the vocabulary) |
| S6 | Teams and staff | **participant teams** per event (no kind); an event person is in at most one team of its event, may be in none, and only a `participant` event person can join; an event without teams behaves as one team. **Staff records**: a club member with a department label on one event's staff (list, add, edit the department, archive); a typed team name is matched to an existing team by similarity (80% or more of its letters, case, accents and spacing ignored; names with different numbers, or that differ in one short word such as "Team A" and "Team B", never match), the team is created at submit time so the next teammate sees it, the person's record keeps what they typed, and HR can leave internal comments on a team (owner request, 27 Nov 2026) |
| S7 | Forms | several per event; each has a purpose (`registration` or `other`, e.g. feedback) and targets one workflow (required for `registration`); fields (short/long text, single/multiple choice, dropdown, email, phone, **team**; file upload **disabled** until MCID supports files); a **team** field (at most one, registration forms whose workflow is for `participant`) lists the event's teams and lets the participant name a new one, joined or created when the submission is pulled; required toggle; the **Discord ID field is mandatory** on forms whose workflow is for `staff` or `participant`; public URL; open/closed; schema mirrored as an MCID webhook; every form has its own **form URL** (`POST /v1/public/submission/submit/:slug`, fields at `GET /v1/public/form/get/:slug`) shown in the builder, and opening a form creates its MCID webhook automatically; the builder has Build (field palette, fields, properties), Preview and Settings screens; extra field types (`url`, `number`, `date`, `yes_no`) and per-field limits (text length, number and date bounds) (owner request, 27 Nov 2026) |
| S8 | Submission intake | registrations are signed and sent to the form's MCID webhook (local outbox + retry when MCID is down), then **pulled** with a cursor, skipping known `mcid_submission_id`, on schedule and on HR request; a resubmission is a new submission |
| S9 | Responses | per event and form: table with search, filters, detail; answers only for roles with the answers-read permission |
| S10 | Review | a human decision on a submission: `accepted` / `waitlisted` / `rejected` + reason; single and bulk; HR adding a person directly is recorded as an `accepted` decision |
| S11 | Workflows | created and managed per event by HR and executives; attached to one person type; dynamic stages; "start from the default workflow of a type"; see the invariants below |
| S12 | Person types | the expandable list of type names (add, rename, archive; `staff` and `participant` are built in and locked). Rules that depend on a type: see "Rules that depend on the person type". QR and check-in apply to **every** type |
| S13 | QR and check-in | one opaque token per accepted event person (any type), bound to one event, validated server-side; scan on a phone; repeat scan flagged; invalid or wrong-event rejected; entering an `attended` stage |
| S14 | Emails | **manual**: HR previews the recipient count, then sends with a button. Every type receives an acceptance email carrying its QR code. Waitlist and rejection emails are sent by HR the same way, but never to `staff`. Queue with retries, per-recipient status, resend failures only. Templates: a **shared default** (editable by HR and executives) plus an optional **per-event override**, each optionally per person type; fixed variables, no scripting. Owner request (27 Nov 2026): the body may use a small markup (headings, bold, italic, links, bullet lists, button links, dividers; parsed by `@hr-event/contracts` `email-markup`, never raw HTML) and is mailed inside a branded layout; every save keeps a **version** (history, diff against the text in the editor, restore); the editor warns before discarding changes and the preview shows a sample person, desktop and phone widths |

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

## Roles and permissions (defined in MCID)

HR and executives are resolved from MCID's answer about the signed-in member; this repo stores no users or roles. Existing names from the spec:
`events.create`, `events.responses.read`, `events.email.send`, `events.review`, `events.checkin`, `events.templates.manage`.
HR **and** executives edit email templates, layout templates, the person-type list and workflows. Writing staff records (add, edit, archive) needs `events.create` (owner decision, issue #51); reading needs any dashboard permission.
Permission names for other capabilities the spec does not name are **not invented here**: ask the owner, they are agreed with MCID.

## Boundaries with MCID (three rules, unchanged)

1. **One owner per fact.** MCID owns sign-in, permissions, member profile, membership, Discord actions, the activity ledger. The Event Platform owns
   events, forms, submissions, persons, event persons, teams, workflows, review decisions, QR tokens, check-in, email.
2. **Reference, never copy.** A member is a Discord ID only, with **no foreign key**. Membership and roles are read from MCID, never stored.
   Deliberate copies: raw submissions that pass through the webhook (and the ledger in phase 2).
3. **Dependencies point one way**: Event Platform -> MCID. No Discord bot token here; Discord actions go through MCID.

MCID work this scope needs (not ours to build, ours to call): submission read endpoint (contract 7), project endpoint to create/edit inbound webhooks
(the signing secret is shown once: store it encrypted, never log it), Discord scheduled event and provisioning endpoints. Interim bridge for intake:
CSV import by HR.

## Data model (own database, phase 1)

Event, Form, Field, Submission, IngestCursor, Answer, PersonType (names only), Person, EventPerson, Team, EventStaff, Workflow, Stage, ReviewDecision,
DiscordLayoutTemplate, EmailTemplate (default and per-event override), EmailSend (recipient, status), Outbox (registrations waiting for MCID).
The QR token and check-in time live on the event person. Phase 1 needs the subset its modules use; **do not create phase 2 or deferred tables** (ledger, rules, results).
A global person keeps non-members' data across events: decision #9 (retention, deletion, consent) must cover it before the first public event.

## Non-functional and failure behaviour (from the PDF, unchanged)

QR payload opaque, never containing personal data; check-in works on a phone and tolerates poor connectivity; emails go through a queue with retries and
per-recipient status; answers readable only with the answers-read permission; submission pulls are idempotent. If MCID is down: registrations wait in the
local outbox, new sign-ins fail, review and template actions fail **closed**, check-in keeps working (validates against our DB). Email provider fails -> retries, resend failures only.

## Open decisions (not yours to settle: ask)

#2 email provider (Gmail API expected: keep it behind an interface), #5 offline check-in, #9 retention/deletion/consent text (before the first public event, now also
covering the global person), #13 HR access when MCID is down. Also open: the seed content of the
default workflows; permission names for new capabilities (person types, workflows). (Decision #11 is closed: one webhook per form. Decision #12 is deferred with the rules engine.)
