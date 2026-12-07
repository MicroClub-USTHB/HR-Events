# Issues

The phase-1 project cut into issues, in build order, **separated into backend and frontend**. Each file follows the same template (context, user story, functional
requirements, user flow, frontend, backend, API contract, acceptance criteria, out of scope, dependencies, definition of Done) and is ready to paste into the issue tracker.
These files are the original plan: the issues now live on GitHub, and [GitHub Issues](https://github.com/MicroClub-USTHB/HR-Events/issues) is the source of truth.

- [`backend/`](backend): the API, rules, data and background work (`apps/api`, `packages/contracts`).
- [`frontend/`](frontend): screens and client code (`apps/web`).
- [`shared/`](shared): work that belongs to neither side alone (the MCID changes in the MCID repository, and the MVP gate).

Source documents: scope [../guides/general/scope-and-spec.md](../guides/general/scope-and-spec.md), design
[../guides/backend/module-map.md](../guides/backend/module-map.md), tables [../guides/backend/data-model.md](../guides/backend/data-model.md),
endpoints [../guides/backend/api-endpoints.md](../guides/backend/api-endpoints.md).

## How the two sides fit

- A **number identifies a feature**; most features exist twice, as `backend/NN-...` and `frontend/NN-...` with the same file name. A reference to "issue 08" inside an
  issue means that feature on the same side.
- The backend issue owns the endpoints, rules, database and the types in `packages/contracts`. The frontend issue consumes that contract. A frontend issue can start
  before its backend counterpart is merged by building against MSW handlers typed with the contract, and is not done until it works against the real API.
- The frontend never re-specifies an endpoint: section 7 of both files is the same contract.

Conventions every issue inherits (not repeated in the issues):

- Create modules and features with the generators (`new:module`, `new:feature`); read the guide for the layer you touch first.
- Backend: repository pattern, one status-code block per module, specs mirror `src/`, contracts rebuilt before the web uses them.
- Frontend: feature-based, thin routes, one axios `apiClient`, mcoli-ui components with token classes only, light and dark, accessible.
- Every staff route has a permission decorator; the server decides, the web only hides what a role cannot use.
- `pnpm check` is green; no rule or check is disabled; no secret or personal data in code, logs or the web bundle.
- Commits and PRs carry no Co-Authored-By or "generated with" lines, and nothing is committed unless the owner asks.

The nine table-backed backend modules already exist as generated skeletons (`team`, `person`, `workflow`, `form`, `submission`, `checkin`, `review`, `email`, `discord`),
so the backend issues fill them in instead of creating them. Their placeholder tables and routes are replaced by the data model in each issue.

## Backend

| # | Issue | Scope | Needs | MCID blocker |
| --- | --- | --- | --- | --- |
| 01 | [Platform foundation](backend/01-platform-foundation.md) | kit, `auth` mode | none | M4 (fake MCID until ready) |
| 02 | [Integration test infrastructure](backend/02-integration-test-infrastructure.md) | tooling | 01 | none |
| 03 | [Auth and dashboard access](backend/03-auth-and-dashboard-access.md) | S1 | 01 | M4 |
| 04 | [Events and the phase list](backend/04-events-and-phases.md) | S2, S3 | 03 | none |
| 05 | [Teams](backend/05-teams.md) | S6 | 04 | none |
| 51 | Participant-only teams and event staff with departments (GitHub issue #51, no local file) | S5, S6 | 05 | none |
| 06 | [Person type list](backend/06-person-types.md) | S12 | 04 | none |
| 07 | [Persons and event persons](backend/07-persons-and-event-persons.md) | S5 | 05, 06, 51 | none |
| 08 | [Workflows and stages](backend/08-workflows-and-stages.md) | S11 | 07 | none |
| 09 | [Form builder and publishing](backend/09-form-builder-and-publishing.md) | S7 | 08 | M2 (interim bridge exists) |
| 10 | [Public form and registration outbox](backend/10-public-form-and-registration-outbox.md) | S8 | 09 | M2 |
| 11 | [Submission pull and ingestion](backend/11-submission-pull-and-ingestion.md) | S8 | 10 | **M1** (CSV bridge exists) |
| 12 | [Responses dashboard](backend/12-responses-dashboard.md) | S9 | 11 | none |
| 13 | [QR tokens and check-in](backend/13-qr-tokens-and-checkin.md) | S13 | 08 | none |
| 14 | [Review decisions](backend/14-review-decisions.md) | S10 | 11, 13 | none |
| 15 | [Email templates](backend/15-email-templates.md) | S14 | 06 | none |
| 16 | [Sending emails](backend/16-sending-emails.md) | S14 | 14, 15 | provider decision #2 |
| 17 | [Discord link, layouts and provisioning](backend/17-discord.md) | S4 | 04 | M3 |

## Frontend

Each frontend issue needs its backend counterpart (or MSW mocks) and the earlier frontend issues it builds on.

| # | Issue | Scope | Needs (frontend) |
| --- | --- | --- | --- |
| 03 | [Auth and dashboard access](frontend/03-auth-and-dashboard-access.md) | S1 | none |
| 04 | [Events and the phase list](frontend/04-events-and-phases.md) | S2, S3 | 03 |
| 05 | [Teams](frontend/05-teams.md) | S6 | 04 |
| 06 | [Person type list](frontend/06-person-types.md) | S12 | 04 |
| 07 | [Persons and event persons](frontend/07-persons-and-event-persons.md) | S5 | 05, 06 |
| 08 | [Workflows and stages](frontend/08-workflows-and-stages.md) | S11 | 07 |
| 09 | [Form builder and publishing](frontend/09-form-builder-and-publishing.md) | S7 | 08 |
| 10 | [Public form](frontend/10-public-form-and-registration-outbox.md) | S8 | 09 |
| 11 | [Submission pull status](frontend/11-submission-pull-and-ingestion.md) | S8 | 10 |
| 12 | [Responses dashboard](frontend/12-responses-dashboard.md) | S9 | 11 |
| 13 | [Check-in and QR](frontend/13-qr-tokens-and-checkin.md) | S13 | 07 |
| 14 | [Review decisions](frontend/14-review-decisions.md) | S10 | 11, 13 |
| 15 | [Email templates](frontend/15-email-templates.md) | S14 | 06 |
| 16 | [Sending emails](frontend/16-sending-emails.md) | S14 | 14, 15 |
| 17 | [Discord](frontend/17-discord.md) | S4 | 04 |
| design | [Cadre UI migration](frontend/cadre-ui-migration.md) | brand | 03-17 (restyles their screens) |

## Shared

| # | Issue | Scope | Notes |
| --- | --- | --- | --- |
| 18 | [MCID changes (tracking issue, MCID repository)](shared/18-mcid-changes.md) | M1-M4 | built in MCID (EP-01 to EP-13); per-environment setup left, see [config-env](../guides/backend/config-env.md#connecting-to-a-real-mcid) |
| 19 | [MVP gate: one event end to end](shared/19-mvp-gate.md) | all | needs backend 01-16 and frontend 03-16 |

Issues 04 to 08, 13 and 15 can overlap on each side once their dependencies are in. Issue 17 is last and is not an MVP blocker.

## HR feedback round (Dec 2026)

Decided after the HR meeting of December 2026; design and reasons in `design/decisions/2026-12-07-hr-meeting-decisions.md`. Every issue carries the label `hr-feedback`
and is **blocked by 20** until the owner adds its scope ID to the scope guide.

| # | GitHub | Issue | Side | Scope | Blocked by | Blocks |
| --- | --- | --- | --- | --- | --- | --- |
| 20 | #133 || [Scope update for the HR feedback round](shared/20-scope-update-hr-feedback.md) | owner | all | none | 21-26 |
| 21 | #135, #136 || Access management and invitations: [backend](backend/21-access-management-and-invitations.md), [frontend](frontend/21-access-management-and-invitations.md) | both | S15 | 20 | 22-26 |
| 22 | #137, #138 || Audit log: [backend](backend/22-audit-log.md), [frontend](frontend/22-audit-log.md) | both | S16 | 20, 21 | 23, 24, 25 |
| 23 | #139, #140 || CSV export: [backend](backend/23-csv-export.md), [frontend](frontend/23-csv-export.md) | both | S17 | 20, 21, 22 (Staff export: 26) | none |
| 24 | #141, #142 || Form sections, Google Forms builder: [backend](backend/24-form-sections-and-conditional-sections.md), [frontend](frontend/24-form-sections-and-conditional-sections.md) | both | S7, S18 | 20, 21, 22 | none |
| 25 | #143, #144 || Agenda and event logs: [backend](backend/25-agenda-and-event-logs.md), [frontend](frontend/25-agenda-and-event-logs.md) | both | S19 | 20, 21, 22; DMs: 27 | none |
| 26 | #145 || [Staff area, separate from participant teams](frontend/26-staff-area-separate-from-teams.md) | frontend | S6 | 20 (role column: 21) | 23 (Staff export) |
| 27 | #146 || [MCID: Discord DMs for projects](shared/27-mcid-direct-messages.md) | MCID | none | none | 25 (DMs only) |

Parked, no issue yet: CSV import (proposal in the decision record, section 5.3), Discord templates (ask HR again), activity ledger, and the journey redesigns of review and workflows.
