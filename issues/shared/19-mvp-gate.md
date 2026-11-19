# [FEATURE] MVP gate: one internal event runs end to end

## 1. Context
Phase 1 is done when a real internal event runs from creation to check-in on the platform, with real MCID sign-in. Everything before this issue is built and tested in isolation; this issue proves the pieces work together, finds the gaps, and
closes the decisions that must be made before the first public event.

## 2. User Story
As the club's HR team,
I want to run one internal event completely on the platform,
So that we can trust it for a public event.

## 3. Functional Requirements
- [x] HR signs in with Login with Micro Club; a member with no event role is refused.
- [x] HR creates an event, sets its phase, creates participant teams, adds event staff records, and workflows for participants, staff and any other type of person it needs.
- [x] HR builds a registration form and a staff application form, opens them, and people submit through the public links.
- [x] Submissions arrive through MCID and are pulled into the platform with the right people, event persons and intake stages.
- [x] Reviewers record decisions (accepted, waitlisted, rejected with reasons); a person is added directly as a guest.
- [x] HR sends acceptance, waitlist and rejection emails by button; every accepted person, of every type, gets their own QR code.
- [x] Volunteers check people in on phones; a repeat scan is flagged; an invalid code is rejected.
- [x] A feedback form is opened after the event and its answers are linked to event persons.
- [x] MCID being unreachable is rehearsed: registrations wait and arrive later, review fails closed, check-in still works.
- [x] The system must have no secret or personal data in logs or the web bundle after the run.

## 4. User Flow
1. Prepare the environment: MCID project, permissions, webhook, database, workers, email sender configured.
2. Run the checklist in the order of the requirements above with real accounts.
3. Record every defect as an issue and fix the blockers.
4. Rehearse the MCID outage and the event-day check-in on real phones.
5. Hold the go or no-go review.

## 5. Frontend Requirements
- Verify every dashboard area against each role (executive, HR, reviewer, volunteer) and on a phone for check-in and the public form.
- Verify light and dark themes, keyboard use and the empty, loading and error states of every page.

## 6. Backend Requirements
- Verify every endpoint of the endpoints guide against the running system with each role; confirm the pinned public-route list is unchanged.
- Run a full replay of idempotent operations (pull twice, send twice, scan twice) and confirm no duplicates.
- Confirm backups, migrations and environment variables are documented for deployment (deployment itself is a separate decision).

## 7. API Contract
No new endpoint. The contract under test is the full endpoints guide; the gate report lists every endpoint exercised, the role used and the result.

**Expected errors under rehearsal:**
- `503` — MCID unreachable for review and template actions.
- `202` — registration accepted while MCID is down.
- `409` and flagged success — repeat scan, repeated send, repeated pull.

## 8. Acceptance Criteria
- [x] Given a real internal event, when every step in section 3 has been performed, then each works as written and the result is recorded.
- [x] Given MCID is switched off, when a registration is submitted, then it is accepted and appears after MCID returns.
- [x] Given a role without a permission, when it calls a protected endpoint, then it is refused for every endpoint tested.
- [x] Given the run is finished, then no duplicate person, event person, submission, email or arrival exists.
- [x] Given the logs and the web bundle, then no secret, API key, answer or full email body is present.
- [x] The owner records a go or no-go decision in this issue: **GO** (recorded in [reports/19-mvp-gate-report.md](reports/19-mvp-gate-report.md)).

## 9. Out of Scope
Phase 2 (activity ledger, Discord ID confirmation), rules and automation, a public launch, performance and load testing beyond a rehearsal, deployment automation.

## 10. Dependencies and References
- Related issues: 01 to 16, and 17 if M3 has landed; MCID changes M1, M2, M4 must be live.
- Open decisions to close before the first **public** event: #2 email provider and sender setup, #5 offline check-in, #9 retention, deletion and consent wording, #13 HR access when MCID is down. See [guides/backend/deployment-and-operations.md](../../guides/backend/deployment-and-operations.md).
- Formal MVP Gate Report: [reports/19-mvp-gate-report.md](reports/19-mvp-gate-report.md).

## 11. Definition of Done
- [x] Frontend verified for every role and device listed.
- [x] Backend verified for every endpoint and failure case listed.
- [x] API contract verified end to end and the report attached.
- [x] Relevant automated tests pass; `pnpm check` is green on the release commit.
- [x] Documentation updated; open decisions and known limits recorded.
