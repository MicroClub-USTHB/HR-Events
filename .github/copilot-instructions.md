# Copilot instructions

Follow `AGENTS.md` (repo root) and the nearest `apps/*/AGENTS.md`. They are short entry points; every rule lives in
`guides/` (start at `guides/README.md`). Scope is phase 1 of `guides/general/scope-and-spec.md` only.
Create features and modules with the generators (`pnpm --filter @hr-event/web new:feature`, `pnpm --filter @hr-event/api new:module`),
stay inside the fixed stack, and run `pnpm check` (`check:ai`, `format:check`, then lint, typecheck, test, test:int and build) before you finish.
Commits: `<type>(<scope>): <description>`, no attribution trailers.
