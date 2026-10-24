# [FEATURE] QR tokens and check-in (frontend)

## 1. Context
Every accepted person of any type gets one QR code. On event day volunteers scan it on a phone and the platform shows who the person is and records the arrival. The token is opaque
and validated only against our own database, so check-in keeps working when MCID is down. A repeat scan is flagged, and unknown, wrong-event or not-accepted codes are rejected.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/13-qr-tokens-and-checkin.md).

## 2. User Story
As a check-in volunteer,
I want to scan an attendee's QR code and see who they are,
So that I can let the right people in quickly and spot repeats.

## 3. Functional Requirements
- [ ] A volunteer can scan a code on a phone and see the person's name, type, team and the arrival time.
- [ ] The UI must let HR reissue a token, which revokes the old one, and can list attendance of an event.
- [ ] The scan page must give clear feedback on a slow or failed connection and let the volunteer retry the same scan safely.

## 4. User Flow
1. A volunteer opens the check-in page on their phone and picks the event.
2. They point the camera at a QR code.
3. The frontend sends the token and event to the API.
4. The backend validates, records the arrival and moves the person to `attended`.
5. The screen shows the person's details and a success, repeat or rejected state.

## 5. Frontend Requirements
- Feature `checkin`: full-screen mobile scan page with camera preview, result panel (success, already checked in with first time, rejected with the reason), event selector, attendance list for HR.
- A manual token entry fallback when the camera is unavailable or denied.
- States: scanning, sending (with retry), success, repeat, rejected, offline notice, camera denied.
- Large touch targets, high contrast, usable in bright light; works as a plain browser page.
- Permissions: scan with `events.checkin`; attendance list with `events.checkin` or `events.create`; reissue with `events.create`.
- **Approval needed:** decoding a QR from the camera needs a browser library or the native `BarcodeDetector` (not available in every phone browser). The stack has none; the owner must approve one (candidates: `@zxing/browser`, `qr-scanner`) before the camera part ships; the manual entry fallback ships regardless.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/13-qr-tokens-and-checkin.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/13-qr-tokens-and-checkin.md); the types come from `packages/contracts`.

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
- [ ] Given a result of success, repeat or rejected, then the panel shows the matching state with the reason or the first scan time.
- [ ] Given the camera is denied or unavailable, then manual token entry still works.
- [ ] Given a slow or failed connection, then the page shows a retry that resends the same scan safely.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Offline queueing of scans (decision #5, open), printing badges, walk-in registration, scanning by non-staff, the email that carries the code (issue 16).
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 07, 08; used by 14 (issue on accept), 16 (QR in the email).
- References: scope S13, non-functional requirements, [security guide](../../guides/backend/security.md).
- Needs the [backend counterpart](../backend/13-qr-tokens-and-checkin.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested (manual entry; camera once a library is approved).
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
