# Frontend architecture (apps/web)

TanStack Start (React 19, Vite) staff panel. **Feature-based**, with thin routes. Stack and rules are fixed.

## Stack (fixed)

React 19 · TanStack Start · TanStack Router (file-based) · TanStack Query v5 · TanStack Table **v9** · TanStack
Intent (agent skills) · Zustand · axios (one instance) · Zod · Tailwind v4 · mcoli-ui (shadcn registry on Base UI)
· lucide-react · sonner (toasts, only through mcoli-ui `mc-sonner`) · dnd-kit (`@dnd-kit/core` + `sortable` + `utilities`, reorderable lists,
with its keyboard sensor) · TypeScript strict · Vitest + React Testing Library + MSW · oxlint + Prettier.
Forbidden alternatives (checked by `check:arch`): Redux, SWR, MobX, Jotai/Recoil/Valtio, styled-components/emotion, Next.js,
react-router-dom, MUI/Chakra/antd, moment.

<!-- forbidden-deps:web
@chakra-ui/react @emotion/react @emotion/styled @mui/material @reduxjs/toolkit antd jotai mobx moment next react-redux react-router-dom recoil redux styled-components swr valtio
-->

Need something outside this list (a form library, a date library)?
**Ask first**; do not install it.

Owner-approved additions to the stack: `qr-scanner` (QR decoding from the camera on the check-in page only, issue #25;
loaded on demand so it stays out of the other pages).

## Tree

```
src/
├── routes/                    thin file-based routes: loader + component only
│   ├── __root.tsx             <html>, theme init script, devtools (header/footer belong to the landing page)
│   ├── index.tsx              landing
│   ├── _auth/                 pathless layout: login.tsx, no-access.tsx (the MCID callback is the API's)
│   ├── f.$slug.tsx            public registration form (S7): no guard, no dashboard chrome, fetch on the client
│   └── dashboard/             route.tsx = shell + beforeLoad auth/access guard; <feature>.tsx, or with a detail page
│                              <feature>.index.tsx (the list) + <feature>.$id.tsx (e.g. events.index.tsx, events.$eventId.tsx)
├── features/<feature>/        self-contained; NO cross-feature imports
│   ├── api/{keys,service,mappers,queries,mutations}.ts
│   ├── components/ (+ index.ts)
│   ├── types/index.ts
│   ├── stores/                optional, feature-local Zustand
│   ├── lib/                   optional, helpers only this feature uses (e.g. events/lib/date.ts)
│   └── index.ts               public barrel
├── shared/
│   ├── components/ui/         mcoli-ui primitives (mc-*), added only by the mcoli CLI
│   ├── components/common/     DataTable, ThemeToggle, Header, Footer, LandingHero (+ LandingPreview, LandingFlow, LandingTour, LandingDemo, LandingFeatures, LandingAccess, Reveal), AppSidebar, DashboardTopBar, MobileNav, UserMenu,
│   │                          AccessProvider, DashboardSkeleton, DashboardError, BrandMark, BrandPanel, StatePill, ErrorBoundary, EmptyState, ConfirmDialog, Pager, PageHeader, ...
│   ├── hooks/  stores/        cross-feature only (use-can.ts: useCan, usePermissions)
│   ├── lib/                   api-client.ts, env.ts, theme.ts, utils.ts (cn), route-access.ts, access.ts, hard-redirect.ts
│   ├── styles/globals.css     Tailwind v4 + mcoli-ui light/dark tokens
│   └── types/index.ts         ApiResponse, PaginatedResponse (from contracts), ApiError
├── integrations/tanstack-query/   CLI-generated provider + devtools (default exports allowed here)
├── router.tsx                 createRouter, QueryClient in context
├── routeTree.gen.ts           GENERATED, never edit
└── start.ts                   (planned) global middleware
tests/                         Vitest + RTL + MSW, mirrors src/
e2e/                           Playwright (planned)
```

`@/*` and `#/*` map to `src/*`. `features/events` is the **reference feature**.

## Layer rules (checked by `pnpm --filter @hr-event/web check:arch`)

1. A feature never imports another feature. Shared code moves to `src/shared`. `shared/` never imports `features/`.
2. Routes import a feature **only through its barrel** (`@/features/<f>`) and contain no data shaping or business logic.
3. Only `features/<f>/api/service.ts` imports `apiClient`. Nothing else uses `axios` or `fetch`.
4. Every feature has `index.ts`, `types/index.ts`, `components/index.ts`, `api/{keys,service,mappers,queries,mutations}.ts`.
5. Features are created with `pnpm --filter @hr-event/web new:feature <kebab-name>`, never by hand.
6. The feature barrel never exports `service.ts` or `mappers.ts`.
7. Wire types shared with the API live in `packages/contracts`; the UI type is produced in `mappers.ts`.
8. No `tailwind.config.*`; no edits to `routeTree.gen.ts`.

## Where does it go? (decision table)

| I am writing... | It goes in |
| --- | --- |
| a page | `routes/...` (thin), UI in `features/<f>/components` |
| a request to the API | `features/<f>/api/service.ts` |
| wire -> UI conversion | `features/<f>/api/mappers.ts` |
| a Query hook / `queryOptions` | `features/<f>/api/queries.ts` |
| a mutation | `features/<f>/api/mutations.ts` |
| a table | columns + `<DataTable />` in `features/<f>/components` |
| a component used by 2+ features | `shared/components/common` |
| UI-only state shared across features | `shared/stores/<name>-store.ts` |
| UI-only state of one feature | `features/<f>/stores/<name>-store.ts` |
| a helper used by one feature | `features/<f>/lib` |
| a helper used by 2+ features | `shared/lib` |
| a new design-system primitive | `npx mcoli-ui@latest add <name>` (never by hand) |

Related: [naming-and-style.md](naming-and-style.md), [feature-modules.md](feature-modules.md),
[data-layer.md](data-layer.md), [state-management.md](state-management.md), [routing.md](routing.md),
[ui-mcoli.md](ui-mcoli.md), [testing.md](testing.md), [security-a11y-performance.md](security-a11y-performance.md),
[tanstack-skills.md](tanstack-skills.md).
