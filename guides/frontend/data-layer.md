# Data layer: apiClient, services, queries

## The one axios instance

`src/shared/lib/api-client.ts` is configured **once** and used everywhere:

- `baseURL` = `env.VITE_API_URL` (Zod-validated), `withCredentials: true` (session cookie).
- Request interceptor forwards the incoming request cookie during **SSR** via `createIsomorphicFn().server(...)`
  (`getRequestHeader('cookie')`); no-op in the browser.
- Response interceptor converts every failure to `ApiError { status, message, body }` (`status 0` = network) and, on
  **401**, redirects to `/login` once (a module flag dedupes concurrent 401s). There is no refresh-token flow:
  the session is a cookie issued after MCID sign-in.
- To change behaviour for all calls (a header, a retry rule, error mapping), change it **there**. Never pass
  per-call config to work around it, never create a second instance, never import `axios` elsewhere.

## Per-feature layers

```
service.ts   raw HTTP, returns wire data            (the ONLY file importing apiClient)
mappers.ts   wire type -> UI type (and UI -> wire)  (pure, unit-tested)
keys.ts      query key factory                      (single source of keys)
queries.ts   queryOptions() factories + useXxx      (selects/maps data)
mutations.ts useMutation hooks + invalidation
```

```ts
// service.ts: unwrap the envelope, no mapping, no React
get: (id: string) =>
  apiClient.get<ApiResponse<EventDto>>(`/v1/staff/event/get/${id}`).then(res => res.data.data),

// queries.ts: reusable by hooks AND route loaders
export const eventDetailOptions = (id: string) =>
  queryOptions({ queryKey: eventKeys.detail(id), queryFn: () => eventsService.get(id), select: toHrEvent })
export const useEvent = (id: string) => useQuery(eventDetailOptions(id))
```

Rules:

1. **Keys** are hierarchical arrays from the factory: `all > lists > list(filters)`, `details > detail(id)`. No
   string-literal keys elsewhere. Include every variable the query depends on (filters, ids).
2. **`queryOptions()` is the unit of reuse.** Hooks wrap it; route loaders call
   `queryClient.ensureQueryData(options)`. The cache is the single source of truth: do not copy query data into
   state (no `useEffect(() => setX(data))`).
3. **Map in `select`** (or in the service chain), not in components. `select` is memoised by Query.
4. **Mutations** invalidate through the key factory (`invalidateQueries({ queryKey: eventKeys.lists() })`). Use
   optimistic updates only with a rollback and only where the spec's UX needs it.
5. **Pagination** is offset-based for staff lists: `page`, `pageSize` in the key and in the URL search params.
   Use `placeholderData: keepPreviousData` to avoid flicker between pages.
6. **Errors**: components read `query.error` (an `ApiError`) and show it with an error state; a 422 body contains
   `errors: { path, message }[]` to attach to form fields. Do not `try/catch` around `useQuery`.
7. **Stale/gc times** are set deliberately per query when the default (0) is wrong (rarely-changing data); not globally.
8. **Wire shape** comes from `@hr-event/contracts`. The API is camelCase; dates are ISO strings turned into `Date`
   in the mapper. Never trust a response without the contract type.
9. **Env**: only `VITE_*` through `shared/lib/env.ts`. No secrets reach the web bundle.
10. **Upload / files** are disabled until MCID supports files on inbound webhooks (spec F3): do not build them.

## SSR notes (TanStack Start)

Loaders run on the server during SSR **and** on the client during navigation (isomorphic). Fetching from a loader
through `apiClient` is fine (the cookie is forwarded on the server); secrets/process env are not available on the
client. Anything that must stay server-only uses `createServerFn`. Load the `start-core/execution-model` skill
before writing server-only code ([tanstack-skills.md](tanstack-skills.md)).
