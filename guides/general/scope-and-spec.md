# Scope and specification

Source of truth: `docs/Event Platform Specification v2.pdf` (read-only; 22 pages; Oct 21 2026). This file is a
**working summary** so agents can decide scope quickly. When it and the PDF disagree, the PDF wins and this file is
a bug to report. Never edit `docs/`.

## What the product is

The **staff-only** tool HR uses to run a club event from registration to check-in, built on top of **MCID** (the club's
identity service). Participants never have accounts; the public form is their only surface. This repo is the Event
Platform: a separate application with its own database, calling MCID (never the reverse).

## Phases (build **phase 1 only** unless the owner says otherwise)

| Phase | Scope | Gate |
| --- | --- | --- |
| **1 MVP event** | F1-F12 and F18 on the default template; MCID project registration, sign-in, permissions, Discord actions, submission read endpoint; webhook bridge for ledger facts | one internal event end to end incl. check-in |
| 2 Member ledger | F13 (outbox, batch writes to MCID, replay) | full replay reproduces the ledger with no duplicates |
| 3 Custom workflow | F14-F17 (stage editor, rules, templates, event results) | a second event from a cloned template, no code change |

Anything from phase 2/3, or with no spec ID, is **out of scope**: stop and ask.

## Phase 1 modules

| ID | Module | Requirement (short) |
| --- | --- | --- |
| F1 | Events | HR creates/edits/archives events: name, dates, location, description, team-based flag; copies the chosen template at creation |
| F2 | Discord provisioning | on creation ask **MCID** to create category, channels, roles in an existing events server; store the invite link; a human creates the server once |
| F3 | Form builder | add/edit/reorder/delete fields: short text, long text, single choice, multiple choice, dropdown, email, phone, file upload (**disabled** until MCID supports files), required toggle, team selection; built on `@mcid/form-schema` |
| F4 | Form publishing | unique public URL per form; registration can be opened/closed |
| F5 | Responses dashboard | table with search, filters, per-response detail; answers visible only with `events.responses.read` |
| F6 | Team grouping | team events group responses by team |
| F7 | Review | human decision per application/team/participant: who, when, outcome, optional note; single and bulk |
| F8 | Acceptance email | HR previews recipient count, sends manually; QR in each email; per-recipient status; resend failures; team events send once every application is decided (assumption, needs confirmation) |
| F9 | QR code | one opaque, non-guessable token per accepted participant, bound to one event, validated server-side |
| F10 | Check-in | staff scan in a phone browser; show details + timestamp; repeat scan flagged; invalid/wrong-event rejected |
| F11 | Auth | "Login with Micro Club" (MCID SSO), permissions from MCID's permission check, no participant accounts, no user table |
| F12 | Member linking | optional Discord ID typed by the participant is a **claim**, checked against MCID on ingestion, confirmed by a reviewer before it counts; email never creates a link |
| F18 | Submission intake | registrations go to an MCID inbound webhook; the platform **pulls** new submissions (cursor, skip known `mcid_submission_id`), on schedule and on HR request; a resubmission is a new submission |

## Roles and permissions (defined in MCID, assigned to Discord roles)

| Role | May | Permission |
| --- | --- | --- |
| Executive | edit templates and default template, everything HR can | `events.templates.manage` |
| HR | create/edit events, build forms, read responses, trigger emails, adjust a workflow for one event | `events.create`, `events.responses.read`, `events.email.send` |
| Reviewer | record accept/reject, confirm/change member link | `events.review` |
| Staff | scan QR codes and see the checked-in participant; **cannot read answers** | `events.checkin` |
| Participant | fill the public form, receive an email, no account | none |

## Boundaries with MCID (three rules)

1. **One owner per fact.** MCID owns sign-in, permissions, member profile, membership, Discord actions, the activity
   ledger. The Event Platform owns events, forms, responses, participants, teams, review decisions, workflow, QR tokens,
   check-in, email.
2. **Reference, never copy.** A member is a Discord ID only, with **no foreign key**. Membership is read live from MCID
   (`isClubMember`), never stored. Deliberate copies: the ledger, the one-way projection, raw submissions through the webhook.
3. **Dependencies point one way**: Event Platform -> MCID. No Discord bot token here; Discord actions go through MCID.

MCID contracts used: (1) sign-in `/auth/sso/authorize` + one-time code exchange; (2) permission check
`POST /permissions/check` and `check-batch`; (3) member lookup `GET /servers/:serverId/members/:discordId`; (4) Discord actions
(partly new endpoints); (5) `@mcid/form-schema`; (6) member activity ledger (new, phase 2); (7) submission intake: send exists,
**read endpoint is new** (MVP blocker; interim bridge = CSV import by HR).

## Data model (own database)

Event, Template, Stage, Rule/RuleRun, Form/Field, Team, Participant (`event_id`, `email` unique per event, `discord_id_claimed`,
`discord_id`, `stage_id`, `qr_token`, `checked_in_at`), Application, Response/Answer, ReviewDecision, EmailLog (unique key per
participant+rule+stage), Outbox (`idempotency_key`, `status`, `attempts`), Submission/IngestCursor (`mcid_submission_id` unique).
Phase 1 needs the subset its modules use; **do not create phase 2/3 tables**.

## Workflow model (phase 3, background only)

Stage kinds: intake, review, accepted, rejected, checkpoint, attended. Default template: intake -> review -> accepted|rejected -> attended on scan.
Invariants: exactly one intake and at least one review (not deletable); **no acceptance/rejection without a recorded human decision**
(rules cannot make that move); check-in only for accepted participants; team review is per application; a stage holding participants is not deletable.

## Non-functional and failure behaviour

QR payload opaque; check-in works on a phone and tolerates poor connectivity; emails go through a queue with retries and
per-recipient status; answers readable only with `events.responses.read`; every ledger write, Discord action and submission pull
is idempotent. If MCID is down: registrations wait in a local outbox, new sign-ins fail, review/template actions fail **closed**,
check-in keeps working (validates against our DB, signed-in staff keep working). Email provider fails -> retries + resend failures only.

## Open decisions (not yours to settle: ask)

#2 email provider (Gmail API expected), #5 offline check-in, #9 retention/deletion/consent text (before first public event),
**#11 one shared webhook vs one per event (blocks the MVP build)**, #12 workflow engine build vs adopt, #13 HR access when MCID is down.
Also unconfirmed: team acceptance-email rule (F8 assumption).
