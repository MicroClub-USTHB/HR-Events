# Nest wiring

What a module may reach for is in [architecture.md](architecture.md). This file is the mechanics.

## Composition roots (exactly three)

| Root | Owns |
| --- | --- |
| `src/app/app.module.ts` | `ConfigModule.forRoot`, `CommonModule`, `RouterModule`, `APP_GUARD`, the `APP_FILTER` chain |
| `src/common/common.module.ts` | every global kit module (`DatabaseModule`, `PaginationModule`) |
| `src/router/router.module.ts` | the HTTP scope modules and their route prefixes |

No fourth root. `forRoot()` is called once, at a root. A feature never imports a global kit module
(`DatabaseService`, `PaginationService` need no `imports:` entry) and never calls `forRoot()`.

## The three module files of a feature

```ts
@Module({ controllers: [], providers: [EventRepository], exports: [EventRepository], imports: [] })
export class EventRepositoryModule {}                 // bottom of the graph

@Module({ controllers: [], providers: [EventDomain, EventUtil], exports: [EventDomain, EventUtil], imports: [EventRepositoryModule] })
export class EventDomainModule {}                     // what other features consume

@Module({ controllers: [], providers: [EventHttpService], exports: [EventHttpService], imports: [EventDomainModule] })
export class EventHttpModule {}                       // leaf: only src/router imports it
```

- `<f>.repository.module.ts` imports **nothing** and is imported **only** by its own `<f>.domain.module.ts`.
- `<f>.domain.module.ts` is the only module another feature may import (for its domain/util).
- `<f>.http.module.ts` is a leaf. Nothing but `src/router/http/*` imports it.
- `controllers: []` stays empty in all three. A controller registered in a feature module mounts outside
  the route prefix and nothing fails. Controllers go in the router scope module with the feature's
  **HTTP module** in `imports` (both, always; never the domain module).
- `exports` lists only what another module consumes. `imports` lists only what the module actually injects.
- A module with an empty `providers` array should not exist.
- Never `forwardRef` between feature modules. A circular import is a broken boundary.

## Injection

- Inject classes. No `@Inject`, no string token. A real seam gets a `Symbol()` token, PascalCase.
- The injected field is the class name with a lowercase first letter: `EventDomain` -> `eventDomain`.
  `eventService: EventDomain` is wrong. Enforced by `check:arch`.
- **Value imports for injected classes.** With `verbatimModuleSyntax` an `import type` erases the
  constructor metadata: `tsc` stays green and Nest fails at boot. Imports used only as types are
  `import type`; every class Nest injects is a value import.

## Wiring defects only surface at boot

`tsc` and Vitest pass with a broken `imports:` array. Two failures live there: a **cycle** (runtime
`ReferenceError` at bootstrap) and an **unresolvable provider** (`Nest can't resolve dependencies`).
An import of a module, a provider and an export are three separate obligations.

**Any change to an `imports`/`providers`/`exports` array is verified by booting the app**:
`pnpm --filter @hr-event/api build && DATABASE_URL=postgres://x PORT=4100 node apps/api/dist/main.js`
then call a route, or run `test/app/app.e2e.spec.ts` (boots the whole module graph).

## Global behaviour

`APP_GUARD` default-deny (`AppAuthGuard`) and the `APP_FILTER` chain are registered in `AppModule`.
Filters are listed general, base-exception, http, validation; Nest evaluates them in reverse, so the
most specific catch runs first. Do not reorder them to match a document.
