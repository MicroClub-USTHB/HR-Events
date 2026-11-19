# Deployment and Operations Runbook

This runbook defines production configuration, database lifecycle procedures, operational resilience, and deployment guidelines for the HR-Events API service (`apps/api`).

---

## 1. Production Environment Variables Matrix

All configuration is loaded via NestJS `ConfigModule` and validated strictly at boot using Zod schemas (`apps/api/src/configs/`).

| Variable | Required | Type / Format | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | `'production'` \| `'development'` \| `'test'` | Runtime environment. Must be `production` on production nodes. |
| `PORT` | No | Number (default `4000`) | TCP port the NestJS HTTP listener binds to. |
| `DATABASE_URL` | Yes | PostgreSQL URL | Production PostgreSQL connection string (e.g. `postgres://user:pass@host:5432/hr_events?sslmode=require`). |
| `SESSION_SECRET` | Yes | Hex string (>= 32 chars) | HMAC secret used to sign session cookies (`hr_session`). |
| `SECRETS_ENCRYPTION_KEY` | Yes | Hex string (64 chars / 32 bytes) | AES-256-GCM symmetric key used for encrypting webhook signing secrets at rest. |
| `MCID_BASE_URL` | Yes | HTTPS URL | Base URL of the MicroClub Identity (MCID) service. |
| `MCID_API_KEY` | Yes | String | Service-to-service API key issued by MCID with project permissions. |
| `MCID_PROJECT_ID` | Yes | UUID string | Identity of the HR-Events project inside MCID. |
| `MCID_SERVER_ID` | Yes | Snowflake string | Primary Discord guild / server ID in MCID. |
| `MCID_WEBHOOK_SECRET` | Yes | String (`whsec_...`) | Shared HMAC secret for verifying inbound webhook payloads from MCID. |
| `WORKERS_ENABLED` | No | `'true'` \| `'false'` (default `'true'`) | Enables background outbox and email dispatch scheduled workers. |
| `EMAIL_PROVIDER` | No | `'resend'` \| `'smtp'` \| `'log'` | Email delivery backend. Production must use `resend` or `smtp`. |
| `RESEND_API_KEY` | Conditional | String (`re_...`) | Required if `EMAIL_PROVIDER=resend`. |
| `CORS_ORIGIN` | Yes | URL / CSV | Allowed CORS origin(s) matching the TanStack Start frontend domain. |

> [!CAUTION]
> Never commit `SECRETS_ENCRYPTION_KEY` or `MCID_API_KEY` to version control. If `SECRETS_ENCRYPTION_KEY` is lost, previously encrypted webhook secrets cannot be decrypted and webhooks must be resynced with MCID.

---

## 2. Database Migration Runbook

HR-Events uses **Drizzle ORM** with migration snapshots tracked under `apps/api/drizzle/`.

### Migration Execution Procedure
1. **Pre-flight Check:** Verify PostgreSQL connectivity and ensure backups are taken.
2. **Execute Migrations:**
   ```bash
   pnpm --filter @hr-event/api db:migrate
   ```
3. **Verify Health:** Boot the API and verify that health checks pass:
   ```bash
   curl -f http://localhost:4000/v1/health
   ```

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

## 4. Status of Open Architectural Decisions

| Decision | Area | State | Summary & Operational Handling |
| --- | --- | --- | --- |
| **#2** | Outbox Worker Concurrency | Closed / Implemented | Outbox worker processes 10 items per tick with exponential backoff on failure (`OutboxWebhookWaitMs = 60s`). Batch size configurable in `SubmissionDomain`. |
| **#5** | QR Token Reissue & Revoke | Closed / Implemented | Token rotation preserves audit history. Prior active token marked `revoked_at` to prevent replay; phone scan rejects revoked token with clear 404 / inactive envelope. |
| **#9** | Feedback & Custom Forms | Closed / Implemented | Feedback forms use purpose `other` with schema mirroring to MCID inbound webhook. Submissions queue locally in outbox and drain reliably. |
| **#13** | MCID Outage Resilience | Closed / Implemented | **Fail-Closed on Review:** Review actions reject with HTTP 503 when MCID permission service is down. **Local Resilience on Check-In:** Volunteers with cached checkin grants can scan and mark arrivals against local PostgreSQL without MCID. Public form submissions persist to local outbox (HTTP 202) and drain once MCID recovers. |
