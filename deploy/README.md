# deploy

Production packaging for the HR-Events stack (API, web, PostgreSQL) on the shared VPS,
as its own compose project and its own networks, next to the other apps on the host.

| File | Purpose |
|---|---|
| `compose.prod.yml` | the stack: `postgres`, `api`, `web`, plus the one-shot plus the one-shot `migrate` (profile `tools`) |
| `.env.production.example` | every variable the stack needs, placeholders only |
| `hr-events.caddy` | the host Caddy site: TLS, `/api/*` to the API, the rest to the web app |
| `../apps/api/Dockerfile`, `../apps/web/Dockerfile` | the images (build context is the repo root) |
| `../apps/web/deploy/serve.mjs` | Node-only production server for the TanStack Start build |
| `../.github/workflows/cd.yml` | build and push the images to GHCR (no SSH, no deploy job) |

## How it fits together

```
internet -> host Caddy (:443, TLS) -> /api/*  -> 127.0.0.1:14000  api  (NestJS, /api prefix stripped)
                                   -> else    -> 127.0.0.1:13001  web  (TanStack Start SSR)
api -> postgres               (private `data` network, internal: no route outside, no published port)
api -> multai-api-1:8000             (MultiAi /internal/events over the external Docker network multai_egress)
```

- One host name: the browser calls `https://<HR_HOST>/api/v1/...` on the same origin, so there is no CORS
  and the `hr_session` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` in production) works.
- Background workers (email, submission outbox and pull, MultiAi event sync) run inside the API process;
  there is no separate worker container.
- The web image bakes `VITE_API_URL` into the bundle at build time. CD builds it as
  `${HR_PUBLIC_URL}/api` (see the repository variable below).

## Resource budget

Measured idle on the built images (Docker Desktop, arm64), and the hard limits in the compose file:

| Service | Idle memory | Limit (`mem_limit`) | CPU limit | Node heap (`--max-old-space-size`) |
|---|---|---|---|---|
| api | about 61 MiB | 320 MiB | 1.0 | 240 MiB |
| web | about 57 to 77 MiB | 160 MiB | 0.5 | 120 MiB |
| postgres | about 38 MiB (`shared_buffers` 64 MB, 30 connections) | 192 MiB | 1.0 | n/a |
| **Total** | **about 160 to 180 MiB** | **672 MiB** | | |

Images (uncompressed): api about 343 MB, web about 428 MB. Both are multi-stage alpine builds that run as the
non-root `node` user with production dependencies only (the web image also prunes bundlers and native build
tooling that `@tanstack/react-start` pulls in transitively). Logs rotate (`json-file`, 10 MB x 3).
Watchtower removes the superseded image after each update (`WATCHTOWER_CLEANUP`).

## One-time server setup

1. Create the directory and the env file:
   ```bash
   mkdir -p /opt/hr-events && cd /opt/hr-events
   # copy deploy/.env.production.example here as .env, fill every value, then:
   chmod 600 .env
   ```
   Generate secrets with `openssl rand -hex 32` (and `openssl rand -hex 24` for the database password).
2. Install the Caddy site and reload (the main Caddyfile imports `/etc/caddy/sites/*.caddy`):
   ```bash
   cp hr-events.caddy /etc/caddy/sites/hr-events.caddy   # edit the host name first if it is not the sslip.io default
   systemctl reload caddy
   ```
   Caddy gets the certificate by itself. `HR_HOST` in `.env`, the Caddy host name and the repository
   variable `HR_PUBLIC_URL` must all name the same host.
3. Register the MCID redirect URI `https://<HR_HOST>/api/v1/public/auth/callback` in the MCID project.
4. Set the same shared key in MultiAi (`HR_EVENTS_SERVICE_KEY`) and here (`MULTIAI_SERVICE_KEY`).
5. Let the server pull the private images (once). Create a GitHub token (classic, scope `read:packages`, owned by
   someone with access to the packages) and log in as the user that runs compose:
   ```bash
   echo <token> | docker login ghcr.io -u <github-user> --password-stdin   # writes ~/.docker/config.json
   ```
   The host Watchtower mounts that file read-only.
6. Copy `compose.prod.yml` to `/opt/hr-events/` and start the stack:
   ```bash
   cd /opt/hr-events && docker compose -f compose.prod.yml --env-file .env up -d --wait
   ```

## GitHub configuration

No secrets and no SSH key: CD only pushes images. Repository variables:

| Variable | Example | Used for |
|---|---|---|
| `HR_PUBLIC_URL` | `https://hr.164-68-103-224.sslip.io` | web build argument `VITE_API_URL=<url>/api`. The web build fails without it. |
| `HR_FORM_PRIVACY_NOTICE` | empty | web build argument `VITE_PUBLIC_FORM_PRIVACY_NOTICE` (empty hides the notice) |

## Pipeline

- Push to `dev`: build both images (amd64, buildx with GHA cache), smoke-test the web image, push `sha-<commit>` and `dev`.
- Push to `main`: the same, tagged `sha-<commit>` and `latest`.
- On the server, the host-wide Watchtower (`/opt/watchtower`, shared with the other apps) polls GHCR every 60 seconds. When `latest` changed for
  `api` or `web` (only containers labelled `com.centurylinklabs.watchtower.enable`), it pulls, recreates them with the
  compose settings, and removes the old image. Postgres is never touched.

### Migrations

`AGENTS.md` makes applying migrations the owner's step. Here the API applies them itself: with `MIGRATE_ON_START=true`
(default) the API container runs `scripts/db-migrate.mjs` and the idempotent `scripts/db-seed.mjs` before it starts, so a
Watchtower-pulled release is ready without a human. Set `MIGRATE_ON_START=false` in `.env` to opt out, and run
`docker compose -f compose.prod.yml --env-file .env --profile tools run --rm migrate` by hand. Migrations are forward-only:
a rollback restores the previous images, it does **not** revert the schema, so keep migrations backward compatible.

### Rollback

Watchtower has no health-check rollback. Pin the previous release (a pinned tag is not auto-updated), and unpin later by
removing `TAG`:

```bash
cd /opt/hr-events
TAG=sha-<older-full-sha> docker compose -f compose.prod.yml --env-file .env up -d api web
```

Useful commands:

```bash
docker compose -f compose.prod.yml --env-file .env ps
docker logs -f hr-events-api-1
docker logs -f watchtower-watchtower-1     # what it pulled and when
docker exec hr-events-postgres-1 pg_dump -U hr_events hr_events | gzip > hr-events-$(date +%F).sql.gz   # backup
```

## Production blockers (read before the first deploy)

1. **Email: pick `http` or `smtp`.** The API refuses `log` in production and stops at boot if the variables of the
   chosen type are missing (each type validates only its own).
   - `EMAIL_PROVIDER=http`: `EMAIL_HTTP_API_KEY` (a key with the `send:transactional` permission) and `EMAIL_FROM`.
   - `EMAIL_PROVIDER=smtp`: `EMAIL_SMTP_HOST`, `EMAIL_FROM`, usually `EMAIL_SMTP_USER` + `EMAIL_SMTP_PASSWORD`, and
     `EMAIL_SMTP_TLS` (`starttls` on 587 or `tls` on 465; `none` is refused in production).
   `EMAIL_FROM` must be on a domain verified with the provider (DNS records published); otherwise sends fail
   (http answers 422 `unverified_sender`) and are recorded as failed and retried. Secrets go only into
   `/opt/hr-events/.env`, never into git or the images.
2. **MCID credentials** (`MCID_API_KEY`, `MCID_PROJECT_ID`, `MCID_SERVER_ID`, base URL) must be the real ones, and the
   redirect URI above registered. The three MCID values keep dev defaults without an error, so a missing value
   silently points at localhost; the compose file therefore requires them.
3. **Client IP behind the proxy (fixed).** The API trusts one proxy hop (`TRUST_PROXY_HOPS=1` in `compose.prod.yml`,
   set from `configs/proxy.config`), so rate limiting and logs see the visitor's address as forwarded by Caddy.
   Keep it at `1` only while Caddy is the single proxy in front; with 0 hops the throttler would see one shared
   address, with too many hops a client could spoof its address.
4. The `.env.example` of the API ships dev values for `MULTIAI_*`; production must set `MULTIAI_SERVICE_KEY`
   (empty disables the sync).
