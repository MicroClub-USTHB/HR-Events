# [FEATURE] Access management and invitations (backend)

> **Labels:** `backend`, `enhancement`, `hr-feedback` · **Scope:** S15 (pending #20) · **Blocked by:** 20 · **Blocks:** 22, 23, 24, 25, 26 and frontend 21

## 1. Context
Today every permission comes from MCID: the API asks MCID for six `events.*` names and anyone holding Discord `ADMINISTRATOR` gets all of them. HR needs a hierarchy
(HR Lead is not HR Member) and needs to give club members outside HR access to **only** what they need on **only** one event. This platform now owns its access rules;
MCID only says who the member is, whether they are a club member, and which Discord roles they hold.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/21-access-management-and-invitations.md).
Design: `design/decisions/2026-12-07-hr-meeting-decisions.md` section 1.

## 2. User Story
As an HR Lead,
I want HR roles to follow Discord roles and to invite other club members to one event with a limited role,
So that everyone working on an event sees only what their job needs.

## 3. Functional Requirements
- [ ] Access is **area × level**. Areas (closed list in `packages/contracts`): `events`, `people`, `answers`, `review`, `forms`, `workflows`, `emails`, `checkin`, `logs`, `teams`,
  `access`, `audit`, `settings`. Levels: `none < read < write < manage`; each level includes the ones below.
- [ ] **Roles** grant a level per area. Two layers: `club` roles (layer 1) and `event` roles (layer 2). Seeded defaults: Executive (locked), HR Lead, HR Member, Reviewer, Check-in,
  Department lead, with the grants of the decision record section 1.5. HR can edit every role except Executive.
- [ ] **Layer 1:** HR maps Discord roles to club roles. A member's club level per area is the highest level of all their mapped Discord roles, read live from MCID.
- [ ] **Executive:** `ADMINISTRATOR` gives `manage` on every area; overrides never apply to it.
- [ ] **Layer 2 (invitation):** an `event_staff` record gains an optional event role. Invitations are for club members only (existing membership check, fail closed).
  Archiving the staff record ends the access.
- [ ] **Overrides:** per (event, member, area), replacing the effective level up or down; `none` denies.
- [ ] **Resolution** for (member, event, area): Executive → manage; else max(club level, event role level); then the override if any.
- [ ] **No role, no access:** only Executive, a mapped club role, or at least one active invitation opens a session; everyone else gets `/no-access`.
- [ ] **Event list:** a club role sees every event; an invitation-only member sees only the events they are invited to.
- [ ] **Anti-escalation:** granting, inviting or overriding needs `access: write` or higher, and never above the actor's own level in that area.
- [ ] Every access change writes an audit entry (issue 22; until it lands, the call site is in place behind the audit domain interface).
- [ ] MCID down: fail closed, as today.

## 4. User Flow
1. An Executive signs in (only way in before any mapping exists) and maps Discord "HR Lead" and "HR" to the HR Lead and HR Member roles.
2. An HR member signs in; the API reads their Discord roles from MCID and resolves their club access.
3. An HR Lead invites an ops member to the hackathon with the Check-in role.
4. The ops member signs in, sees only the hackathon, and can only scan and read people.
5. The HR Lead adds an override denying `answers` to one reviewer.

## 5. Frontend Requirements
Not part of this issue. See the [frontend counterpart](../frontend/21-access-management-and-invitations.md). Until this is merged, develop against MSW handlers typed with section 7.

## 6. Backend Requirements
- New module `access` (`pnpm --filter @hr-event/api new:module access`): tables `access_roles`, `access_role_grants`, `access_discord_role_mappings`, `access_overrides`
  (columns in the decision record section 1.6); `event_staff` gains `role_id uuid null`. No foreign keys to MCID data.
- Seed migration for the six default roles and their grants.
- `AccessResolverService.resolve(discordId, eventId?)` → `Record<Area, Level>` plus the source of each level (role, mapping, override). Cached 60 s per (Discord ID, event),
  reusing `PERMISSION_CACHE_TTL_SECONDS`; any access write invalidates the member's cache.
