---
description: Run the full quality gate and the guardian reviews
---

Run, in order, and report each result honestly:

1. `pnpm check` (see `guides/general/quality-gates.md`).
2. Delegate the current diff to `architecture-guardian`, `backend-guardian`, `ui-guardian`, `state-architect` and `spec-guardian` as relevant.

Fix what is wrong, or list what you could not fix. Do not claim success if any step failed or was skipped.
