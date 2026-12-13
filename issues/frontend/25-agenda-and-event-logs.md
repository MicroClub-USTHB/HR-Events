# [FEATURE] Agenda and event logs (frontend)

> **Labels:** `frontend`, `enhancement`, `hr-feedback` · **Scope:** S19 (pending #20) · **Blocked by:** backend 25, frontend 21 · **Blocks:** none

## 1. Context
HR follows the event's agenda, gets prompted to log each item, scans who received what, and adds notes (see the [backend counterpart](../backend/25-agenda-and-event-logs.md)).

## 2. User Story
As an HR member,
I want an agenda that reminds me to log things and a timeline of what happened,
So that tracking an event takes seconds, even from my phone.

## 3. Functional Requirements
- [ ] **Event → Agenda:** items in time order, showing planned vs actual time, status, and counts (received, missed, pending); create and edit items.
- [ ] **Item page:** Scan (reuses the check-in scanner), Mark all received, mark one person missed with a reason, the list of marks, notes on the item.
- [ ] **Prompt banner:** for members with `logs: write`, a banner "Dinner is planned now · Log it · Delay ▾ (+15, +30, custom)" polled from `/notification/list`.
- [ ] **Event → Logs:** one timeline of entries with filters (person, team, staff only, type, item, date) and **Add note**.
- [ ] **Log section** on person, team and staff pages: the entries tagged with them.
- [ ] Notes: edit or delete only on your own.
- [ ] Phone-first for Scan and the prompt banner; desktop for the agenda editor.

## 4. User Flow
1. HR opens Agenda and adds "Dinner, 20:00, participants + staff, quota 100".
2. At 20:00 the banner appears; HR taps **Delay +30**.
3. At 20:30 HR taps **Log it**, then **Scan** and scans people at the table.
4. Afterwards HR opens a participant and reads "Dinner: not received, quota finished".

## 5. Frontend Requirements
- New feature `agenda` (generator): `AgendaPanel`, `AgendaItemDialog`, `AgendaItemPage`, `MarkList`, `PromptBanner`; feature `event-log`: `EventLogTimeline`, `LogFilters`,
  `NoteComposer`, `TaggedLogSection`.
- Prompt polling: TanStack Query `refetchInterval` (30 s, paused when the tab is hidden); no websocket library.
- Scanner: the component from frontend issue 13, with the result states received / repeat / quota finished / not in audience.
- States: loading, empty agenda, MCID unavailable irrelevant (works on our DB), errors per action.
- mcoli-ui only, large touch targets on phone, light and dark, keyboard accessible.

## 6. Backend Requirements
Not part of this issue. See the [backend counterpart](../backend/25-agenda-and-event-logs.md).

## 7. API Contract
Consumed by this issue; identical to section 7 of the [backend counterpart](../backend/25-agenda-and-event-logs.md).

## 8. Acceptance Criteria
- [ ] Given a due item, then the banner appears within 30 s for members with `logs: write` and not for others.
- [ ] Given Delay +30, then the item shows the new time and the banner disappears until then.
- [ ] Given a scan after the quota, then the scanner shows "quota finished" with the person's name.
- [ ] Given a person page, then its Log section shows only entries tagged with that person.
- [ ] Phone layout works one-handed for Scan and the banner; keyboard and light/dark elsewhere.

## 9. Out of Scope
Discord DM settings (DMs arrive with issue 27, no screen needed); offline scanning.

## 10. Dependencies and References
- Blocked by backend 25 and frontend 21; reuses frontend 13's scanner.
- References: decision record section 3.

## 11. Definition of Done
- [ ] Frontend implemented and tested; works against the real API.
- [ ] `pnpm check` is green.
