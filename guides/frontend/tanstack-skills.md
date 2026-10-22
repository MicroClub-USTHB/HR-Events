# TanStack skills (always current)

TanStack packages ship **Intent skills** inside the npm package, so they match the installed version. Your memory of
TanStack APIs is outdated (Table is v9; Router/Start change fast). **Load the skill before writing TanStack code.**

```bash
# run from the REPOSITORY ROOT
pnpm exec intent list                         # discover skills
pnpm exec intent load <package>#<skill>       # print one SKILL.md
pnpm exec intent stale                        # drift report
```

> Run it from the repo root. Inside `apps/web`, `@tanstack/devtools-vite` ships a binary with the same name that
> shadows the real one and crashes.

## Which skill when

| Task | Load |
| --- | --- |
| Search params, loaders, data loading, guards, type safety | `@tanstack/router-core#router-core/search-params`, `.../data-loading`, `.../auth-and-guards`, `.../type-safety` |
| Server functions, middleware, execution model (what runs where), env safety | `@tanstack/start-client-core#start-core/server-functions`, `.../middleware`, `.../execution-model` |
| Deployment | `@tanstack/start-client-core#start-core/deployment` |
| Tables | `@tanstack/table-core#core`, `@tanstack/react-table#getting-started` (and `table-state`, `table-features` as needed) |
| Devtools | `@tanstack/devtools#devtools-app-setup` |

Query v5 patterns (key factories, `queryOptions`, invalidation) are documented in
[data-layer.md](data-layer.md); load the Query skills if `intent list` shows them for the installed version.

## Table v9 gotchas

`tableFeatures`, `useTable`, `table.FlexRender`; no `getCoreRowModel`/`useReactTable`. Register features before
their row-model slots. Rows must be records/arrays. Keep `features`/`columns`/`data` referentially stable.

## Keeping skills current

- The skills update when the packages update: `pnpm up -r "@tanstack/*"`, then `pnpm exec intent list`.
- `intent hooks` (installed for Claude Code) nudges agents to load skills; `apps/web/AGENTS.md` holds the Intent block.
- If `intent stale` reports drift on a skill, tell the owner; do not hand-copy skill text into the repo (it would rot).
- If the official docs and a shipped skill disagree, the installed package version wins; note it to the owner.
