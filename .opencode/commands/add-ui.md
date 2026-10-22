---
description: Add an mcoli-ui component to the web app
---

Add the mcoli-ui component(s) `$ARGUMENTS`.

1. In `apps/web`: `npx mcoli-ui@latest list` to confirm the exact names.
2. `npx mcoli-ui@latest add $ARGUMENTS`. Never write an `mc-*` component by hand (`guides/frontend/ui-mcoli.md`).
3. Use the `Mc*` exports from `src/shared/components/ui/`, then run `pnpm turbo run typecheck lint`.
