# Backend testing (Vitest)

`pnpm --filter @hr-event/api test` (Vitest + `unplugin-swc` so decorators and aliases work).
Coverage report: `pnpm --filter @hr-event/api test:cov`.

## Layout

`test/` **mirrors `src/`** exactly: `src/modules/event/domains/event.domain.ts` ->
`test/modules/event/domains/event.domain.spec.ts`. The only spec without a source twin is
`test/app/app.e2e.spec.ts`. Specs use path aliases (never relative imports) and end in `.spec.ts`.
`check:arch` fails when a spec has no twin or when a domain, HTTP service, util, guard, pipe or filter has no spec.

## What to test per layer

| Layer | Test | Mock |
| --- | --- | --- |
| Domain | every rule and branch: happy path, each typed exception, "repository not called" on rejection | repository (`vi.fn()` object cast `as unknown as EventRepository`) |
| HTTP service | mapping to response DTOs, pagination metadata kept, params passed through | domain, `PaginationService` |
| Util | pure input -> output, edge values (null, dates) | none |
| Guard / pipe / filter | allow/deny, error envelope, status codes | `ExecutionContext` / `ArgumentsHost` stubs |
| Kit service | pure logic (`PaginationService`, `DatabaseUtil`) | none |
| Controller, repository, module, table, enum, interface | **not unit-tested** (excluded from coverage). Behaviour is covered by the HTTP service/domain specs and the e2e boot spec; repositories also by the [integration specs](#integration-specs) | |
| Contracts | a **parity spec** per wire DTO: `expectTypeOf<ApiDto>().toExtend<ContractDto>()` | |
| Whole app | `app.e2e.spec.ts` boots the real module graph with a dummy `DATABASE_URL` (the pool is lazy) and checks the error envelope | none |

## Integration specs

`pnpm --filter @hr-event/api test:int` (or `pnpm test:int` from the root) runs `test-int/**/*.int.spec.ts`
against a real PostgreSQL. Start it once per machine: `docker compose up -d`.

- Connection: `DATABASE_URL_TEST`. The global setup refuses any database whose name does not end in `_test`,
  stops with the `docker compose up -d` instruction when the server is unreachable, then drops the schemas
  and applies the committed migrations before the first spec runs.
- Layout: `test-int/` mirrors `src/` like `test/`, but specs end in `.int.spec.ts`. They are **not** part of
  `pnpm test` (unit runs must pass with no database) and are part of `pnpm check` and CI (after the unit tests).
  *Exception:* cross-module milestone rehearsal suites in `test-int/gate/` (e.g. `mvp-gate.int.spec.ts`) do not
  mirror a single module.
- Isolation: every `it` wraps its body in `withIsolatedDatabase` (`@testint/support/isolation`) — one
  transaction per test, rolled back afterwards, so specs leave no data behind and files can run in parallel.
  Its `withTransaction` mirrors the real service (savepoint, rolled back on error). Concurrency behaviour
  (`FOR UPDATE SKIP LOCKED`, two racing transactions) needs a second connection — open another pool in the spec.
  *Exception:* `test-int/gate/` exercises multi-stage lifecycle flows across HTTP calls and background workers, so
  it provisions and migrates its own dedicated schema (e.g. `mvp_gate`) cleaned up on teardown rather than
  wrapping every `it` in `withIsolatedDatabase`.
- What they prove: what fakes cannot — constraints, transactions, locking and the real query behaviour of
  repositories. Pattern: `test-int/modules/event/repositories/event.repository.int.spec.ts`.

## Rules

1. **Test-first for behaviour**: write the failing spec for the rule, then the code. A bug fix starts with a
   spec that reproduces it.
2. One behaviour per `it`; the name states the behaviour (`'rejects an event that ends before it starts'`).
3. Assert **observable results** (returned value, thrown exception class, mock call args), not implementation steps.
4. No database, no network, no real clock in unit specs: pass `Date` values in, mock collaborators.
5. Never weaken or delete a spec to make a change pass. If a rule changed, change the spec on purpose.
6. A spec that needs an environment variable sets it itself before importing the app (dynamic `import()`).
7. `pnpm test` must pass with **no** external service running.
8. Do not test framework behaviour (that Nest routes) or third-party libraries (that zod parses).

## Boot verification

`tsc` and Vitest do not catch a broken `imports:/providers:/exports:` graph. Changing any module array is
verified by `test/app/app.e2e.spec.ts` plus a real boot (see [nest-wiring.md](nest-wiring.md)).
