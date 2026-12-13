# [FEATURE] Audit log (backend)

> **Labels:** `backend`, `enhancement`, `hr-feedback` · **Scope:** S16 (pending #20) · **Blocked by:** 20, 21 · **Blocks:** 23, 24, 25 and frontend 22

## 1. Context
HR wants a full history of the platform: who did what, when, with which role. It is recorded automatically on every change, cannot be edited, and is read in two ways:
a club-wide log with filters and a history panel on each record. It is separate from event logs (issue 25) and from the parked activity ledger.

The screens are in the [frontend counterpart](../frontend/22-audit-log.md). Design: decision record section 2.

## 2. User Story
As an HR Lead,
I want every change in the platform recorded with who made it and when,
So that I can answer "who rejected this participant?" and spot misuse.

## 3. Functional Requirements
- [ ] Every write records an entry: access changes, invitations, overrides, review decisions (single and bulk), stage moves, persons added or edited, emails sent, check-ins,
  form and workflow edits, form open/close, exports, agenda and log changes, settings changes.
- [ ] An entry holds: time, actor Discord ID (`null` = system), actor role keys at that moment, action, target type and id, event id, changed field **names**, and
  non-personal metadata (stage ids, counts). **Never** answer values or personal data.
- [ ] Entries are written **in the same transaction** as the change.
- [ ] Entries cannot be updated or deleted: enforced by a database trigger, and the repository exposes insert and read only.
- [ ] Club-wide list with filters (actor, action, target type, event, date range) and per-record history.
- [ ] Reading needs `audit: read`.

## 4. User Flow
1. A reviewer rejects a submission; the review domain records `review.decision.create` in the same transaction.
2. An HR Lead opens the person's page; the history panel shows "Rejected by Amina (Reviewer), 6 Dec 14:02".
3. The HR Lead opens Settings → Audit and filters by Amina over the last week.

## 5. Frontend Requirements
Not part of this issue. See the [frontend counterpart](../frontend/22-audit-log.md).

## 6. Backend Requirements
- New module `audit`: table `audit_entries` (decision record section 2.3) with indexes on (event_id, occurred_at), (target_type, target_id, occurred_at),
  (actor_discord_id, occurred_at), (action, occurred_at).
- Migration adds a trigger raising on `UPDATE` and `DELETE` of `audit_entries`.
- `AuditDomain.record(entry, tx)`; actor and roles come from the request context (resolver of issue 21) or `system` for workers.
- Call sites added in every existing domain write path (review, workflow, person, form, email, checkin, team, staff, access) and in later issues (23, 24, 25).
- A closed list of action names in `packages/contracts` (`AUDIT_ACTIONS`).
- Specs: a change and its entry commit or roll back together; the trigger refuses update and delete; no personal data in `metadata` (spec over every call site).

## 7. API Contract
Implemented by this issue.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /v1/staff/audit/list` | audit read | filters `actorDiscordId`, `action`, `targetType`, `eventId`, `from`, `to`; `page`, `pageSize` |
| `GET /v1/staff/audit/target/:targetType/:targetId` | audit read | history of one record, newest first |

```json
{ "data": [ { "id": "…", "occurredAt": "2026-12-06T14:02:11Z", "actor": { "discordId": "…", "displayName": "Amina", "roles": ["reviewer"] },
              "action": "review.decision.create", "target": { "type": "submission", "id": "…" }, "eventId": "…",
              "changedFields": ["decision", "reason"], "metadata": { "decision": "rejected" } } ],
  "meta": { "page": 1, "pageSize": 50, "total": 1 } }
```
**Expected errors:** `401`, `403` (no `audit: read`), `400` invalid filter.

## 8. Acceptance Criteria
- [ ] Given any write listed in section 3, then exactly one entry exists with the right actor, action and target.
- [ ] Given a write that fails, then no entry is stored.
- [ ] Given a direct SQL `UPDATE` or `DELETE` on `audit_entries`, then the database refuses it.
- [ ] Given an entry for a submission, then it contains no answer values.
- [ ] Given a member without `audit: read`, then both endpoints answer 403.

## 9. Out of Scope
Retention and deletion (open decision #9); the activity ledger (parked); event logs (issue 25).

## 10. Dependencies and References
- Blocked by 20, 21 (actor roles). Blocks 23, 24, 25 (they write entries).
- References: decision record section 2, [security guide](../../guides/backend/security.md).

## 11. Definition of Done
- [ ] Backend implemented; every existing write path records an entry.
- [ ] Contracts updated; `pnpm check` is green.
- [ ] `data-model.md` and `api-endpoints.md` updated.
