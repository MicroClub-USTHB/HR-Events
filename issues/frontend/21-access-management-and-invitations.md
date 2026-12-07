# [FEATURE] Access management and invitations (frontend)

> **Labels:** `frontend`, `enhancement`, `hr-feedback` · **Scope:** S15 (pending #20) · **Blocked by:** 20, backend 21 (or MSW mocks) · **Blocks:** frontend 22, 23, 24, 25, 26

## 1. Context
HR roles now follow Discord roles, and club members outside HR are invited to one event with a limited role (see the [backend counterpart](../backend/21-access-management-and-invitations.md)).
The web app must show each member only what their access allows, and give HR the screens to manage roles, mappings, invitations and overrides.

## 2. User Story
As an HR Lead,
I want to see and manage who can do what, club-wide and per event,
So that I can bring helpers in safely and understand why someone can see something.

## 3. Functional Requirements
- [ ] Route access (`apps/web/src/shared/lib/route-access.ts`) becomes area-based: an area opens with at least `read` on one of its areas.
- [ ] Actions are hidden or disabled by level, using `/auth/me` (club) and `/access/me?eventId=` (event). The server still decides.
- [ ] **Settings → Roles:** list roles; edit a role as an area × level grid; Executive shown locked; create and archive roles.
- [ ] **Settings → Roles → Discord mapping:** the server's Discord roles with a role picker each.
- [ ] **Event → Access:** invite a club member (Discord ID, department, event role); list everyone with access to the event with their source; set or remove overrides per area;
  each person's **effective access with its source** ("Answers: none (override)", "Review: write (role Reviewer)").
- [ ] Invitation-only members land directly on their events list showing only invited events.

## 4. User Flow
1. An HR Lead opens Settings → Roles, maps Discord "HR" to HR Member.
2. They open the hackathon → Access, click **Invite**, enter a Discord ID, choose department "Ops" and role Check-in.
3. The ops member signs in and sees only the hackathon with the check-in and people screens.
4. The HR Lead opens a reviewer's row and sets `answers` to `none`; the row shows "Answers: none (override)".

## 5. Frontend Requirements
- Feature `access` (`pnpm --filter @hr-event/web new:feature access`): `RolesSettings`, `RoleGrantGrid`, `DiscordRoleMapping`, `EventAccessPanel`, `InviteMemberDialog`,
  `EffectiveAccessDrawer`, `OverrideEditor`; a shared `useAccess(eventId?)` hook exposing `can(area, level)`.
- Event page gains an **Access** tab; Settings gains **Roles**.
- Existing screens replace permission checks (`me.permissions.includes(...)`) with `can(...)`.
- States: loading, empty (no mapping yet: explain that only Executives can enter), MCID unavailable (fail closed message), 403 escalation refused, 422 not a club member.
- mcoli-ui only, token classes, light and dark, keyboard accessible.
- **Journey design is open** (decision record section 6, item 9): the invite flow above is the minimum; it is refined with mockups before polish.

## 6. Backend Requirements
Not part of this issue. See the [backend counterpart](../backend/21-access-management-and-invitations.md).

## 7. API Contract
Consumed by this issue; identical to section 7 of the [backend counterpart](../backend/21-access-management-and-invitations.md).

## 8. Acceptance Criteria
- [ ] Given an invited Check-in member, then the dashboard shows only that event, and only check-in and people.
- [ ] Given an override, then the person's row shows the overridden level with "override" as its source.
- [ ] Given a 403 on grant (escalation), then the dialog shows why and nothing changes.
- [ ] Given no Discord mapping yet, then Settings → Roles explains that only Executives can enter until one is saved.
- [ ] Loading, empty and error states are shown; screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Accept-before-access invitations; club-wide overrides; the API (backend counterpart).

## 10. Dependencies and References
- Blocked by 20 and backend 21. Blocks frontend 22-26 (they use `can()`).
- References: decision record section 1, [ui-mcoli guide](../../guides/frontend/ui-mcoli.md).

## 11. Definition of Done
- [ ] Frontend implemented and tested; no screen reads `permissions` anymore.
- [ ] Works against the real API once backend 21 is merged.
- [ ] `pnpm check` is green.
