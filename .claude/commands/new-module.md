---
description: Scaffold and build an API module the only allowed way
---

Build the API module `$ARGUMENTS`.

1. Ask `spec-guardian` which spec IDs this implements. Stop if it is out of scope, phase 2/3, or an open decision.
2. Read `guides/backend/how-to-add-a-module.md` and `guides/backend/architecture.md`.
3. Run `pnpm --filter @hr-event/api new:module $ARGUMENTS`. Do not create the folders by hand.
4. Model the table from the spec, generate the migration (`pnpm --filter @hr-event/api db:generate`), replace placeholders bottom-up, write the specs first, add the contract and parity spec if the web consumes it.
5. Run `pnpm check`, then boot the API and call the new route (`guides/backend/nest-wiring.md`). Hand `db:migrate` back to the owner.
