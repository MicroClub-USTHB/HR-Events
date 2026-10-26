# HTTP, routing, pagination, auth

## Scopes and URLs

Controllers are registered by `src/router/http/router.http.<scope>.module.ts` under a prefix in
`router.module.ts`. URL = `/v<version>/<scope>/<controller path>/<action>`:

| Scope | Prefix | Who | Auth | Pagination |
| --- | --- | --- | --- | --- |
| `staff` (built) | `/staff` | HR, reviewers, staff, executives | MCID session + permission (spec F11) | **offset** |
| `public` (when F4 lands) | `/public` | participants | none: `@AppPublic()` | cursor or none |

Examples: `GET /v1/staff/event/list`, `GET /v1/staff/event/get/:id`, `POST /v1/staff/event/create`.
Action-in-path (`/list`, `/get/:id`, `/create`) mirrors ack. One controller file per scope per module
(`event.staff.controller.ts`), however many endpoints it has.

## Auth: default deny and permissions

`AppAuthGuard` is a global `APP_GUARD`. **Every route is refused (401, status 50001) unless it carries `@AppPublic({ reason: '...' })`.**
`AppPermissionGuard` is a global `APP_GUARD`. Every staff route must declare its permission requirements via `@RequirePermission(...)` or `@RequireAnyPermission(...)` (or `@AppPublic({ reason: '...' })` for logout). **This is enforced statically by `check:arch`.** Permissions (`events.create`, `events.responses.read`, `events.email.send`, `events.review`, `events.checkin`, `events.templates.manage`) are checked per endpoint by the guard layer and cached in memory across the request lifecycle, never in domains or controllers' bodies. A new endpoint is safe by default; adding `@AppPublic({ reason: '...' })` needs an explicit reason option verified by tests.

## Controller rules

- Route delegation only: one endpoint -> one HTTP service method. Decorators, params, return value.
- Pass the request DTO through whole; do not unpack it in the controller.
- Validation decorators from `@common/request/decorators/request.decorator` (see [dto-validation.md](dto-validation.md)).
- No business rule, no domain, no repository, no `try/catch`, no hand-built pagination.
- Explicit return type: `Promise<IResponseReturn<XDto>>` or `Promise<IResponsePaginationReturn<XDto>>`.

## HTTP service rules

- The controller's only collaborator. Translates request DTO -> domain call -> response DTO.
- A list result becomes the pagination response **here** (`PaginationService.offset(query)` before,
  spread of the domain result after).
- Throws nothing. A rule that would apply equally to a queued job belongs in the domain.

## Offset pagination (staff)

`PaginationOffsetQuerySchema` gives `page` (>=1, default 1) and `pageSize` (1..100, default 20).
`PaginationService.offset(query)` returns `{ page, pageSize, limit, offset }`; the repository returns
`toResponse(data, total, { page, pageSize })`. Never return an unbounded list. The one exception:
`/v1/staff/event-phase/list` is unpaginated because the club-wide phase list is capped
(`EventPhaseListMaxLength`); creating a phase past the cap answers `409`.

## Adding an endpoint (checklist)

1. Spec ID exists (phase 1) and the permission it needs is named in the spec.
2. DTOs (request/response) + contract change if the web consumes it.
3. Domain method (rules + typed exceptions) -> repository method(s) -> HTTP service method -> controller route.
4. Specs: domain (rules, branches), HTTP service (mapping), util, and the e2e boot spec still passes.
5. `pnpm turbo run lint typecheck test build`, then boot and call it (see [nest-wiring.md](nest-wiring.md)).

## Cross-cutting

- CORS: `WEB_ORIGIN` only, credentials on. Versioning: URI (`@Controller({ version: '1' })`).
- No secrets, personal data or stack traces in responses or logs. Use Nest `Logger`, never `console`.
- Idempotency (spec): ledger writes, email sends and submission pulls take an idempotency key backed by a
  unique index.
