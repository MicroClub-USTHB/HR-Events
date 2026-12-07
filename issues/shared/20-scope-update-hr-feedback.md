# [TASK] Update the scope guide for the HR feedback round (owner)

> **Labels:** `documentation`, `hr-feedback` · **Blocked by:** none · **Blocks:** 21, 22, 23, 24, 25, 26 (nothing in this round may be built before it)

## 1. Context
The December 2026 HR meeting produced features that are outside the approved phase 1 scope (S1-S14). The repository rules say anything without a scope ID is out of scope,
so the owner must first write them into `guides/general/scope-and-spec.md`. The decisions and their technical design are recorded in
`design/decisions/2026-12-07-hr-meeting-decisions.md`.

## 2. User Story
As the project owner,
I want the approved scope to list the features decided with HR,
So that they can be built without breaking the "phase 1 only" rule.

## 3. Functional Requirements
- [ ] **Boundaries rule 1 and "Roles and permissions"** change from "MCID owns permissions; this repo stores no users or roles" to "MCID owns identity, membership and Discord roles;
  **this platform owns its access rules** (roles, area × level grants, Discord role mappings, invitations, overrides)".
- [ ] New scope IDs (numbers suggested): **S15** access management and invitations, **S16** audit log, **S17** CSV export, **S18** form sections and conditional sections,
  **S19** agenda and event logs.
- [ ] **S6** gains: staff are shown in their own Staff area, separate from participant teams (visual only; departments stay a free-text label for now).
- [ ] **S7** gains: sections, "after section" routing and answer-based routing, with the builder copying Google Forms.
- [ ] **Data model** section lists the new tables (access, audit, agenda, event log, notifications, form sections). The audit log is stated as distinct from the phase 2 activity ledger.
- [ ] **Parked** items are listed as such: CSV import (proposal in the decision record), Discord templates (ask HR again), activity ledger (separate discussion).
- [ ] `guides/backend/data-model.md`, `guides/backend/api-endpoints.md` and `guides/backend/module-map.md` are updated to match, and `pnpm check:ai` passes.

## 4. User Flow
1. The owner reads the decision record.
2. The owner edits the scope guide and the three backend guides.
3. `pnpm check:ai` confirms the guides, AGENTS files and agents stay consistent.

## 5. Frontend Requirements
None.

## 6. Backend Requirements
None.

## 7. API Contract
None.

## 8. Acceptance Criteria
- [ ] Given the updated scope guide, then each issue 21-26 maps to a scope ID.
- [ ] Given the boundaries section, then it no longer says this repository stores no roles.
- [ ] `pnpm check:ai` is green.

## 9. Out of Scope
Settling the still-open questions (invitation timing, club-wide overrides, Executive matching, who gets agenda prompts, retention #9).

## 10. Dependencies and References
- Source: `design/decisions/2026-12-07-hr-meeting-decisions.md` sections 1-6 and 9.
- Only the owner may make this change (AGENTS.md, non-negotiable 1).

## 11. Definition of Done
- [ ] Scope guide and backend guides updated and merged.
- [ ] `pnpm check:ai` is green.
