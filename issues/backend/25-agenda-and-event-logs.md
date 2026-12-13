# [FEATURE] Agenda and event logs (backend)

> **Labels:** `backend`, `enhancement`, `hr-feedback` · **Scope:** S19 (pending #20) · **Blocked by:** 20, 21, 22 · **Partly blocked by:** 27 (Discord DMs only) · **Blocks:** frontend 25

## 1. Context
HR tracks what happens during an event, overall and per person, following the event's agenda. At an item's planned time the platform prompts HR to log it or delay it;
QR scans log who received what; a quota running out is logged on the person; HR adds free notes. It works for every kind of event, including stands with no participants.
This is HR tracking, not operational event management. Workflow stages are not used: a person has one current stage, hand-outs happen in parallel.

The screens are in the [frontend counterpart](../frontend/25-agenda-and-event-logs.md). Design: decision record section 3.

## 2. User Story
As an HR member,
I want the platform to remind me to log each agenda item and to record who got what,
So that afterwards we know exactly what happened and to whom.

## 3. Functional Requirements
- [ ] **Agenda item:** title, description, location, planned time, current scheduled time, optional end, audience (person types, teams, departments, specific people; empty = everyone),
  optional quota, per-person tracking on/off, optional responsible members.
- [ ] **Prompt:** at the scheduled time, a prompt goes to the responsible members, or to everyone with `logs: write` on the event if none: in the platform, and as a Discord DM once issue 27 lands.
- [ ] **Log it:** marks the item done and writes "Dinner served at 20:30 (planned 20:00, +30 min)".
- [ ] **Delay** (+15, +30, custom minutes): moves the scheduled time, prompts again then, and logs the delay. HR can also edit the time by hand.
- [ ] **Per person:** scan a QR (same token as check-in), mark all, or mark one by one. Status `received` or `missed` with a required reason. A repeat scan is flagged.
- [ ] **Quota:** once `received` reaches the quota, the next scan logs "no <item>, quota finished" on that person instead of marking received.
- [ ] **Notes:** free text at any time, saving author and time, optionally linked to an item and tagged. Only the author edits or deletes their note.
- [ ] **Tags** on every entry: event person, staff record, team, department, person type. Lists filter by tag (one person, one team, staff only, whole event).
- [ ] **Access:** `logs: read` to see; `logs: write` to log, delay, scan, mark and note; `logs: manage` to create and edit agenda items.
- [ ] Every change writes an audit entry.

## 4. User Flow
1. HR creates "Dinner", 20:00, for participants and staff, quota 100, tracking on.
2. At 20:00 the worker creates a prompt; HR clicks **Delay 30 min**.
3. At 20:30 the prompt comes back; HR clicks **Log it**.
4. Volunteers scan QR codes at the table; each scan logs "X got dinner"; at 101 the scan logs "Y: no dinner, quota finished".
5. HR adds a note "Ran out of vegetarian meals", tagged with the item.

## 5. Frontend Requirements
Not part of this issue. See the [frontend counterpart](../frontend/25-agenda-and-event-logs.md).

## 6. Backend Requirements
- New modules `agenda` and `event-log` (generators). Tables (decision record section 3.3): `agenda_items`, `agenda_marks`, `event_log_entries`, `event_log_tags`,
  `notifications`, `notification_outbox`.
- **Prompt job:** a named job on the existing `WorkerService` every 30 s: `SELECT … WHERE next_prompt_at <= now() AND status = 'planned' FOR UPDATE SKIP LOCKED`; in one transaction set
  `prompted`, create `notifications`, enqueue `notification_outbox` rows. Idempotent across restarts. Respects `WORKERS_ENABLED`.
- **DM job:** drains `notification_outbox` through `McidMessageService.sendDirect` (issue 27) with retries and per-row status; disabled (rows stay `pending`) until the MCID endpoint exists.
- **Scan** reuses the check-in token validation (`checkin` module): token bound to the event, then audience check, quota count, mark + entry in one transaction
  (`SELECT count … FOR UPDATE` on the item row so two scans cannot exceed the quota).
- Staff records have no QR (the staff record ↔ staff event person link isn't built): staff are marked by hand.
- Times stored as `timestamptz`; display timezone Africa/Algiers.
- Specs: prompt fires once, delay re-prompts, quota under concurrent scans, audience refusal, author-only note edits.

## 7. API Contract
Implemented by this issue.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /v1/staff/agenda/list?eventId=` | logs read | items with counts (received, missed, pending) |
| `POST /v1/staff/agenda/create` | logs manage | create an item |
| `PUT /v1/staff/agenda/update/:id` | logs manage | edit (including the time) |
| `POST /v1/staff/agenda/cancel/:id` | logs manage | cancel |
| `POST /v1/staff/agenda/done/:id` | logs write | log it |
| `POST /v1/staff/agenda/delay/:id` | logs write | `{ minutes }` |
| `POST /v1/staff/agenda/scan/:id` | logs write | `{ token }` → received, repeat, quota finished, not in audience |
| `POST /v1/staff/agenda/mark/:id` | logs write | `{ targets: [{ eventPersonId \| staffId }], status, reason? }`; `{ all: true }` marks everyone pending |
| `GET /v1/staff/event-log/list?eventId=` | logs read | entries; filters `tagType`, `tagRef`, `agendaItemId`, `kind`, `from`, `to` |
| `POST /v1/staff/event-log/note/create` | logs write | `{ eventId, body, agendaItemId?, tags[] }` |
| `PUT /v1/staff/event-log/note/update/:id` | author | edit own note |
| `DELETE /v1/staff/event-log/note/delete/:id` | author | delete own note (soft) |
| `GET /v1/staff/notification/list` | any session | my unacted prompts |

**Scan example:** `POST /v1/staff/agenda/scan/…` `{ "token": "kJx8…" }` → `200`
```json
{ "data": { "result": "quota_exhausted", "person": { "name": "Amina K.", "type": "participant" }, "received": 100, "quota": 100 } }
```
**Expected errors:** `401`, `403`, `404` unknown item/token, `409` item cancelled or token of another event, `422` missed without a reason.

## 8. Acceptance Criteria
- [ ] Given an item at 20:00, then exactly one prompt is created at 20:00 even if the API restarts.
- [ ] Given Delay 30, then the item prompts again at 20:30 and the done entry shows "+30 min".
- [ ] Given quota 100 and two simultaneous scans at 99, then exactly one more is received and the other is logged as quota finished.
- [ ] Given a person outside the audience, then the scan is refused with the reason.
- [ ] Given a stand event with staff only, then items, marks and notes work without any participant.
- [ ] Given a note, then only its author can edit or delete it, and the audit log records both.

## 9. Out of Scope
Discord DMs until issue 27; offline scanning; visitor counts for people not in the platform.

## 10. Dependencies and References
- Blocked by 20, 21, 22. DMs blocked by 27.
- References: decision record section 3, existing issue 13 (check-in) and `WorkerService`.

## 11. Definition of Done
- [ ] Backend implemented and tested, including the concurrency specs.
- [ ] Contracts updated; `pnpm check` is green.
- [ ] `data-model.md`, `api-endpoints.md`, `module-map.md` updated.
