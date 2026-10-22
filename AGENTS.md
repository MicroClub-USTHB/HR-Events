# HR-Event

pnpm + Turborepo monorepo. Remote: https://github.com/MicroClub-USTHB/HR-Events.git

```
apps/web                    @hr-event/web, TanStack Start (React) front end, port 3000
apps/api                    @hr-event/api, NestJS 12 + Drizzle ORM (PostgreSQL), port 4000
packages/contracts          @hr-event/contracts, wire types shared by api and web (compiled, dependency-free)
packages/typescript-config  tsconfig presets (base, library, nestjs) extended by api and contracts
```

Layout and conventions are modelled on the sibling MCDI repo. Root scripts (all via `turbo run`):
`pnpm dev | build | lint | test | test:e2e | typecheck | clean`, plus `pnpm format` (Prettier; each app has its own `.prettierrc`).
Filter with `pnpm turbo run dev --filter=@hr-event/web`.
Every turbo task depends on `^build`, so `@hr-event/contracts` builds first. Change shared wire types there, never in a copy.
`turbo.json` uses `envMode: loose` (the API reads `DATABASE_URL` etc. at runtime). CI is `.github/workflows/ci.yml` (lint, typecheck, test, build).

## Scaffolding record

TanStack CLI command (run from `apps/`, app named `web`):

```
npx @tanstack/cli@latest create web --agent --package-manager pnpm --tailwind --add-ons tanstack-query,table
```

- `--tailwind` is deprecated and ignored (Tailwind v4 is always on).
- The CLI created its own `.git`, lockfile and `pnpm-workspace.yaml`; those were removed and the app was merged into the monorepo. `onlyBuiltDependencies` moved to the root.
- The CLI's own `intent install` step failed (needs an interactive terminal). It was completed by hand in `apps/web` (adds `apps/web/AGENTS.md` and `intent.skills` in `package.json`). Follow-up commands, run from `apps/web`:
  - `npx @tanstack/intent@latest install` (interactive terminal only; already done)
  - `npx @tanstack/intent@latest list` (works)
  - `npx @tanstack/intent@latest load <package>#<skill>` (e.g. `@tanstack/table-core#migrate-v8-to-v9`). Prefer these shipped skills over guessing library patterns.
- Nest app: `npx @nestjs/cli@latest new api --package-manager pnpm --skip-git --skip-install --strict`.

## Stack

- Web: React 19, TanStack Start/Router/Query/Table (v9), TanStack Intent, Tailwind v4, Zustand, Zod, Vite 8.
- API: NestJS 12 (ESM, Vitest, oxlint), `@nestjs/config`, `drizzle-orm` + `pg`, `drizzle-kit`.

## Web architecture (`apps/web/src`)

Feature-based; `@/*` and `#/*` both map to `src/*`.

- `routes/`: thin file-based routes (loader + component). `routeTree.gen.ts` is generated, never edit.
- `features/<feature>/{api,components,types,stores}` + `index.ts` barrel. No cross-feature imports; share through `shared/`.
- `shared/`: `components/{ui,common}`, `hooks`, `stores` (cross-feature UI only, e.g. `ui-store.ts`), `lib` (`api-client.ts`, `env.ts`, `utils.ts`), `styles/globals.css`, `types`.
- `integrations/tanstack-query/`: CLI-generated provider and devtools.
- `tests/`, `e2e/`: empty placeholders; no test runner installed on the web side yet.

Exists so far: `shared/lib/{api-client,env,utils}.ts`, `shared/types`, `shared/stores/ui-store.ts`, and the CLI demo moved to `features/demo` + `routes/demo/*`.
**Not created yet** (from the planned layout): `route-access.ts`, `access.ts`, `use-access.ts`, `cookies.ts`, `theme.ts` (the CLI ships `ThemeToggle` in `shared/components/common`), `_auth/`, `dashboard/`, `docs/` routes, `start.ts`, `components.json`, ESLint, Vitest/RTL/MSW.

## API architecture (`apps/api/src`)

- `db/schema.ts`: Drizzle schema. `events` is a **placeholder**; replace with the real model.
- `db/db.module.ts`: global module exporting the `DRIZZLE` token (`Database` type). Inject with `@Inject(DRIZZLE) db: Database`.
- `drizzle.config.ts`; scripts `db:generate | db:migrate | db:push | db:studio` (output in `apps/api/drizzle/`).
- CORS enabled for `WEB_ORIGIN` with credentials.
- Relative imports need the `.js` suffix (NodeNext ESM).

## Environment variables

| App | Var | Default / example |
| --- | --- | --- |
| web | `VITE_API_URL` | `http://localhost:4000` (Zod-validated in `shared/lib/env.ts`) |
| api | `DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/hr_events` (required) |
| api | `PORT` | `4000` |
| api | `WEB_ORIGIN` | `http://localhost:3000` |

Copy each `.env.example` to `.env`. `.env` is gitignored.

## Gotchas

- CLI pins `@tanstack/react-table` v9, but its generated demo used the v8 API. The demo was rewritten against v9 (`tableFeatures`, `useTable`, `table.FlexRender`). Do not copy v8 snippets; keep `features`/`columns`/`data` referentially stable.
- `apps/api` has no Dockerfile or DB container yet; you need a local PostgreSQL to run it.
- Turbo task config uses `tasks` (Turbo 2), not the older `pipeline`.
- Differences from MCDI: Nest 12 (ESM, Vitest, oxlint) instead of Nest 11 (CJS, Jest, ESLint); no shared `eslint-config`, Docker, or `pnpm` `overrides` pins yet.
- Commits: no `Co-Authored-By` / Claude attribution lines.

## Deployment notes

Not configured. TanStack Start deploy targets are described in the Intent skill `@tanstack/start-client-core#start-core/deployment`; pick a host before adding an adapter. The API builds to `dist/` (`pnpm --filter @hr-event/api build`, run with `start:prod`).

## Next steps

1. `cp .env.example .env` in both apps, start PostgreSQL, then `pnpm --filter @hr-event/api db:push`.
2. Replace the placeholder `events` schema and build the first feature end to end (Nest module -> `features/<feature>` in web).
3. Add auth (+ `route-access`/`useCan`), lint and test tooling, CI, and the remaining shared files listed above.
4. Make the first commit and push to `main` of the remote (not done; nothing is committed yet).
