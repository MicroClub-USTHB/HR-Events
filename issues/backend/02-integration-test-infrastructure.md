# [FEATURE] Integration test infrastructure (real PostgreSQL) (backend)

## 1. Context
The queue claim (`FOR UPDATE SKIP LOCKED`), the conditional check-in update, the cursor transaction and the unique constraints cannot be proven with fakes.
The repository guide lists integration tests as not built. Owner approved a real PostgreSQL for tests on 24 Oct 2026 (local `docker-compose.yml` and a CI service container).

## 2. User Story
As a backend developer,
I want repository tests that run against a real database in one command and in CI,
So that constraints, transactions and locking behave in tests exactly as in production.

## 3. Functional Requirements
- [ ] `docker-compose.yml` at the repo root starts PostgreSQL for development and tests (separate databases `hr_events` and `hr_events_test`).
- [ ] A `test:int` task runs `*.int.spec.ts` files against `DATABASE_URL_TEST`, applying the committed Drizzle migrations to a clean schema before the run.
- [ ] Each integration spec runs in isolation (a transaction rolled back, or truncated tables) and can run in parallel with other files.
- [ ] CI starts a PostgreSQL service container and runs `test:int` after the unit tests.
- [ ] `pnpm check` includes `test:int`; a developer without a database gets a clear message that names `docker compose up -d`.
- [ ] The system must refuse to run integration tests against any database whose name does not end in `_test`.
- [ ] A first integration spec covers the existing `event` repository (create, get, list with paging) as the pattern for later modules.

## 4. User Flow
1. The developer runs `docker compose up -d`.
2. They run `pnpm --filter @hr-event/api test:int`.
3. Migrations are applied, specs run, results are printed.
4. In CI the same command runs against the service container.

## 5. Frontend Requirements
No frontend work in this issue.

## 6. Backend Requirements
- **Endpoints:** none.
- **Tooling:** a Vitest project for integration specs, a global setup that migrates, a helper that provides a `DatabaseService` bound to the test database.
- **Configuration:** `DATABASE_URL_TEST` in `.env.example`, the AGENTS table and the config guide.
- **CI:** edit the workflow (service container, health check, env), keep the install and approval steps untouched.
- **Documentation:** the testing guide gets an "integration specs" section; the README getting-started gets the compose step.
- **Database:** none new.

## 7. API Contract
No HTTP endpoint. Developer-facing contract:

```bash
docker compose up -d
pnpm --filter @hr-event/api test:int
```

**Expected failures:**
- Database unreachable — the run stops with a message naming the compose command.
- `DATABASE_URL_TEST` points at a database not ending in `_test` — the run refuses to start.

## 8. Acceptance Criteria
- [ ] Given a running database, when `test:int` runs twice in a row, then both runs pass and leave no data behind.
- [ ] Given no database, when `pnpm check` runs, then it fails with the instruction to start it, not a stack trace.
- [ ] Given a URL whose database name does not end in `_test`, when `test:int` starts, then it refuses.
- [ ] Given the CI workflow, when it runs on a pull request, then the integration specs run against the service container and pass.
- [ ] The event repository spec proves creation, lookup and paging against real PostgreSQL.

## 9. Out of Scope
Integration specs for modules that do not exist yet (each module's issue adds its own), end-to-end browser tests, seed data.

## 10. Dependencies and References
- Related issues: 01; every later backend issue uses this.
- References: [testing guide](../../guides/backend/testing.md), [repository pattern](../../guides/backend/repository-pattern.md).

## 11. Definition of Done
- [ ] Frontend: not applicable.
- [ ] Backend tooling implemented and the event repository spec passes.
- [ ] CI runs `test:int` green.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Guides and README updated.
