# [FEATURE] QR tokens and check-in (backend)

## 1. Context
Every accepted person of any type gets one QR code. On event day volunteers scan it on a phone and the platform shows who the person is and records the arrival. The token is opaque
and validated only against our own database, so check-in keeps working when MCID is down. A repeat scan is flagged, and unknown, wrong-event or not-accepted codes are rejected.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/13-qr-tokens-and-checkin.md).

## 2. User Story
As a check-in volunteer,
I want to scan an attendee's QR code and see who they are,
So that I can let the right people in quickly and spot repeats.

## 3. Functional Requirements
- [ ] The system must issue exactly one token per event person when it reaches an accepted stage: 32 random bytes, base64url, with no personal data inside.
- [ ] The system must generate the QR image from the token (`qrcode`, API side) for the acceptance email and for HR to reissue.
- [ ] A scan request returns the person's name, type, team and the arrival time.
- [ ] The system must reject an unknown token, a token for another event, and an event person not yet accepted, with distinct reasons.
- [ ] A repeat scan must be a flagged success showing the first scan time, never a second record.
- [ ] Two simultaneous scans must record one arrival: a single conditional update sets the time and moves the event person to its `attended` stage.
- [ ] The API must let HR reissue a token, which revokes the old one, and can list attendance of an event.
- [ ] The scan response must never include form answers.

## 4. User Flow
1. A volunteer opens the check-in page on their phone and picks the event.
2. They point the camera at a QR code.
3. The frontend sends the token and event to the API.
4. The backend validates, records the arrival and moves the person to `attended`.
5. The screen shows the person's details and a success, repeat or rejected state.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/13-qr-tokens-and-checkin.md).

## 6. Backend Requirements
- Module `checkin` (skeleton generated: replace its placeholder table and routes): table `qr_tokens` (event_person_id unique, event_id, token unique, issued_at, checked_in_at, checked_in_by, revoked_at); depends on `workflow` and `person`.
- Domain: `issue(eventPersonId)` (used by review, idempotent), `scan(token, eventId, scannerId)`, `reissue`, `renderQr(token)`.
- Scan runs one conditional `UPDATE ... WHERE checked_in_at IS NULL AND revoked_at IS NULL RETURNING`, then asks `workflow` to move to the `attended` stage in the same transaction.
- Endpoints: `POST checkin/scan`, `GET checkin/list`, `POST checkin/reissue/:eventPersonId`; the scan route may use the cached `events.checkin` grant when MCID is down.
- Typed exceptions: token unknown, wrong event, not accepted, token revoked, no attended stage.
- Integration specs for the concurrent-scan guarantee and uniqueness.

## 7. API Contract
Implemented by this issue.

**Endpoint:** `POST /v1/staff/checkin/scan`

**Request:**
```json
{ "token": "kJx8…43chars", "eventId": "c0d7…" }
```

**Success response:** `200 OK`
```json
{ "data": { "result": "checked_in", "alreadyCheckedIn": false, "checkedInAt": "2026-12-05T08:41:12Z",
            "person": { "name": "Sara B.", "type": "participant", "team": "Les Codeurs" } } }
```
A repeat scan answers `200` with `"result": "already_checked_in"`, `"alreadyCheckedIn": true` and the first `checkedInAt`.

**Expected errors:**
- `401` — not authenticated.
- `403` — lacks `events.checkin`.
- `404` — unknown or revoked token.
- `409` — token belongs to another event, or the event person is not accepted.

## 8. Acceptance Criteria
- [ ] Given an accepted event person, when its token is scanned, then the arrival is recorded and the person is at the attended stage.
- [ ] Given the same token scanned twice, then the second answer is flagged with the first time and nothing new is stored.
- [ ] Given two scans at the same instant, then exactly one arrival is recorded.
- [ ] Given a token of another event, a revoked token, or an event person not accepted, then the API refuses with the distinct reason.
- [ ] Given MCID is down and the volunteer's grant is cached, then scanning still works.
- [ ] Given the QR payload, then it contains no personal data and cannot be guessed.
- [ ] The scan response never contains answers; unauthorized users cannot scan.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Offline queueing of scans (decision #5, open), printing badges, walk-in registration, scanning by non-staff, the email that carries the code (issue 16).
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 07, 08; used by 14 (issue on accept), 16 (QR in the email).
- References: scope S13, non-functional requirements, [security guide](../../guides/backend/security.md).
- Frontend counterpart: [frontend](../frontend/13-qr-tokens-and-checkin.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including the concurrency integration spec.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated; the approved scanner library added to the stack list.
