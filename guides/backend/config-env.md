# Configuration and environment

## Flow

```
process.env ──▶ AppEnvSchema (zod, app/dtos/app.env.dto.ts) ──▶ configs/*.config.ts (registerAs) ──▶ ConfigService
```

- **`process.env` is read in `src/configs/*.config.ts` only.** Everything else injects `ConfigService` and reads a
  typed config: `configService.getOrThrow<IDatabaseConfig>('database')`.
- Each config file exports an `I<Name>Config` interface beside its `registerAs`, parses the environment with
  `AppEnvSchema` (so defaults and coercion apply and a bad value fails at boot), and is listed in
  `configs/index.ts` (`Configs`).
- Config is read in constructors/factories; a business decision value (a limit, a prefix) is read by the domain
  and passed down, a mechanical knob (pool size) by the layer that owns the machinery.

## Adding an environment variable (all steps, one change)

1. Add it to `AppEnvSchema` with the right type, default and bounds.
2. Expose it through the right `configs/*.config.ts` (new file + `index.ts` entry if it is a new concern).
3. Add it to `apps/api/.env.example` with a safe example value and a one-line purpose comment.
4. Add it to the environment table in `AGENTS.md` (section "Environment variables"). `check:ai` fails if the
   `.env.example` and the table disagree.
5. Never commit a real secret. `.env` is gitignored.

## Platform kit variables

Read by `src/common/{mcid,secret,worker,email}` through `configs/`. "Dev default" values are only for local
development; production must set the real value.

| Variable | Dev default | Production | Used by |
| --- | --- | --- | --- |
| `MCID_BASE_URL` | `http://localhost:3001` | the real MCID URL | every MCID call |
| `MCID_API_KEY` | `dev_mcid_api_key` | **required**, boot fails with the dev value | `X-API-Key` header of every MCID call |
| `MCID_PROJECT_ID` | `dev_mcid_project_id` | the registered project id | SSO authorize URL, code exchange |
| `MCID_SERVER_ID` | `dev_mcid_server_id` | the main server id | permission checks, member lookup |
| `MCID_REDIRECT_URI` | `http://localhost:4000/v1/public/auth/callback` | the registered callback | SSO authorize URL, code exchange |
| `SECRETS_ENCRYPTION_KEY` | a public 64-hex key | **required**, 64 hex characters, boot fails with the dev value | AES-256-GCM for webhook signing secrets |
| `WORKERS_ENABLED` | `true` | `false` (or `0`) turns every interval job off; any other value leaves them on | `common/worker` |
| `QUEUE_INTERVAL_SECONDS` | `10` | tune per environment | the email queue job (not built yet) |
| `PULL_INTERVAL_SECONDS` | `60` | tune per environment | the submission pull job (not built yet) |
| `EMAIL_PROVIDER` | `log` | `log` is refused at boot; `gmail` is not implemented yet and also fails at boot | `common/email` |

`MCID_BASE_URL`, `MCID_PROJECT_ID` and `MCID_SERVER_ID` keep their dev defaults without an error in production, so set
all three explicitly there.

### Local development without MCID

The fake MCID that the specs use also runs as a local server on the port of `MCID_BASE_URL` (default `3001`):

```bash
pnpm --filter @hr-event/api build       # once, it runs from dist/
pnpm --filter @hr-event/api dev:mcid
```

It accepts any non-empty `X-API-Key` and answers every call the client makes.

## Rules

- **Test-only variables** (`DATABASE_URL_TEST`) are read by test tooling (the integration global setup), never by
  `src/`, so they skip `AppEnvSchema` and `configs/` — production must not depend on them. They still get a row in
  `.env.example` and the `AGENTS.md` table (`check:ai` keeps the two in sync).
- Secrets (MCID project API key, inbound-webhook signing secret, email credentials) live only in the API's
  environment, one set **per environment**, never in the web app, never logged, never in responses.
- Names are `UPPER_SNAKE_CASE` in the environment, camelCase inside configs.
- No `NODE_ENV` branching in business code; if behaviour differs per environment it is a config value.
- Keep defaults safe: a default that opens access or skips a check is forbidden.
