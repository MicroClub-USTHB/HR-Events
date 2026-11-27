# Database (Drizzle ORM, PostgreSQL)

## Where things live

| Concern | Place |
| --- | --- |
| Table definitions | `src/modules/<f>/tables/<f>.table.ts` (`pgTable`), one table file per module table |
| Pool + client | `src/common/database/services/database.service.ts` (the only holder) |
| Migrations | `apps/api/drizzle/*.sql`, generated, **committed** |
| Config | `apps/api/drizzle.config.ts`; schema glob `./src/modules/*/tables/*.table.ts` |
| Connection string | `DATABASE_URL` (validated by `AppEnvSchema`) |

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
- **Scope the glob when generating.** The config's schema glob matches *every* module, so `db:generate`
  builds its diff against every table file. When a change belongs to one module only, point `schema` at that
  module's `tables/*.table.ts` for the generation and restore the glob afterwards, so the migration carries
  only that module's changes and no later migration has to drop what it created.

## Cross-file foreign keys

A column that references another table file of the same module (e.g. `workflow_stages.workflow_id -> workflows.id`,
both in `workflow`) is **not** declared with `.references()`: drizzle-kit loads each table file alone, a
hand-written migration is the way the FK reaches the database, as in `drizzle/0016_workflow-stages-fk.sql`.
References to another **module** stay plain `uuid` columns with no database FK (data-model.md). The FK
never appears in the schema or in a snapshot, so:

1. Write it with `drizzle-kit generate --custom` and keep deletions safe: `ON DELETE RESTRICT`,
   `ON UPDATE NO ACTION` (`workflow_stages.workflow_id -> workflows.id`); the owning domain maps the resulting
   `23503` to its 409 exception.
2. The custom migration's snapshot equals the previous one; keep it that way.
3. Never run `db:push` against a migrated database: push derives its diff from the files, so it would
   silently drop the FK and its index. Migrations own the database state.

## Seeding

Default rows (the person types and the default email templates) ship as Drizzle seed scripts under `src/migration/`, run by a script and
never at boot:

```bash
pnpm --filter @hr-event/api db:seed   # builds, then runs apps/api/scripts/db-seed.mjs (needs DATABASE_URL)
pnpm --filter @hr-event/api db:backfill-multiai   # builds, then queues every existing event for the MultiAi sync (idempotent; needs DATABASE_URL)
```

- The seed function (`src/migration/<name>.util.ts`) takes an `IDatabaseClient` and only touches tables; the
  runner (`apps/api/scripts/db-seed.mjs`) owns the pool, the connection string and the process output.
- Seeds are idempotent: insert with `onConflictDoUpdate` on the unique key, setting only the columns the seed
  owns (e.g. `is_builtin`), so a row created earlier through the API is brought in line and a second run changes
  nothing (`test-int/migration/` proves it).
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
- Always bound lists: `limit`/`offset` from `PaginationService`, or a module's own hard cap (see
  http-routing.md). Order by an indexed column and add a deterministic tiebreaker when the sort key can repeat.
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
