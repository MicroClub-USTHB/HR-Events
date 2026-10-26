# Database (Drizzle ORM, PostgreSQL)

## Where things live

| Concern           | Place                                                                              |
| ----------------- | ---------------------------------------------------------------------------------- |
| Table definitions | `src/modules/<f>/tables/<f>.table.ts` (`pgTable`), one table file per module table |
| Pool + client     | `src/common/database/services/database.service.ts` (the only holder)               |
| Migrations        | `apps/api/drizzle/*.sql`, generated, **committed**                                 |
| Config            | `apps/api/drizzle.config.ts`; schema glob `./src/modules/*/tables/*.table.ts`      |
| Connection string | `DATABASE_URL` (validated by `AppEnvSchema`)                                       |

## Workflow

```bash
# edit a *.table.ts, then:
pnpm --filter @hr-event/api db:generate     # writes drizzle/NNNN_<name>.sql (no DB needed)
pnpm --filter @hr-event/api db:migrate      # applies migrations (needs DATABASE_URL)
pnpm --filter @hr-event/api db:studio       # inspect (local only)
```

- **Never edit an applied migration.** Add a new one. Never hand-edit `drizzle/meta`.
- `db:push` is for throwaway local databases only; shared and production databases use migrations.
- Applying migrations connects to a database: it is the owner's/operator's step, never run against shared
  environments by an AI agent.
- Name migrations: `pnpm exec drizzle-kit generate --name <what-changed>` (kebab-case).

## Seeding

Default rows (the person types today) ship as Drizzle seed scripts under `src/migration/`, run by a script and
never at boot:

```bash
pnpm --filter @hr-event/api db:seed   # builds, then runs apps/api/scripts/db-seed.mjs (needs DATABASE_URL)
```

- The seed function (`src/migration/<name>.util.ts`) takes an `IDatabaseClient` and only touches tables; the
  runner (`apps/api/scripts/db-seed.mjs`) owns the pool, the connection string and the process output.
- Seeds are idempotent: insert with `onConflictDoNothing` on the unique key, so a second run changes nothing
  (`test-int/migration/` proves it).
- Never seed at application boot; seeding is an explicit operator step.

## Table conventions

- Table name: plural `snake_case` (`events`); TS symbol `eventTable`; columns `snake_case` in the DB, camelCase in TS.
- Primary key: `uuid('id').primaryKey().defaultRandom()`. The spec keys members by **Discord ID, without a
  foreign key**; store those as `text`, never a foreign key to a member table.
- Every table has `created_at` and `updated_at` (`timestamp with time zone`, `defaultNow()`). Maintain
  `updated_at` explicitly in update statements.
- Timestamps are `withTimezone: true`. Money/precision-sensitive values use `numeric`, never float.
- Archival: nullable `archived_at`. Real deletes only when the spec says data must be erased (retention).
- Status columns: `text` typed with `$type<EnumX>()`, defaults via `sql\`'draft'\``. A table file imports
**only** `drizzle-orm/*` at runtime (type-only imports of enums are fine): drizzle-kit loads the file alone.
- Add indexes in the same migration as the query that needs them; unique constraints in the table, not just in code.
- Idempotency is a schema concern: the spec requires a **unique key** for outbox entries, email sends and
  ingested submissions (`mcid_submission_id`). Use unique indexes, then `onConflictDoNothing`.

## Querying

- SQL-like builder only (`select/insert/update/delete`), never the relational `db.query` API.
- Always bound lists: `limit`/`offset` from `PaginationService`. Order by an indexed column and add a
  deterministic tiebreaker when the sort key can repeat.
- Parameters are bound by the builder; never concatenate user input into `sql` templates.
- `count()` and the page query run in `Promise.all`.
- `returning()` after `insert/update` instead of a second read.

## Types

`type IEvent = InferSelectModel<typeof eventTable>` in `interfaces/<f>.interface.ts`; inserts use
`InferInsertModel`. Do not re-declare column types by hand. Wire types are separate (`@hr-event/contracts`,
see [dto-validation.md](dto-validation.md)).

## Tests

Unit tests never need a database (mock the repository in domain specs). Repositories are excluded from
coverage; their real query behaviour is proven by integration specs in `test-int/` against `DATABASE_URL_TEST`
(see [testing.md](testing.md)).