- New decorator `@RequireAccess(area, level)` replacing `@RequirePermission` / `@RequireAnyPermission`; `app.permission.guard.ts` reads the event id from params/query/body
  for event-scoped routes and uses the club level otherwise. Every existing route is migrated using the mapping in the decision record section 1.8.
- Auth callback and `getMe` use the resolver; `EVENT_PERMISSIONS` is removed from contracts once nothing uses it.
- Read the server's Discord roles from MCID for the mapping screen (verify the MCID endpoint; if missing, add it to issue 27).
- Typed exceptions: role locked, role in use, escalation refused, not a club member, override on Executive.
- Unit specs for the resolver (layers, max, overrides, Executive); integration specs for the tables and the guard on a sample of routes.

## 7. API Contract
Implemented by this issue. Types in `packages/contracts` (`ACCESS_AREAS`, `ACCESS_LEVELS`, `levelAtLeast()`).

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /v1/staff/auth/me` | any session | Discord ID, display name, **club access** (`Record<Area, Level>`), whether Executive |
| `GET /v1/staff/access/me?eventId=` | any session | effective access on one event, with sources |
| `GET /v1/staff/access/role/list` | access read | roles with grants |
| `POST /v1/staff/access/role/create` | access manage | create a role (name, layer, grants) |
| `PUT /v1/staff/access/role/update/:id` | access manage | edit name and grants (409 on Executive) |
| `POST /v1/staff/access/role/archive/:id` | access manage | archive (409 while in use) |
| `GET /v1/staff/access/discord-role/list` | access read | the server's Discord roles from MCID, with their current mapping |
| `PUT /v1/staff/access/discord-role/map` | access manage | `{ discordRoleId, roleId \| null }` |
| `PUT /v1/staff/staff/update/:id` | access write | existing route, now also takes `roleId` (the invitation) |
| `GET /v1/staff/access/member/list?eventId=` | access read | everyone with access to the event: source, role, overrides, effective levels |
| `PUT /v1/staff/access/override/set` | access write | `{ eventId, discordId, area, level \| null }` (null removes) |

**Example:** `GET /v1/staff/access/me?eventId=c0d7…` → `200`
```json
{ "data": { "executive": false,
            "areas": { "review": { "level": "write", "source": { "kind": "event_role", "role": "Reviewer" } },
                       "answers": { "level": "none", "source": { "kind": "override" } } } } }
```

**Expected errors:** `401` no session · `403` level too low or escalation refused · `404` unknown role/event · `409` Executive locked, role in use, archived staff record ·
`422` not a club member · `503` MCID unavailable.

## 8. Acceptance Criteria
- [ ] Given a member whose Discord roles map to HR Member, then they get HR Member's levels on every event.
- [ ] Given that Discord role is removed, then access is gone within the cache TTL (60 s).
- [ ] Given an invited ops member with Check-in, then they see only that event and can scan but not read answers.
- [ ] Given an override `answers: none`, then the member is refused answers even though their role grants them.
- [ ] Given a club member with no mapping and no invitation, then login redirects to `/no-access`.
- [ ] Given an HR Member trying to grant `manage` on an area where they hold `write`, then the API refuses with 403.
- [ ] Given `ADMINISTRATOR`, then the member has full access and overrides are ignored.
- [ ] Every existing route keeps working for the roles that should reach it (route-by-route spec list).

## 9. Out of Scope
Club-wide overrides and accept-before-access invitations (open questions); departments as data; screens (frontend counterpart).

## 10. Dependencies and References
- Blocked by 20. Blocks 22, 23, 24, 25, 26.
- References: decision record section 1, [security guide](../../guides/backend/security.md), existing staff module (issue 51).

## 11. Definition of Done
- [ ] Backend implemented and tested; every staff route uses `@RequireAccess`.
- [ ] Contracts updated and rebuilt; parity spec passes.
- [ ] `pnpm check` is green.
- [ ] `api-endpoints.md` and `data-model.md` updated.
