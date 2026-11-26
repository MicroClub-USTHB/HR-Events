# @hr-event/api (NestJS 12 + Drizzle + PostgreSQL)

> Entry point. Root rules: [../../AGENTS.md](../../AGENTS.md). **Every rule is in [`guides/backend/`](../../guides/README.md); read the guide for the layer you touch.**
> Enforced by `pnpm --filter @hr-event/api check:arch`, oxlint, `tsc`, Vitest and CI. Do not deviate from the architecture or the stack.

## The shape

`Controller -> HTTP Service -> Domain -> Repository -> DatabaseService (Drizzle)`, three Nest modules per feature
(`repository`, `domain`, `http`), controllers registered in `src/router/http/router.http.<scope>.module.ts`.
Folders: `src/{app,common,configs,modules,router}`, `test/` mirrors `src/`. Full contract: [architecture](../../guides/backend/architecture.md).

## Must-follow (details in the guides)

- Create modules with `pnpm --filter @hr-event/api new:module <name>`; never by hand. ([how to](../../guides/backend/how-to-add-a-module.md))
- Layer rules, tiers, header interfaces: [architecture](../../guides/backend/architecture.md). Repositories: [repository-pattern](../../guides/backend/repository-pattern.md).
- Module wiring and DI: [nest-wiring](../../guides/backend/nest-wiring.md). Changing an `imports/providers/exports` array means **booting** the app.
- Names: [naming](../../guides/backend/naming.md). Style (aliases only, `this.` const rule, comments): [code-style](../../guides/backend/code-style.md).
- Drizzle tables, migrations, queries: [database-drizzle](../../guides/backend/database-drizzle.md). Migrations are generated and committed; never edited once applied.
- DTOs and validation (zod, `@Body({ schema })`), wire contract: [dto-validation](../../guides/backend/dto-validation.md).
- Typed exceptions and 5-digit status-code blocks: [exceptions-status-codes](../../guides/backend/exceptions-status-codes.md).
- Endpoints, scopes, pagination, default-deny auth: [http-routing](../../guides/backend/http-routing.md).
- Environment and configs: [config-env](../../guides/backend/config-env.md). Tests: [testing](../../guides/backend/testing.md). Security: [security](../../guides/backend/security.md).

## API documentation

In development, Swagger UI is available at `http://localhost:4000/docs` and the OpenAPI document at
`http://localhost:4000/openapi.json`. Both are disabled outside `NODE_ENV=development`. The approved
integration is `@nestjs/swagger`; request schemas are generated from the existing Zod DTOs by the
`@Body`, `@Query`, and `@Param` decorators.

For each new route, add `@ApiTags` to its controller and `@ApiSuccessResponse` with the existing response
Zod schema, actual HTTP success status, and response shape. Use `@ApiRedirectResponse` or
`@ApiNoContentResponse` for redirect or empty responses. Keep the route's existing permission decorator;
it documents the `hr_session` cookie and permission requirement. See [HTTP routing](../../guides/backend/http-routing.md).

## Commands

```bash
pnpm --filter @hr-event/api dev            # watch mode, :4000 (needs DATABASE_URL)
pnpm --filter @hr-event/api check:arch
pnpm --filter @hr-event/api test
pnpm --filter @hr-event/api db:generate    # migration from table changes (no DB needed)
pnpm --filter @hr-event/api db:migrate     # applies migrations: the owner's step
pnpm --filter @hr-event/api db:seed        # idempotent seed of person types and the default email templates (builds first)
```
