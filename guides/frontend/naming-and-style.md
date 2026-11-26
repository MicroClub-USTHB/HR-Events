# Frontend naming and code style

Prettier (no semicolons, single quotes, trailing commas) and oxlint run in CI. Do not fight them.

## File names (checked)

| Kind | Rule | Example |
| --- | --- | --- |
| React component file | `PascalCase.tsx` in a `components/` folder (+ `index.ts` barrel) | `EventsTable.tsx` |
| Everything else | `kebab-case.ts(x)` | `api-client.ts`, `route-access.ts` |
| Hook file | starts with `use-` | `use-debounce.ts` (exports `useDebounce`) |
| Store file | ends with `-store.ts` | `ui-store.ts` (exports `useUiStore`) |
| Feature API files | fixed names | `keys.ts service.ts mappers.ts queries.ts mutations.ts` |
| Route files | TanStack file-route conventions | `__root.tsx`, `index.tsx`, `events.$id.tsx` |
| Test | mirrors the source path under `tests/`, ends `.test.ts(x)` | `tests/features/events/api/mappers.test.ts` |
| mcoli-ui primitives | generated `mc-*.tsx` in `shared/components/ui` | never hand-edited |

## Identifiers

- Components, types, interfaces: PascalCase. Types for UI models are plain names (`HrEvent`); wire types come from
  `@hr-event/contracts` (`EventDto`).
- Query keys: `<feature>Keys` factory. Query options: `<feature><Thing>Options`. Hooks: `use<Thing>`.
- Constants: PascalCase or camelCase consts are fine; env keys `VITE_*` in `UPPER_SNAKE`.
- Booleans read as questions: `isOpen`, `hasError`, `canEdit`.
- Do not name a type `Event` (shadows the DOM type): the events feature uses `HrEvent`.

## TypeScript

- `strict`. **No `any`** (oxlint error). Use `unknown` and narrow. The single exception is the Table v9 column
  type in `DataTable.tsx` (declared in `.oxlintrc.json`); do not copy it elsewhere.
- No non-null assertion `!`. No `as` casts to silence errors.
- `import type` for type-only imports (lint-enforced).
- Named exports. Default exports only where a tool requires them (`vite.config.ts`, `src/integrations/**`).
- Explicit return types on exported non-component functions; infer inside.
- Prefer discriminated unions to flag soup; model loading/error through Query state, not `useState`.

## React

- Function components, hooks at the top level, no hooks in conditions (lint-enforced).
- Effects synchronise with **external systems** only (subscriptions, DOM, timers). Not for deriving state, not for
  data fetching (Query does that), not for copying props to state. `setState` in an effect body is a lint error:
  derive during render, or use `useSyncExternalStore` (see `ThemeToggle`).
- Keys are stable ids, never array indexes (lint-enforced).
- Keep components small: when JSX nests deeper than ~3 levels or a file passes ~150 lines, split by responsibility.
- Memoise only when measured. Table `features`/`columns`/`data` must be referentially stable (module scope or `useMemo`).

## Imports

- Alias `@/...` for everything under `src`; relative imports only within the same folder (`./`, `../types`).
- Order: external, `@/shared`, `@/features`, relative. One import per module.

## Comments

Default none. Comment a non-obvious **why** only. No commented-out code, no changelog comments.
`TODO(owner-or-issue)` allowed with a reason.

## Colours and classes

Token classes only, `cn()` for conditional merges, no `dark:` colour overrides, no arbitrary hex/rgb.
See [ui-mcoli.md](ui-mcoli.md).
