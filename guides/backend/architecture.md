# Backend architecture: repository pattern

Applies to `apps/api`. The folder architecture and layering follow the
[ack-nestjs-boilerplate](https://github.com/andrechristikan/ack-nestjs-boilerplate) conventions,
rebuilt on **our** stack: NestJS 12 (ESM), Drizzle ORM, PostgreSQL, zod, `@nestjs/swagger`, `@nestjs/config`, `@nestjs/throttler`, `qrcode`, Vitest, SWC.
Anything ack uses that is not in that list (Prisma, MongoDB, Redis, BullMQ, AWS, Firebase, Sentry,
Vault, nestjs-i18n, CASL) is **not** part of this project. Do not add it without asking the owner. Packages `check:arch` rejects:

<!-- forbidden-deps:api
@mikro-orm/core @nestjs/bull @nestjs/bullmq @prisma/client bullmq class-transformer class-validator express-session ioredis joi knex lodash moment mongoose passport prisma redis sequelize typeorm
-->

## The request path

```
Controller ──▶ HTTP Service ──▶ Domain ──▶ Repository ──▶ DatabaseService (Drizzle / PostgreSQL)
```

One reason to change each. Blurring the roles is the most expensive mistake available here.

| Role             | File                                    | Owns                                                                                                             | Never                                                                        |
| ---------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Controller**   | `controllers/<m>.<scope>.controller.ts` | route, decorators, param extraction, returning the service result                                                | business rules, domain/repository access, `try/catch`, hand-built pagination |
| **HTTP service** | `services/<m>.http.service.ts`          | request DTO -> domain call, domain result -> response DTO, pagination response                                   | business rules, repositories, `throw`, database                              |
| **Domain**       | `domains/<m>.domain.ts`                 | invariants, rule validation, typed exceptions, orchestration across repositories and other domains, transactions | HTTP concepts, response DTOs, building queries, `databaseService.client`     |
| **Repository**   | `repositories/<m>.repository.ts`        | data access for **its own table only**: Drizzle queries, paging, `null` normalisation                            | business rules, `throw`, DTOs in return types, other repositories            |
| **Util**         | `utils/<m>.util.ts`                     | pure shaping: mappers, predicates, format checks                                                                 | IO, state, deciding a business rule, `throw` (it **returns** the exception)  |

Details: [repository-pattern.md](repository-pattern.md), [http-routing.md](http-routing.md),
[exceptions-status-codes.md](exceptions-status-codes.md).

## Folder architecture (strict)

```
apps/api/
├── drizzle/                         generated SQL migrations (committed)
├── scripts/                         check-architecture.mjs, new-module.mjs
├── src/
│   ├── main.ts                      bootstrap: versioning URI, CORS, shutdown hooks
│   ├── app/                         framework layer
│   │   ├── app.module.ts            ConfigModule, CommonModule, RouterModule, APP_GUARD, APP_FILTER chain
│   │   ├── constants/ decorators/   AppPublic (route opt-out of the default-deny guard)
│   │   ├── dtos/app.env.dto.ts      zod schema of the environment
│   │   ├── enums/                   app.status-code.enum.ts (50000 block)
│   │   ├── exceptions/              AppBaseException, AppUnknown, AppUnauthorized
│   │   ├── filters/                 general, base-exception, http, validation
│   │   ├── guards/app.auth.guard.ts default-deny guard
│   │   └── interfaces/
│   ├── common/                      the shared kit (tier 1), composed once in common.module.ts
│   │   ├── database/                DatabaseModule (@Global), DatabaseService, DatabaseUtil, interfaces
│   │   ├── request/                 Body/Query/Param decorators, schema validation pipe, validation exception
│   │   ├── pagination/              offset pagination query DTO, PaginationService (@Global)
│   │   └── response/                IResponseReturn / IResponsePaginationReturn
│   ├── configs/                     registerAs config files + index.ts barrel
│   ├── modules/<feature>/           feature modules (repository pattern), see below
│   └── router/                      router.module.ts + http/router.http.<scope>.module.ts
└── test/                            specs mirroring src/ exactly (`<file>.spec.ts`), plus app.e2e.spec.ts
```

Feature module shape (only folders/files that have something to hold exist):

```
modules/<feature>/
├── <feature>.repository.module.ts   repositories only, imports nothing
├── <feature>.domain.module.ts       domains + utils (imports the repository module)
├── <feature>.http.module.ts         HTTP services (imports the domain module)
├── constants/ controllers/ domains/ dtos/{request,response}/ enums/ exceptions/
├── interfaces/ repositories/ services/ tables/ utils/
```

### Router scopes

Controllers are **registered in `src/router/http/router.http.<scope>.module.ts`**, never in a feature
module. Implemented now: `staff` (HR, reviewers, check-in staff, executives; signed in via MCID;
offset pagination for dashboard tables). Add `public` (participant form, spec F4, `@AppPublic()`) when
that feature is built. Adding a scope means answering for it: prefix, auth surface, pagination style.
Nothing else is a scope; `system`/`admin`/`user` from ack do not exist here.

### Where ack's optional folders would go (not built; ask first)

| ack folder            | Needed when                                     | Our rule                                                                          |
| --------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------- |
| `queues/`, processors | spec F8/F13 (email with retries, ledger outbox) | persistence-backed **outbox table + worker**, no Redis; owner approves the design |
| `migration/` seeds    | seeding default templates                       | Drizzle seed scripts under `src/migration/`, run by a script, never at boot       |
| `languages/` i18n     | multi-language messages                         | not planned; messages are plain English strings in exceptions                     |
| `generated/`          | codegen                                         | none; Drizzle needs no generated client                                           |

## Import tiers (what may inject what)

| Tier             | What                                              | Who may inject it                                                                                          |
| ---------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1 kit            | `src/common/*` modules composed by `CommonModule` | anyone                                                                                                     |
| 2 global feature | a feature module marked `@Global()`               | anyone (none exist yet)                                                                                    |
| 3 feature        | any other `src/modules/<f>`                       | its own layers; **other** features only reach its **domain module** (its domain, and its util if exported) |

- A feature never imports another feature's repository, repository module, HTTP service, controller or table.
  Another feature's data comes from that feature's **domain**.
- `src/common` never imports `src/modules`.
- A util never injects a repository, the database, or another module's util.
- A repository never injects another repository (same feature or not): the **domain composes** them.
- Dependencies between features point one way and are acyclic. A cycle means the boundary is wrong:
  re-architect, never `forwardRef`.

## Header interfaces

- A repository **has** a header: `interfaces/<m>.repository.interface.ts` -> `I<M>Repository`; the class
  `implements` it; callers inject the **class**.
- Domain, HTTP service, util, kit services get **no** header interface. One implementor, no token.
- `I*` types are also data shapes (`IEvent`, params, options). A DI token (`Symbol()`) is for a real swappable seam only.

## Principles that gate everything

Order of precedence when they conflict: correctness and security, then YAGNI + KISS, then SOLID + DRY.
Duplication beats the wrong abstraction. See [../general/principles.md](../general/principles.md).
Build the correct shape and change every call site: no deprecated-but-kept field, no `v2` beside `v1`,
no compatibility shims.

Enforced by `pnpm --filter @hr-event/api check:arch` and CI.
