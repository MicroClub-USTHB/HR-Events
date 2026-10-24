# [FEATURE] Sending emails (frontend)

## 1. Context
After reviewing, HR sends the acceptance, waitlist and rejection emails by pressing a button, never automatically. Every accepted person receives their own QR code in the acceptance email. Sends go through a queue with retries and a
per-recipient status, so a provider failure never loses an email and HR can resend only the failures. The provider itself (Gmail API expected) is still an open owner decision, so it sits behind an interface.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/16-sending-emails.md).

## 2. User Story
As an HR member,
I want to preview who will receive an email and then send it with one click,
So that I stay in control and can see which emails failed.

## 3. Functional Requirements
- [ ] The UI must let HR pick an event, a workflow and a kind and preview the recipient count and a rendered sample before sending.
- [ ] The UI must let HR see each recipient's status (pending, sending, sent, failed) with the error summary, and can resend one failure or every failure of an event and kind.

## 4. User Flow
1. HR opens an event's Emails tab and picks a workflow and a kind.
2. The frontend requests a preview; the backend returns the recipient count and a sample.
3. HR reviews the count and clicks Send, then confirms.
4. The backend queues the sends; the worker delivers them in batches.
5. HR watches statuses change and resends any failures.

## 5. Frontend Requirements
- Feature `email` (sending part): composer panel (workflow and kind selects, preview card with count and sample, Send button with confirmation dialog showing the count), status table (recipient, kind, status, attempts, error, time) with filters, "Resend" per row and "Resend failed".
- States: loading, empty ("Nobody is waiting for this email"), sending in progress with live refresh, partial failure summary, error with retry.
- A warning banner when the environment only has the log sender.
- Permissions: preview, send and resend with `events.email.send`.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/16-sending-emails.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/16-sending-emails.md); the types come from `packages/contracts`.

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
- [ ] Given the provider fails for three recipients, then they end up failed with the error summary and HR can resend only them.
- [ ] Unauthorized users see no send controls.
- [ ] Given the composer, then the Send confirmation shows the recipient count before anything is queued.
- [ ] Given an environment with only the log sender, then a warning banner is visible.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Automatic sending, scheduled sending, reminders, the real Gmail integration and its sender setup (decision #2), unsubscribe handling, per-recipient custom text.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 01 (email seam, worker), 13 (QR), 14, 15.
- References: scope S14, [module-map](../../guides/backend/module-map.md) flow B and background work.
- Needs the [backend counterpart](../backend/16-sending-emails.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
