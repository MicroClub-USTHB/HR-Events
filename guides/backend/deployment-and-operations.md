# Deployment and Operations Runbook

This runbook defines production configuration, database lifecycle procedures, operational resilience, and deployment guidelines for the HR-Events API service (`apps/api`).

---

## 1. Production Environment Variables

The single list of variables, with defaults, is the env table in [`AGENTS.md`](../../AGENTS.md#environment-variables)
and `apps/api/.env.example`; the rules for adding one are in [config-env.md](config-env.md). The schema
(`apps/api/src/app/dtos/app.env.dto.ts`) validates them at boot. On a production node:

- `NODE_ENV=production`. Boot then refuses the dev defaults of `MCID_API_KEY`, `SECRETS_ENCRYPTION_KEY` and `SESSION_SECRET`.
- `DATABASE_URL`, `WEB_ORIGIN` (CORS), `WEB_LOGIN_REDIRECT`, `MCID_BASE_URL`, `MCID_PROJECT_ID`, `MCID_SERVER_ID` and
  `MCID_REDIRECT_URI` point at the production hosts.
- `EMAIL_PROVIDER` is `log` or `gmail`; the production provider and sender are open decision #2.

> [!CAUTION]
> Never commit `SECRETS_ENCRYPTION_KEY`, `SESSION_SECRET` or `MCID_API_KEY`. If `SECRETS_ENCRYPTION_KEY` is lost, the stored
> webhook signing secrets cannot be decrypted and every form webhook must be synced with MCID again.

---

## 2. Database Migration Runbook

HR-Events uses **Drizzle ORM**; migrations are committed under `apps/api/drizzle/` ([database-drizzle.md](database-drizzle.md)).

### Migration Execution Procedure
1. **Pre-flight Check:** Verify PostgreSQL connectivity and take a backup (section 3).
2. **Execute Migrations, then the idempotent seeds:**
   ```bash
   pnpm --filter @hr-event/api db:migrate
   pnpm --filter @hr-event/api db:seed
   ```
3. **Verify:** boot the API; it fails fast on an invalid environment or an unreachable database.

### Zero-Downtime Migration Guidelines
- **Add Columns:** Add columns as `nullable` or with constant defaults (`defaultNow()`, `default(true)`).
- **Index Additions:** Use concurrent index creation where applicable on large tables.
- **Destructive Changes:** Dropping columns or tables must follow an expand-contract deployment across two releases.

---

## 3. PostgreSQL Backup & Restore Runbook

### Logical Backups (`pg_dump`)
Automated daily snapshots and pre-deployment backups must be generated using `pg_dump`:

```bash
# Full compressed custom-format backup
pg_dump \
  --format=custom \
  --no-owner \
  --no-acl \
  --file="hr_events_backup_$(date +%Y%m%d_%H%M%S).dump" \
  "$DATABASE_URL"
```

### Restore Procedure (`pg_restore`)
To restore an environment or drill disaster recovery:

1. **Provision or clean target database:**
   ```bash
   createdb -h localhost -U postgres hr_events_restored
   ```
2. **Run restoration:**
   ```bash
   pg_restore \
     --clean \
     --if-exists \
     --no-owner \
     --no-acl \
     --dbname="postgres://postgres:postgres@localhost:5432/hr_events_restored" \
     "hr_events_backup_YYYYMMDD_HHMMSS.dump"
   ```
3. **Run post-restore migration check:**
   ```bash
   DATABASE_URL="postgres://postgres:postgres@localhost:5432/hr_events_restored" pnpm --filter @hr-event/api db:migrate
   ```

---

## 4. Open Decisions Before the First Public Event

These are still open and belong to the owner ([scope-and-spec.md](../general/scope-and-spec.md#open-decisions-not-yours-to-settle-ask)):

| Decision | Subject |
| --- | --- |
| **#2** | Email provider and sender setup (Gmail API expected, behind an interface) |
| **#5** | Offline check-in |
| **#9** | Retention, deletion and consent wording (including the global person) |
| **#13** | HR access when MCID is down |
