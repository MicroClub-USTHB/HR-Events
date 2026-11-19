# Quality gates

Everything that can be checked mechanically is. CI runs the same commands as you.

## Commands (from the repository root)

| Command | What it proves |
| --- | --- |
| `pnpm check:ai` | the AI/guide ecosystem is self-consistent (links, paths, scripts, mirrors, hooks, stack lists, env tables) |
| `pnpm turbo run lint` | oxlint (strict, type-aware) + architecture checkers (`check:arch` in web and api) |
| `pnpm turbo run typecheck` | `tsc --noEmit` per package (builds `contracts` first) |
| `pnpm turbo run test` | Vitest: api (domain/service/util/guard/pipe/filter specs + boot e2e), web (mappers, api client, components) |
| `pnpm turbo run test:int` | api integration specs against real PostgreSQL (needs `docker compose up -d`) |
| `pnpm turbo run build` | api (SWC) and web (Vite) production builds |
| `pnpm format:check` | Prettier, per-app config |
| **All of it** | `pnpm check:ai && pnpm format:check && pnpm turbo run lint typecheck test test:int build` |

Per package: `pnpm --filter @hr-event/web check:arch`, `pnpm --filter @hr-event/api check:arch`,
`pnpm --filter @hr-event/api format`, `pnpm --filter @hr-event/web format`.

## What is enforced where

| Concern | Enforced by |
| --- | --- |
| Folder/layer/naming/cross-module rules | `apps/api/scripts/check-architecture.mjs`, `apps/web/scripts/check-architecture.mjs` |
| `any`, console, `==`, unused vars, hooks rules, a11y, default exports, import cycles | oxlint (`.oxlintrc.json` per app) |
| Type safety, `import type`, unused locals | `tsc` (strict, `verbatimModuleSyntax`) |
| Behaviour | Vitest |
| Wiring (DI graph) | `test/app/app.e2e.spec.ts` + a real boot |
| Contracts parity api <-> contracts | `event.dto.spec.ts`-style parity specs |
| Formatting | Prettier |
| Guides/AGENTS/agents/hooks consistency | `pnpm check:ai` |
| Commit format and no attribution | `.githooks/commit-msg` |
| Protected files, post-edit architecture check, guide context | Claude Code hooks (`.claude/settings.json`) |

## Rules

- A change is not done until the full gate passes. Report failures with the output.
- **Never** disable a rule, delete a check, loosen a threshold, add `--no-verify`, or use inline lint-disable to get green.
  If a rule is wrong, tell the owner; the owner changes the rule (and its guide) deliberately.
- `lint` is read-only for oxlint (no `--fix`); formatting is Prettier's job.
- New rule = new check where it can be mechanical, plus the guide text, plus a negative probe proving the check fires
  (see [ai-workflow.md](ai-workflow.md)).

## CI

`.github/workflows/ci.yml`: install (frozen lockfile), `check:ai`, `format:check`, then `turbo run lint typecheck test build`
with `VITE_API_URL` set, then `turbo run test:int` against a `postgres:17-alpine` service container (health-checked,
`DATABASE_URL_TEST` in env). The API e2e spec needs no database (the pool is lazy).
Node comes from `.nvmrc`. A new push to a PR cancels that PR's older run; pushes to `main` and `dev` are never
cancelled. `.github/dependabot.yml` opens weekly npm and GitHub Actions update PRs against `dev`.
