# [FEATURE] MCID changes the Event Platform needs (tracking issue, MCID repository)

> **Status (18 Nov 2026): built in MCID.** M1 to M3 and the M4 permission catalog shipped as EP-01 to EP-13 (MicroClub-USTHB/MCDI#238 to
> #250), merged to MCID `dev`; the Event Platform's client and fake MCID match them (#89, #90). As shipped, the project webhook and
> submission calls also take a `serverId` query parameter and need the `read_inbound_submissions` or `manage_inbound_webhooks` scope, and
> MCID returns permission names uppercased. The contract as built: [api-endpoints](../../guides/backend/api-endpoints.md) section 2.
> **Still open:** the per-environment part of M4 (registering the project, the scopes, assigning the permissions to roles), tracked as the
> checklist in [config-env](../../guides/backend/config-env.md#connecting-to-a-real-mcid).

## 1. Context
The Event Platform only calls MCID; it never changes it. Checked against the MCID repository on 24 Oct 2026, four things the platform needs do not exist there: reading submissions with a project key and a stable cursor,
creating inbound webhooks with a project key, Discord provisioning actions, and the event permission names. The first is the one change the MVP cannot start without. Each MCID API change also needs its docs page and a regenerated OpenAPI reference because MCID's CI fails when they drift.
This issue is meant to be copied into the MCID repository's tracker.

## 2. User Story
As the Event Platform backend,
I want MCID to expose project-key endpoints for submissions, webhooks and Discord actions, and the event permissions,
So that registrations, forms and events can run without manual bridges.

## 3. Functional Requirements
- [x] **M1** The system must let a project read its own inbound webhooks, list their submissions oldest first with an opaque stable cursor (limit up to 200, `dateFrom`, `dateTo`), and get one submission, authenticated by the project API key.
- [x] **M2** The system must let a project create and update its own inbound webhooks (name, slug, schema, optional reader roles) and rotate a secret, returning the signing secret once.
- [x] **M3** The system must let a project, within the servers it may access, create a category, channels and roles, grant and remove a role for a member, create an invite, and create, update and delete a scheduled event, each idempotent through an idempotency key.
- [ ] **M4** MCID must define the permissions `events.create`, `events.responses.read`, `events.email.send`, `events.review`, `events.checkin`, `events.templates.manage`, assign them to Discord roles in the admin panel, and register the Event Platform as a project (API key, redirect URI, access to the main server with the `check_permissions` scope).
- [x] Every new endpoint must answer `404` for a webhook or server that belongs to another project or is not accessible, as ingest does today.
- [x] Every read must be audited like the member reads, and the project rate limit must apply.
- [x] Every change must ship with its docs page and a regenerated OpenAPI reference.
- [x] The system must not change existing member-session endpoints.

## 4. User Flow
1. The Event Platform calls an M1 endpoint with its project key and the last cursor.
2. MCID checks the key, that the webhook belongs to the project, and returns the next page with a new cursor.
3. For M2 and M3 the platform sends the request with an idempotency key; a retry returns the first result.
4. For M4 an MCID admin configures the permissions and roles once per environment.

## 5. Frontend Requirements
- MCID admin panel: show the new permissions in the permission catalog and role assignment screens; show project-created webhooks next to admin-created ones; no change to the Event Platform web app.

## 6. Backend Requirements
- New project-key controllers under a distinct prefix (proposal: `/api/project/inbound-webhooks`) so the existing member-session routes of the same shape are untouched; reuse the existing service and guards (`ApiKeyGuard`, project scope checks).
- Cursor built from `receivedAt` and id, opaque to callers; oldest first.
- Discord actions through the existing bot with per-server scope checks and idempotency storage.
- Database: an idempotency record for M3 writes; no change to the submissions table.
- Documentation and OpenAPI updated for every endpoint.

## 7. API Contract
**Endpoint (M1):** `GET /api/project/inbound-webhooks/:id/submissions?cursor=&limit=100`

**Headers:** `X-API-Key: <project key>`

**Success response:** `200 OK`
```json
{
  "items": [ { "id": "sub_01", "payload": { "name": "Sara B.", "client_ref": "r_123" }, "receivedAt": "2026-11-20T09:58:00Z", "origin": "event-platform" } ],
  "nextCursor": "eyJyIjoiMjAyNi0xMS0yMFQwOTo1ODowMFoiLCJpIjoic3ViXzAxIn0"
}
```

**Endpoint (M2):** `POST /api/project/inbound-webhooks` with `{ "name": "…", "slug": "…", "schema": { "version": 1, "fields": [ … ] }, "allowedRoleIds": ["…"] }` → `201` with the webhook and `secret` (shown once).

**Expected errors:**
- `400` — invalid cursor, limit or schema.
- `401` — missing or invalid API key.
- `403` — scope not granted for the server.
- `404` — webhook or server belongs to another project or does not exist.
- `409` — slug already used in the project, or idempotency key reused with a different request.
- `429` — project rate limit.

## 8. Acceptance Criteria
- [x] Given a project key, when it lists submissions of its own webhook, then it receives them oldest first and the cursor resumes without skipping or repeating rows when new submissions arrive between pages.
- [x] Given a webhook of another project, then the answer is 404.
- [x] Given a project key, when it creates a webhook, then the secret is returned once and never again.
- [x] Given the same idempotency key sent twice for a Discord write, then one channel, role or event exists.
- [x] Given the six event permissions, then they appear in the catalog and can be assigned to Discord roles, and `permissions/check` answers for them.
- [x] Every read is audited, the rate limit applies, and each change has docs and a regenerated OpenAPI reference.

## 9. Out of Scope
The activity ledger endpoints (phase 2), file support on inbound webhooks, changes to existing member-session endpoints, MCID's own UI beyond the permission screens.

## 10. Dependencies and References
- Related Event Platform issues: 01, 03, 09, 11, 17.
- References: [api-endpoints](../../guides/backend/api-endpoints.md) section 2, MCID inbound webhooks PRD and auth integration docs in the MCID repository.

## 11. Definition of Done
- [x] Frontend (MCID admin panel) updated for the new permissions.
- [x] Backend implemented and tested in the MCID repository.
- [x] API contract verified against the Event Platform's client and fixtures.
- [x] Relevant automated tests pass in MCID, including its OpenAPI drift check.
- [x] Docs pages and OpenAPI reference updated.
