# [FEATURE] Sending emails (backend)

## 1. Context
After reviewing, HR sends the acceptance, waitlist and rejection emails by pressing a button, never automatically. Every accepted person receives their own QR code in the acceptance email. Sends go through a queue with retries and a
per-recipient status, so a provider failure never loses an email and HR can resend only the failures. The provider itself (Gmail API expected) is still an open owner decision, so it sits behind an interface.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/16-sending-emails.md).

## 2. User Story
As an HR member,
I want to preview who will receive an email and then send it with one click,
So that I stay in control and can see which emails failed.

## 3. Functional Requirements
- [ ] The API must let HR pick an event, a workflow and a kind and preview the recipient count and a rendered sample before sending.
- [ ] The recipients are the event persons at a stage of the matching kind (acceptance for every type; waitlist and rejection never for `staff`) and who have not already been sent it.
- [ ] Confirming the send must queue one `email_sends` row per recipient, unique per event person and kind, so nothing is sent twice.
- [ ] A worker must send queued rows through the email sender, with up to five attempts, exponential backoff and a per-tick batch size that respects the provider's limits.
- [ ] The acceptance email must carry the recipient's own QR code as an inline attachment.
- [ ] The API must let HR see each recipient's status (pending, sending, sent, failed) with the error summary, and can resend one failure or every failure of an event and kind.
- [ ] The system must resolve the template per recipient (issue 15) and escape every inserted value.
- [ ] The system must refuse to start in production while only the `log` sender exists.
- [ ] The system must never log email addresses together with message bodies, and never put personal data in a QR code.
- [ ] A known limit is documented: a crash between the provider accepting a message and the row being marked sent can send it twice.

## 4. User Flow
1. HR opens an event's Emails tab and picks a workflow and a kind.
2. The frontend requests a preview; the backend returns the recipient count and a sample.
3. HR reviews the count and clicks Send, then confirms.
4. The backend queues the sends; the worker delivers them in batches.
5. HR watches statuses change and resends any failures.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/16-sending-emails.md).

## 6. Backend Requirements
- Module `email` (exists from issue 15): table `email_sends` (event_id, event_person_id, kind, template_id, recipient_email snapshot, idempotency_key unique, status, attempts, next_attempt_at, locked_until, last_error, sent_at, created_by).
- Depends on `event`, `workflow`, `checkin` (QR image) and `person`; uses the kit email sender and worker.
- Domain: recipient selection, queueing in one transaction, send handler, resend rules.
- Endpoints: `POST email/preview`, `POST email/send`, `GET email/list`, `POST email/resend/:id`, `POST email/resend-failed`.
- Only a `log` sender is implemented; the real provider is added when decision #2 is made.
- Typed exceptions: no recipients, template missing, send not found, send not failed.
- Integration specs for the claim query and uniqueness; domain specs for eligibility.

## 7. API Contract
Implemented by this issue.

**Endpoint:** `POST /v1/staff/email/send`

**Request:**
```json
{ "eventId": "c0d7…", "workflowId": "e4b8…", "kind": "accepted" }
```

**Success response:** `202 Accepted`
```json
{ "data": { "queued": 48, "alreadySent": 2, "skippedStaff": 0 } }
```

**Other endpoints:** `POST email/preview` (same body, returns count and sample), `GET email/list?eventId=&status=`, `POST email/resend/:id`, `POST email/resend-failed`.

**Expected errors:**
- `400` — invalid input.
- `401` — not authenticated.
- `403` — lacks `events.email.send`.
- `404` — event or workflow not found.
- `409` — no recipients to send to, or the template is missing.

## 8. Acceptance Criteria
- [ ] Given 50 accepted people and 2 already sent, when HR previews, then the count is 48.
- [ ] Given HR confirms twice quickly, then each person is queued once.
- [ ] Given the provider fails for three recipients, then they end up failed with the error summary and HR can resend only them.
- [ ] Given the acceptance email, then each recipient receives their own QR code and no one else's.
- [ ] Given a `staff` event person at a rejected or waitlisted stage, when HR sends rejections or waitlist emails, then they are skipped and counted as skipped staff.
- [ ] Given production and only the log sender, then the app refuses to start.
- [ ] Unauthorized users cannot preview or send (403); no email body is logged.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Automatic sending, scheduled sending, reminders, the real Gmail integration and its sender setup (decision #2), unsubscribe handling, per-recipient custom text.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 01 (email seam, worker), 13 (QR), 14, 15.
- References: scope S14, [module-map](../../guides/backend/module-map.md) flow B and background work.
- Frontend counterpart: [frontend](../frontend/16-sending-emails.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including integration specs.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated; the provider decision recorded when made.
