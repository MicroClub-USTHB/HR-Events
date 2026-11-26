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
| `MCID_BASE_URL` | `http://localhost:3001` | the real MCID URL, **without** `/api` (the client adds it) | every MCID call |
| `MCID_API_KEY` | `dev_mcid_api_key` | **required**, boot fails with the dev value | `X-API-Key` header of every MCID call |
| `MCID_PROJECT_ID` | `dev_mcid_project_id` | the registered project id | SSO authorize URL, code exchange |
| `MCID_SERVER_ID` | `dev_mcid_server_id` | the main server id | permission checks, member lookup |
| `MCID_REDIRECT_URI` | `http://localhost:4000/v1/public/auth/callback` | the registered callback | SSO authorize URL, code exchange |
| `TRUST_PROXY_HOPS` | `0` | `1` behind one reverse proxy (Caddy); at `0` the throttler and logs see the proxy's address instead of the visitor | `main.ts` via `configs/proxy.config`, the throttler |
| `MULTIAI_BASE_URL` | unset | the MultiAi backend URL; sync is off unless this and the key are set | MultiAi event sync (`modules/multiai-sync`) |
| `MULTIAI_SERVICE_KEY` | unset | the shared secret MultiAi checks as `HR_EVENTS_SERVICE_KEY` | `X-Service-Key` header of the MultiAi event sync call |
| `SECRETS_ENCRYPTION_KEY` | a public 64-hex key | **required**, 64 hex characters, boot fails with the dev value | AES-256-GCM for webhook signing secrets |
| `WORKERS_ENABLED` | `true` | `false` (or `0`) turns every interval job off; any other value leaves them on | `common/worker` |
| `QUEUE_INTERVAL_SECONDS` | `10` | tune per environment | the email queue job (not built yet) |
| `PULL_INTERVAL_SECONDS` | `60` | tune per environment | the submission pull job (not built yet) |
| `EMAIL_PROVIDER` | `log` | `http` or `smtp`: `log` sends nothing and is refused at boot in production. Each type validates only its own variables (below) | `common/email` |
| `EMAIL_FROM` | `HR Events <hr@localhost.test>` | the sender, on a domain verified with the email provider (e.g. `microclub <noreply@bortocall.com>`); required for `http` and `smtp` | `common/email` |
| `EMAIL_HTTP_API_KEY` | `dev_email_http_api_key` | `http` only, required: the API key (`send:transactional` permission), server env only, never logged | `EmailHttpService` |
| `EMAIL_HTTP_BASE_URL` | `https://app.bortocall.org/v1` | `http` only: the email API's `/v1` base URL | `EmailHttpService` |
| `EMAIL_SMTP_HOST` | `localhost` | `smtp` only, required: the mail server | `EmailSmtpService` |
| `EMAIL_SMTP_PORT` | `587` | `smtp` only: 587 with `starttls`, 465 with `tls` | `EmailSmtpService` |
| `EMAIL_SMTP_TLS` | `starttls` | `smtp` only: `tls` (implicit), `starttls`, or `none` (refused at boot in production) | `EmailSmtpService` |
| `EMAIL_SMTP_USER`, `EMAIL_SMTP_PASSWORD` | `dev_smtp_user`, `dev_smtp_password` | `smtp` only: both or neither (neither = relay without login) | `EmailSmtpService` |

`MCID_BASE_URL`, `MCID_PROJECT_ID` and `MCID_SERVER_ID` keep their dev defaults without an error in production, so set
all three explicitly there.

### Local development without MCID

The fake MCID that the specs use also runs as a local server on the port of `MCID_BASE_URL` (default `3001`):

```bash
pnpm --filter @hr-event/api build       # once, it runs from dist/
pnpm --filter @hr-event/api dev:mcid
```

It accepts any non-empty `X-API-Key` and answers every call the client makes.

### Connecting to a real MCID

One MCID project per environment (development, staging, production); never reuse a key between them. An MCID admin does the MCID steps
in its admin panel or with `mcid-cli`. MCID's own guide is the Event Platform runbook (Integrate section of MCID's docs); where it differs from this list, this list is what our code needs. The endpoints and scopes behind each step:
[api-endpoints.md](api-endpoints.md#2-mcid-endpoints-we-use).

- [ ] **Project.** Create the project and record its id (a UUID) and its API key, which is shown once. They become `MCID_PROJECT_ID` and
      `MCID_API_KEY`.
- [ ] **Redirect URI.** Register the API's callback, character for character: `<API origin>/v1/public/auth/callback`
      (development: `http://localhost:4000/v1/public/auth/callback`), not the runbook's `/api/auth/callback`. Set `MCID_REDIRECT_URI` to
      the same string.
- [ ] **Main server scopes.** Grant the main server `check_permissions`, `read_members`, `read_inbound_submissions` and
      `manage_inbound_webhooks`. The runbook lists only the first two and a grant replaces the scope list, so without the last two form
      publishing and the submission pull fail with `403`. Its id becomes `MCID_SERVER_ID`.
- [ ] **Event permissions.** Assign the six `events.*` permissions to the club's Discord roles on the main server (the matrix is in the
      runbook). A member who holds `ADMINISTRATOR` gets all six.
- [ ] **Each event's Discord server (S4, only when an event uses Discord).** Before HR provisions it: the bot is in the server, the server
      is added to MCID, and the project is granted `manage_channels`, `manage_roles` and `manage_events` on it. These scopes are opt-in and
      never go on the main server. Without this step provisioning answers `404` or `403`.
- [ ] **Hand over.** Send the values through a secret vault, never a chat or a commit. The runbook's variable names differ from ours:

  | MCID runbook | Ours | Note |
  | --- | --- | --- |
  | `MCID_URL` | `MCID_BASE_URL` | drop the trailing `/api`: the client adds it |
  | `MCID_CLIENT_ID` | `MCID_PROJECT_ID` | |
  | `MCID_MAIN_SERVER_ID` | `MCID_SERVER_ID` | |
  | `MCID_API_KEY`, `MCID_REDIRECT_URI` | the same | |

- [ ] **Verify.** Sign in with one member of each role (Executive, HR, Reviewer, Staff) and one with no event role: the first four reach the
      dashboard and `/auth/me` lists their permissions, the last is sent to `/no-access`. Then publish a test form, submit it once and see the
      submission pulled.

## Rules

- **Test-only variables** (`DATABASE_URL_TEST`) are read by test tooling (the integration global setup), never by
  `src/`, so they skip `AppEnvSchema` and `configs/` — production must not depend on them. They still get a row in
  `.env.example` and the `AGENTS.md` table (`check:ai` keeps the two in sync).
- Secrets (MCID project API key, inbound-webhook signing secret, email credentials) live only in the API's
  environment, one set **per environment**, never in the web app, never logged, never in responses.
- Names are `UPPER_SNAKE_CASE` in the environment, camelCase inside configs.
- No `NODE_ENV` branching in business code; if behaviour differs per environment it is a config value.
- Keep defaults safe: a default that opens access or skips a check is forbidden.
