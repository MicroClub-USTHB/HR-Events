# [FEATURE] Auth and dashboard access (Login with Micro Club) (frontend)

## 1. Context
Only club staff may use the dashboard, participants never sign in, and the platform keeps no user table. Identity and permissions come from MCID. Today the
API refuses every route (default deny) and the web has no login. Every later feature depends on a session and on per-route permissions.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/03-auth-and-dashboard-access.md).

## 2. User Story
As an HR member, reviewer, check-in volunteer or executive,
I want to sign in with my Micro Club account and only see what my role allows,
So that I can do my job without anyone else getting into the dashboard.

## 3. Functional Requirements
- [ ] The UI must let the user sign in through "Login with Micro Club" and land back on the dashboard.
- [ ] The UI must show a clear "no access" page when the API refuses a signed-in member.
- [ ] The UI must let the user sign out, which clears the cookie.
- [ ] The web must hide navigation and routes the role cannot use, while the server stays the authority.

## 4. User Flow
1. The user opens the dashboard without a session and is redirected to the login page.
2. They click "Login with Micro Club"; the browser goes to the API login route, then to MCID.
3. MCID redirects to the API callback with a code and state.
4. The backend verifies the state, exchanges the code, checks dashboard access, sets the cookie and redirects to the web app.
5. The web loads `/auth/me`, builds the navigation from the permission list and shows the dashboard.
6. A member with no event permission sees the "no access" page instead.

## 5. Frontend Requirements
- Feature `auth` (generator): api (`keys`, `service`, `mappers`, `queries`, `mutations`), a `LoginPage` with one mcoli-ui button, a `NoAccessPage`, a user menu with sign out.
- Route `_auth/login`; the `dashboard` layout route's `beforeLoad` loads `/auth/me` and redirects to login on 401 (the single redirect already in `apiClient`).
- A route-access map (permission needed per dashboard area) and a `useCan(permission)` hook in `shared`; unauthorized links are not rendered.
- States: loading skeleton while `/auth/me` loads, error state with retry, no-access page, signed-out state.
- Nothing under `dashboard/` renders without the guard.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/03-auth-and-dashboard-access.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/03-auth-and-dashboard-access.md); the types come from `packages/contracts`.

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
- [ ] Given a check-in volunteer, when they open the dashboard, then they see only the check-in area and cannot open responses.
- [ ] Given a member with no event permission, then the no-access page is shown instead of the dashboard.
- [ ] Given an expired session, then the single redirect to login happens once, not in a loop.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Refresh tokens, "log out everywhere", user profiles, role administration (MCID owns roles), participant accounts, the HR fallback when MCID is down (decision #13).
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 01, and every later issue; MCID change M4 (permission names and project registration).
- References: [module-map](../../guides/backend/module-map.md), [http-routing](../../guides/backend/http-routing.md), MCID SSO documentation in the MCID repository.
- Needs the [backend counterpart](../backend/03-auth-and-dashboard-access.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested (guard, login, no-access, `useCan`).
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
