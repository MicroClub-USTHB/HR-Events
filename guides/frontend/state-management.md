# State management

Pick the owner of a piece of state by **what it is**, in this order.

| State | Owner | Where |
| --- | --- | --- |
| Data from the API | **TanStack Query** | `features/<f>/api/queries.ts` |
| Filters, pagination, sort, active tab, selected id (anything shareable/bookmarkable/refresh-safe) | **URL search params** | route `validateSearch` (zod) |
| Cross-feature UI state (sidebar open, theme) | **Zustand** | `shared/stores/<name>-store.ts` |
| Client UI state of one feature (wizard step, draft form builder) | **Zustand** | `features/<f>/stores/<name>-store.ts` |
| Transient UI state (modal open, input text, hover) | `useState` / `useReducer` | the component |
| External browser state (theme in localStorage, media query) | `useSyncExternalStore` | `shared/lib/theme.ts` pattern |
| Derived values | computed during render / `useMemo` | never stored |

## Rules

1. **Never put server data in Zustand** and never put UI state in the Query cache.
2. One source of truth per fact. If two places hold the same data, delete one.
3. No `useEffect` to sync state between stores or from props: derive during render. (`setState` in an effect is a lint error.)
4. Zustand stores are small, flat, typed, and expose actions next to state. Select with selectors
   (`useUiStore(s => s.sidebarOpen)`) to avoid whole-store re-renders. No `persist` of server data.
5. Prop drilling beyond two levels -> a store, context, or composition (children/slots), not copy-passing.
6. Anything that should survive a refresh or be shareable lives in the URL, not in a store.
7. Form state is local (`useState`) with zod validation on submit; the draft of a large builder (form builder, F3)
   may live in a feature store. The server remains the source of truth after save.
8. localStorage/sessionStorage access is confined to `shared/lib` (checked).

## Zustand template

```ts
import { create } from 'zustand'

interface UiState {
  sidebarOpen: boolean
  toggleSidebar: () => void
}

export const useUiStore = create<UiState>(set => ({
  sidebarOpen: true,
  toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
}))
```

## Anti-patterns to flag in review

Server data in a store; query cache as a UI store; duplicate state; `useEffect` copying state; string-literal query
keys; fetching in effects; global state for something one component owns; storing derived data.
