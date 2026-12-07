# How to add a backend module (the only way)

Reference implementation: `src/modules/event`. Copy its **shape**, not its columns.

1. **Scope check.** Find the scope ID (phase 1: S1-S19 in `guides/general/scope-and-spec.md`). Out of scope or an open decision -> stop and ask.
2. **Scaffold:** `pnpm --filter @hr-event/api new:module <kebab-name>`. It creates the three modules, table,
   interfaces, repository, domain, util, HTTP service, staff controller, DTOs, status-code block (next free
   hundred), a not-found exception, three specs, and registers the controller in
   `router.http.staff.module.ts`. Never create the folders by hand.
3. **Model the data.** Edit `tables/<name>.table.ts` from the spec's data model (Discord IDs as `text`,
   no foreign keys to members; unique indexes for idempotency). Then
   `pnpm --filter @hr-event/api db:generate -- --name <what>` (or
   `pnpm exec drizzle-kit generate --name <what>`) and commit the SQL. Applying it is the owner's step.
4. **Replace placeholders**, layer by layer, bottom-up:
   1. interfaces (`I<M>`, repository port) and repository queries
   2. exceptions + status-code members (reuse before adding; update the table in
      [exceptions-status-codes.md](exceptions-status-codes.md))
   3. domain rules (typed exceptions, transactions when more than one repository is involved)
   4. DTOs and util mapping; contract in `packages/contracts` when the web consumes it, plus a parity spec
   5. HTTP service, controller routes, router registration (already done by the generator)
5. **Specs** (test-first): domain (every rule + exception), HTTP service, util, parity spec, anything new in
   `common`. The e2e boot spec must still pass.
6. **Verify**, from the repo root:
   ```bash
   pnpm --filter @hr-event/api format
   pnpm turbo run lint typecheck test build
   pnpm --filter @hr-event/api build && DATABASE_URL=postgres://x PORT=4100 node apps/api/dist/main.js   # then curl the new route (401 expected: default deny)
   ```
7. **Docs.** If you added an environment variable, status-code block, scope or dependency, update the table in
   the relevant guide and `AGENTS.md` in the same change. `pnpm check:ai` verifies the cross-references.

## Cross-module needs

Need data or behaviour from another feature? Import **its domain module** in your domain module and inject its
**domain** (or exported util). Never its repository/table. If that creates a cycle, the boundary is wrong:
extract the shared concept into a third module or `src/common`, or move the orchestration into one domain.

## Definition of done

See [../general/definition-of-done.md](../general/definition-of-done.md).
