# [FEATURE] Platform foundation: MCID client, secrets, workers, email seam (backend)

## 1. Context
Every module depends on the same four capabilities that do not exist yet: talking to MCID, keeping a webhook secret safe, running background jobs
without Redis, and sending email through a swappable provider. Building them once in the kit (`src/common`) keeps the feature modules small and the
MCID contracts verifiable in one place. This issue builds the kit only; no feature uses it yet.

## 2. User Story
As a backend developer,
I want one tested kit for MCID calls, secret encryption, interval jobs and an email sender,
So that every feature module can use them without re-solving transport, failure handling or security.

## 3. Functional Requirements
- [ ] `src/common/mcid` exposes one service per contract: auth (SSO URL, code exchange), permissions (check, check-batch, member permission list), members
      (lookup), webhooks (send a signed submission; list, create, update and read submissions once MCID has them), Discord actions.
- [ ] Every request sends the project key in `X-API-Key`, uses `fetch` with an `AbortSignal` timeout, and parses the response with zod at the boundary.
- [ ] A network failure, timeout or 5xx becomes `McidUnavailableException` (503); an unexpected response shape becomes a typed bad-response exception;
      a 401/403 becomes a typed unauthorised exception. Only idempotent calls retry.
- [ ] The webhook signature `t=<unix>,v1=<hmac-sha256 of "t.<raw body>">` is built at send time, so every attempt carries a fresh timestamp.
- [ ] A secret service encrypts and decrypts with AES-256-GCM (`node:crypto`) using `SECRETS_ENCRYPTION_KEY`; ciphertext carries its own nonce and tag.
- [ ] `src/common/worker` registers named interval jobs, skips a tick while the previous run of the same job is still running, starts on bootstrap, stops
      on shutdown after the running job finishes, and does nothing when `WORKERS_ENABLED=false`.
- [ ] `src/common/email` defines the sender interface (`send({ to, subject, html, attachments?, idempotencyKey })`) and a `log` sender; the application
      **refuses to start in production** when `EMAIL_PROVIDER=log`.
- [ ] `@nestjs/throttler` is installed and configured globally with a named policy for public routes.
- [ ] A fake MCID (a small local server used by tests and by `pnpm dev` when no real MCID is available) implements every contract the client calls.
- [ ] The system must never log the API key, a webhook secret or a request or response body.
- [ ] The `new:module` generator supports a kit mode and a no-table mode, and `check:arch` still passes on the output.

## 4. User Flow
1. A developer injects `McidPermissionService` into a domain or guard.
2. The service calls MCID with the project key and a timeout.
3. On success it returns a typed, zod-validated value; on failure it throws the typed exception.
4. For a background job, a feature registers a handler with the worker; the worker runs it every interval and never overlaps two runs.

## 5. Frontend Requirements
No frontend work in this issue.

## 6. Backend Requirements
- **Endpoints:** none.
- **Configuration:** add the variables to the zod env schema, `.env.example`, the AGENTS table and the config guide in the same change:
  `MCID_BASE_URL`, `MCID_API_KEY`, `MCID_PROJECT_ID`, `MCID_SERVER_ID`, `MCID_REDIRECT_URI`, `SECRETS_ENCRYPTION_KEY`, `WORKERS_ENABLED`,
  `QUEUE_INTERVAL_SECONDS`, `PULL_INTERVAL_SECONDS`, `EMAIL_PROVIDER`.
- **Packages:** `@nestjs/throttler` and `qrcode` (approved 24 Oct 2026); add both to the stack list in the architecture guide in this change.
- **Verification:** read the real MCID contracts in the MCID repository (`apps/api`) before writing each service and keep the zod fixtures next to the specs.
- **Errors:** a status-code block for the MCID kit failures; exceptions follow the exceptions guide.
- **Database:** none.

## 7. API Contract
No HTTP endpoint. The contract is the kit's public surface plus the MCID calls it makes. Example, the batch permission check:

**MCID request:** `POST {MCID_BASE_URL}/api/permissions/check-batch` with header `X-API-Key`

```json
{ "discordId": "123456789012345678", "serverId": "987654321098765432", "permissions": ["events.review", "events.checkin"], "mode": "ANY" }
```

**Service result:** a typed boolean (or the matched permissions), never the raw body.

**Expected errors (thrown, mapped by the global filters):**
- `503` — MCID unreachable or timed out.
- `502` — MCID answered with a shape the zod schema rejects.
- `401` / `403` — MCID refused the project key or the scope.

## 8. Acceptance Criteria
- [ ] Given MCID does not answer within the timeout, when a service is called, then `McidUnavailableException` is thrown and nothing sensitive is logged.
- [ ] Given MCID answers with an unexpected shape, when it is parsed, then a typed bad-response exception is thrown.
- [ ] Given the same body and two different send times, when it is signed, then the two signatures differ and each verifies with the formula above.
- [ ] Given a secret is encrypted and decrypted, then the original value comes back; a tampered ciphertext fails to decrypt.
- [ ] Given a job takes longer than its interval, when the next tick fires, then it is skipped; given shutdown, then the running job finishes first.
- [ ] Given `NODE_ENV=production` and `EMAIL_PROVIDER=log`, when the app starts, then it exits with a clear error.
- [ ] The fake MCID answers every contract the client calls, and the client specs run against it.
- [ ] `pnpm check` is green and the boot e2e spec still passes.

## 9. Out of Scope
Sessions, guards and permission decorators (issue 03), queue tables and their handlers (issues 10, 11, 16), a real Gmail sender (provider decision #2),
Discord endpoints MCID does not have yet (the client declares them behind the fake only).

## 10. Dependencies and References
- Design: [module-map](../../guides/backend/module-map.md), contracts in [api-endpoints](../../guides/backend/api-endpoints.md).
- Related issues: 03, 10, 11, 16, 18 (MCID changes; the fake stands in until they land).

## 11. Definition of Done
- [ ] Frontend: not applicable.
- [ ] Backend implemented and tested (client, secrets, worker, email seam, throttler, fake MCID).
- [ ] API contract verified against the MCID repository for every contract that exists there.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Guides updated: stack list, config guide, status-code table, AGENTS env table, `.env.example`.
