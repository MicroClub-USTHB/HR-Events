# Frontend testing (Vitest + React Testing Library + MSW)

`pnpm --filter @hr-event/web test`. jsdom by default; `tests/` **mirrors `src/`**; files end `.test.ts(x)`.
Setup: `tests/setup.ts` (jest-dom matchers, MSW server lifecycle with `onUnhandledFrame: 'error'` (MSW 3), stub of
`@tanstack/react-start/server`, RTL cleanup). Handlers: `tests/mocks/handlers.ts`, server: `tests/mocks/server.ts`.

## What to test

| Subject | How |
| --- | --- |
| `mappers.ts` | pure unit tests (dates, derived flags, both directions). **Required** per feature (checked) |
| `api-client.ts` | MSW; node environment (`// @vitest-environment node`) to avoid jsdom CORS; success + error -> `ApiError` (**required**, checked) |
| `service.ts` | MSW handler returns contract-shaped JSON; assert the unwrapped data and the URL/params |
| Components | RTL: render with props, assert visible behaviour (roles, text), interactions with `user-event` |
| Hooks with Query | render inside a `QueryClientProvider` (fresh client per test, `retry: false`) |
| Stores | call actions, assert state |
| Routes | not unit-tested; keep them thin. Covered by feature tests (+ Playwright later) |
| Visual/pixel | not tested |

## Rules

1. Query by **role/label/text** (`getByRole`, `getByLabelText`), not by class or test-id, unless nothing semantic exists.
2. Assert what the user sees/can do, not implementation details (state, calls).
3. Mock the **network** with MSW handlers shaped like the contract (`@hr-event/contracts` types), never mock
   `apiClient` or `axios` themselves. Override per test with `server.use(...)`.
4. Each test is independent: no order dependence, fresh Query client, handlers reset in `afterEach`.
5. No snapshots of large trees. Small, specific assertions.
6. Write the failing test first for a bug fix; never delete or weaken a test to make a change pass.
7. Tests must not need the API or a database running.
8. Accessibility: prefer `toBeVisible`, `toHaveAccessibleName`; keep the roles you query meaningful.

## Fixtures

Shared fixtures live in `tests/mocks/` (`eventDto` etc.) typed with the contract so a contract change breaks tests
at compile time. Keep factories minimal; build variants with spread (`{ ...eventDto, archivedAt: '...' }`).
