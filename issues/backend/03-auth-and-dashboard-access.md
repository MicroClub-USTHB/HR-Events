# [FEATURE] Auth and dashboard access (Login with Micro Club) (backend)

## 1. Context
Only club staff may use the dashboard, participants never sign in, and the platform keeps no user table. Identity and permissions come from MCID. Today the
API refuses every route (default deny) and the web has no login. Every later feature depends on a session and on per-route permissions.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/03-auth-and-dashboard-access.md).

## 2. User Story
As an HR member, reviewer, check-in volunteer or executive,
I want to sign in with my Micro Club account and only see what my role allows,
So that I can do my job without anyone else getting into the dashboard.

## 3. Functional Requirements
- [ ] The API must let the user sign in through "Login with Micro Club" and land back on the dashboard.
- [ ] The system must exchange the one-time code on the server, then ask MCID whether the member holds at least one event permission (`ANY` of the six).
- [ ] The system must refuse a member who holds none of the event permissions (403, no cookie).
- [ ] The system must set a signed, httpOnly, Secure, SameSite session cookie (Discord ID, expiry, cached check-in grant) and keep no session in the database.
- [ ] Every staff route must declare `@RequirePermission(...)` or the any-of form; a staff route without one is denied, and `check:arch` fails on it.
- [ ] Permission checks are live with a short in-memory cache and fail closed when MCID is unreachable; only `events.checkin` may use the cached grant.
- [ ] The API must let the user sign out, which clears the cookie.
- [ ] The system must verify the one-time `state` and reject a mismatch.

## 4. User Flow
1. The user opens the dashboard without a session and is redirected to the login page.
2. They click "Login with Micro Club"; the browser goes to the API login route, then to MCID.
3. MCID redirects to the API callback with a code and state.
4. The backend verifies the state, exchanges the code, checks dashboard access, sets the cookie and redirects to the web app.
5. The web loads `/auth/me`, builds the navigation from the permission list and shows the dashboard.
6. A member with no event permission sees the "no access" page instead.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/03-auth-and-dashboard-access.md).

## 6. Backend Requirements
- Module `auth` (generator, no-table mode): domain (state and session signing with `node:crypto`, dashboard access rule), HTTP service, controllers for the
  `public` scope (login, callback) and the `staff` scope (me, logout). Create `router.http.public.module.ts` and the `/public` prefix here.
- `AppAuthGuard` verifies the cookie and sets `discordId` on the request; a permission guard reads the decorator metadata and calls `McidPermissionService`.
- Configuration: `SESSION_SECRET`, `SESSION_TTL_SECONDS`, `PERMISSION_CACHE_TTL_SECONDS`, `WEB_LOGIN_REDIRECT`.
- `check:arch` rule: every route in the `staff` scope has a permission decorator.
- `@AppPublic()` on the two public routes with the reason stated; login and callback are rate limited.
- No database changes. Errors: a module status-code block (unauthorised, forbidden, invalid state).

## 7. API Contract
Implemented by this issue.

**Endpoint:** `GET /v1/staff/auth/me`

**Success response:** `200 OK`

```json
{
  "data": {
    "discordId": "123456789012345678",
    "displayName": "Sara B.",
    "permissions": ["events.create", "events.responses.read", "events.email.send"]
  }
}
```

**Other endpoints:** `GET /v1/public/auth/login` (302 to MCID), `GET /v1/public/auth/callback?code=&state=` (302 to the web app, sets the cookie),
`POST /v1/staff/auth/logout` (204).

**Expected errors:**
- `400` — missing or mismatched `state` or `code` on the callback.
- `401` — no or expired session.
- `403` — the member holds no event permission, or lacks the permission a route needs.
- `503` — MCID unreachable while a live check was required.

## 8. Acceptance Criteria
- [ ] Given a member with an event role, when they complete login, then the cookie is set and `/auth/me` lists their permissions.
- [ ] Given a member with no event permission, when the callback runs, then the response is 403 and no cookie is set.
- [ ] Given a tampered or expired cookie, when any staff route is called, then it answers 401.
- [ ] Given a staff route without a permission decorator, when `check:arch` runs, then it fails.
- [ ] Given MCID is down, when a review route is called, then it answers 503 (closed); when the check-in route is called with a cached grant, then it still works.
- [ ] The `@AppPublic()` route list matches the pinned security spec.
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Refresh tokens, "log out everywhere", user profiles, role administration (MCID owns roles), participant accounts, the HR fallback when MCID is down (decision #13).
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 01, and every later issue; MCID change M4 (permission names and project registration).
- References: [module-map](../../guides/backend/module-map.md), [http-routing](../../guides/backend/http-routing.md), MCID SSO documentation in the MCID repository.
- Frontend counterpart: [frontend](../frontend/03-auth-and-dashboard-access.md).

## 11. Definition of Done
- [ ] Backend implemented and tested (state, session, guards, decorators, rule in `check:arch`).
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
