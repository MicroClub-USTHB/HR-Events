# [FEATURE] Audit log (frontend)

> **Labels:** `frontend`, `enhancement`, `hr-feedback` · **Scope:** S16 (pending #20) · **Blocked by:** backend 22, frontend 21 · **Blocks:** none

## 1. Context
The platform records every change (see the [backend counterpart](../backend/22-audit-log.md)). HR reads it club-wide, per event, and on each record.

## 2. User Story
As an HR Lead,
I want to browse the platform's history and see the history of any record,
So that I can answer who did what and when.

## 3. Functional Requirements
- [ ] **Settings → Audit:** a table of entries with filters (person, action, target type, event, date range) and pagination.
- [ ] **Event → Activity:** the same table pre-filtered to the event.
- [ ] **History panel:** a reusable component on person, submission, form, workflow and team pages, showing that record's entries newest first.
- [ ] Each entry reads as a sentence: "Amina (Reviewer) rejected submission #123 · 6 Dec 14:02", with changed field names.
- [ ] Hidden for members without `audit: read`.

## 4. User Flow
1. An HR Lead opens a participant; the History panel shows their review decision and stage moves.
2. They open Settings → Audit, filter by a member and a week, and read the list.

## 5. Frontend Requirements
- Feature `audit`: `AuditTable`, `AuditFilters`, `HistoryPanel` (exported for other features through the route, as features never import each other), `formatAuditEntry`.
- Filters live in the URL search params.
- States: loading, empty ("No changes recorded yet"), error, 403 hidden.
- mcoli-ui only, light and dark, keyboard accessible.

## 6. Backend Requirements
Not part of this issue. See the [backend counterpart](../backend/22-audit-log.md).

## 7. API Contract
Consumed by this issue; identical to section 7 of the [backend counterpart](../backend/22-audit-log.md).

## 8. Acceptance Criteria
- [ ] Given entries for a person, then their History panel lists them newest first as readable sentences.
- [ ] Given filters, then the URL holds them and a reload keeps them.
- [ ] Given a member without `audit: read`, then the Audit and Activity screens and the History panel are not shown.
- [ ] Loading, empty and error states are shown; light and dark; keyboard.

## 9. Out of Scope
Exporting the audit log; retention settings.

## 10. Dependencies and References
- Blocked by backend 22 and frontend 21.
- References: decision record section 2.

## 11. Definition of Done
- [ ] Frontend implemented and tested; works against the real API.
- [ ] `pnpm check` is green.
