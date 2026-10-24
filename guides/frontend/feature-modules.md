# Building a feature

`features/events` is the reference: wire type in `packages/contracts`, UI type in `types/`, mapping in
`api/mappers.ts`, calls in `api/service.ts`, hooks in `api/queries.ts`/`mutations.ts`, UI in `components/`,
public surface in `index.ts`.

## Steps (the only way)

1. **Scope.** Find the scope ID (phase 1 only, S1-S14 in `guides/general/scope-and-spec.md`). Out of scope / open decision -> stop and ask.
2. **Scaffold:** `pnpm --filter @hr-event/web new:feature <kebab-name>`.
3. **Contract.** Add or change the wire type in `packages/contracts/src` (camelCase, ISO strings for dates,
   `null` for absent), rebuild it (`pnpm --filter @hr-event/contracts build`). The API owns the real shape; align
   with `apps/api` (see its DTO).
4. **Types.** `types/index.ts` holds UI types (real `Date`s, derived flags like `archived`). Never export wire types from the feature.
5. **API layer** (see [data-layer.md](data-layer.md)): `keys.ts` -> `service.ts` -> `mappers.ts` -> `queries.ts` ->
   `mutations.ts`. Mutations invalidate through the key factory.
6. **Components.** Compose mcoli-ui + `DataTable`. Components get data through props or the feature's hooks, never
   call `apiClient`. Export through `components/index.ts`.
7. **Barrel.** `index.ts` exports components, hooks, `queryOptions` factories (for route loaders), key factory and
   public types. **Never** `service.ts` or `mappers.ts`.
8. **Route.** A thin file under `routes/dashboard/` (prefetch with `queryClient.ensureQueryData(...)` in the
   loader; render a feature component). Add its entry to `route-access.ts` (once the guard exists: unlisted = denied).
9. **Tests** (`tests/features/<f>/...`): mappers (pure), service via MSW, components via RTL.
10. `pnpm turbo run lint typecheck test build`.

## What a feature must not do

- import another feature, or `shared/` importing it;
- own server data in Zustand;
- call `fetch`/`axios`; put fetching in effects;
- re-export wire types;
- contain route definitions (`createFileRoute`) in `features/`;
- gate permissions by hiding UI only (the API enforces; the UI adapts via `useCan` once F11 exists).

## Cross-feature needs

Two features need the same component/hook/type -> move it to `shared/` (and give it a test). A feature needs
**data** of another feature -> the route composes both features (route-level composition) or the shared piece
moves to `shared/`. Never import across features.
