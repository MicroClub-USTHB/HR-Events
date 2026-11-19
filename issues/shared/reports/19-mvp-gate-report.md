# Phase 1 MVP Gate Report: One Internal Event Runs End to End

- **Status:** automated rehearsal passing; the manual run with real accounts and the owner's go or no-go are **pending**.
- **Target issue:** [#34](https://github.com/MicroClub-USTHB/HR-Events/issues/34) (`issues/shared/19-mvp-gate.md`)
- **Automated rehearsal:** `apps/api/test-int/gate/mvp-gate.int.spec.ts`, run by `pnpm test:int` against PostgreSQL and the fake MCID
- **Operations runbook:** [guides/backend/deployment-and-operations.md](../../../guides/backend/deployment-and-operations.md)

The automated rehearsal drives the real API (every module, real PostgreSQL in its own `mvp_gate` schema) through one
event, with MCID replaced by `FakeMcidServer` and sessions signed by the test. It does **not** replace the run the
issue asks for: real MCID sign-in, real accounts, phones, the web app, logs and the web bundle.

---

## 1. Functional requirements (issue section 3)

| # | Requirement | Automated rehearsal | Still to do in the manual run |
| --- | --- | --- | --- |
| 1 | Sign-in; a member with no event role is refused | 401 without a session, 403 with no permission, 403 for a check-in-only member on every other protected endpoint tested | Real Login with Micro Club (the suite forges the session cookie) |
| 2 | Event, phase, teams, staff, workflows | Phase, event, participant team, event staff record, participant and staff workflows | |
| 3 | Registration form and staff application form, opened, public submissions | Registration and staff application forms built, synced, opened, submitted publicly (202) | |
| 4 | Submissions pulled with the right people, event persons and intake stages | Pull creates the person and event person at the intake stage; a second pull adds nothing | Real MCID |
| 5 | Decisions (accepted, waitlisted, rejected with reasons); a direct guest | Accepted, waitlisted and rejected with reasons; guest added directly | |
| 6 | Acceptance, waitlist and rejection emails; every accepted person gets a QR | Acceptance, waitlist and rejection sends (202), worker run, one QR each for accepted participant and guest, 0 QR for waitlisted/rejected; second send queues 0 | A real provider (#2) |
| 7 | Phone check-in; repeat flagged; invalid rejected | Scan checks in; repeat returns `already_checked_in`; unknown token 404 | Real phones |
| 8 | Feedback form linked to event persons | Feedback form opened, submitted, pulled and linked to the attendee's event person | |
| 9 | MCID outage | Registration accepted (202) and pulled after recovery; review 503; check-in with a cached grant 200 | Real MCID switched off |
| 10 | No secret or personal data in logs or web bundle | Error envelope and QR token contain no secret or personal data | **Logs and the web bundle after the run** |

## 2. Endpoints exercised

| Endpoint | Permission | Result in the rehearsal |
| --- | --- | --- |
| `GET /v1/staff/auth/me` | session | 200 |
| `GET /v1/staff/event/list` | any dashboard permission | 401 without session, 403 without permission |
| `POST /v1/staff/event-phase/create`, `/event/create`, `/team/create`, `/staff/create`, `/workflow/create` | `events.create` | 201; 403 for check-in only (phase, event) |
| `GET /v1/staff/person-type/list`, `/workflow/get/:id`, `/person/list` | dashboard | 200 |
| `POST /v1/staff/form/create`, `/form/field/create`, `/form/sync-webhook/:id`, `/form/open/:id` | `events.create` | 201 / 200; 403 for check-in only (create) |
| `GET /v1/public/form/get/:slug` | public | 200 |
| `POST /v1/public/submission/submit/:slug` | public | 202, also during the MCID outage |
| `GET /v1/staff/submission/status/:formId` | `events.create` | 200 |
| `POST /v1/staff/submission/pull/:formId` | `events.create` | 200 / 201; 403 for check-in only |
| `GET /v1/staff/submission/list` | `events.responses.read` | 200; 403 for check-in only |
| `POST /v1/staff/review/decide` | `events.review` | 200; 503 during the outage; 403 for check-in only |
| `POST /v1/staff/review/add-directly` | `events.create` | 201; 403 for check-in only |
| `POST /v1/staff/email/preview`, `/email/send` | `events.email.send` | 201 / 202; 403 for check-in only |
| `POST /v1/staff/checkin/scan` | `events.checkin` | 200, 404 for an unknown token, 200 during the outage with a cached grant |

The rest of the endpoints guide and the role matrix (executive, HR, reviewer, volunteer) are for the manual run.

## 3. Idempotency (pull, send, scan twice)

After the run there is one person per email (6 persons), six event persons for the event, four registration submissions,
one staff submission, three emails (accepted, waitlisted, rejected) and one arrival for the attendee (section 13 of the suite).

## 4. Known limits and open decisions

- QR tokens are random 32-byte base64url strings with no personal data.
- Open before the first public event: #2 email provider, #5 offline check-in, #9 retention/deletion/consent, #13 HR
  access when MCID is down ([runbook section 4](../../../guides/backend/deployment-and-operations.md#4-open-decisions-before-the-first-public-event)).

## 5. Go or no-go

**Pending.** The owner records it in issue #34 after the manual run.
