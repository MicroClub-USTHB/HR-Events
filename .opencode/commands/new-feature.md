---
description: Scaffold and build a web feature the only allowed way
---

Build the web feature `$ARGUMENTS`.

1. Ask `spec-guardian` which spec IDs this implements. Stop if it is out of scope, phase 2/3, or an open decision.
2. Read `guides/frontend/feature-modules.md` and `guides/frontend/data-layer.md`.
3. Run `pnpm --filter @hr-event/web new:feature $ARGUMENTS`. Do not create the folders by hand.
4. Fill the layers in the order the guide gives (contract, types, service, mappers, queries, mutations, components, barrel), then a thin route.
5. Load the matching TanStack skill before TanStack code (`guides/frontend/tanstack-skills.md`).
6. Write the tests first or alongside (`guides/frontend/testing.md`), then run `pnpm check`.
