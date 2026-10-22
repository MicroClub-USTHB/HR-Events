---
name: tanstack-intent
description: Load the current, package-shipped TanStack skills before writing Router, Start, Query, Table or Devtools code. Use for any TanStack-specific change.
---

# TanStack skills (always current)

Full workflow and the task-to-skill table: `guides/frontend/tanstack-skills.md`.

1. From the **repository root**: `pnpm exec intent list`.
2. Load the one matching your task: `pnpm exec intent load <package>#<skill>`.
3. Follow it. Keep skills current by keeping the packages current; report drift (`pnpm exec intent stale`) to the owner.
