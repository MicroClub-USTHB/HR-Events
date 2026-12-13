# HR Event Platform

Staff-only tool HR uses to run a club event from registration to check-in, built on top of MCID (the club's identity service).
pnpm + Turborepo monorepo. Remote: https://github.com/MicroClub-USTHB/HR-Events.git

> Read by every AI coding assistant. **This file is an entry point: every rule lives in [`guides/`](guides/README.md).**
> The rules are mandatory, not suggestions. They are enforced by checkers, git hooks, CI and Claude Code hooks.
> If a rule seems wrong or two documents disagree, stop and tell the owner; never work around it.

## Non-negotiables

1. **Stay in scope.** The owner-approved scope is [`guides/general/scope-and-spec.md`](guides/general/scope-and-spec.md) (it wins over `docs/Event Platform Specification v2.pdf`,
   read-only, where the two differ). Build **phase 1 only (S1-S19)**. Phase 2, deferred items, anything with no scope ID, and the open decisions are not yours to build or settle: ask.
2. **Respect the architecture.** Backend: repository pattern per module, ack-style folders ([guides/backend/architecture.md](guides/backend/architecture.md)).
   Frontend: feature-based, thin routes ([guides/frontend/architecture.md](guides/frontend/architecture.md)). Create code with the generators,
   never by hand: `pnpm --filter @hr-event/web new:feature <name>` and `pnpm --filter @hr-event/api new:module <name>`.
3. **Respect the stack.** No library outside it; no second HTTP client, state library, UI kit, ORM or validator.
4. **Read the guide for the layer you touch before changing it** ([index](guides/README.md)). Load the shipped TanStack skills before TanStack code
   ([guides/frontend/tanstack-skills.md](guides/frontend/tanstack-skills.md)).
5. **UI is mcoli-ui only**, token classes only ([guides/frontend/ui-mcoli.md](guides/frontend/ui-mcoli.md)).
6. **Security by default**: default-deny routes, server-side authorisation, no secrets or personal data in code, logs or the web bundle
   ([guides/backend/security.md](guides/backend/security.md)).
7. **Never edit** generated or protected files: `routeTree.gen.ts`, `pnpm-lock.yaml`, `docs/`, `.claude/hooks`, `.claude/settings.json`, `.intent/`,
   `.githooks/`, the checker scripts, `.oxlintrc.json`. Never disable a rule or check to get green.
8. **Finish clean**: `pnpm check` (= `check:ai`, `format:check`, `turbo run lint typecheck test test:int build`). Report failures honestly.
9. **Commits and PRs: no Co-Authored-By or "generated with" attribution; never commit or push unless asked**
   ([guides/general/git-and-commits.md](guides/general/git-and-commits.md)).

## Repository

```
apps/web                    @hr-event/web, TanStack Start staff panel (port 3000)        -> apps/web/AGENTS.md
apps/api                    @hr-event/api, NestJS 12 + Drizzle + PostgreSQL (port 4000)   -> apps/api/AGENTS.md
packages/contracts          @hr-event/contracts, wire types shared by api and web (compiled, dependency-free)
packages/typescript-config  tsconfig presets (base, library, nestjs)
guides/                     the rules (single source of truth)
docs/                       approved specification (read-only)
.claude/ .opencode/         AI environment: agents, commands, skills (+ hooks for Claude Code)
.githooks/ scripts/         git hooks and the AI-environment checker
```

Layout and conventions are modelled on the sibling MCID repo and the ack-nestjs-boilerplate. Every turbo task depends on `^build`, so `@hr-event/contracts` builds first;
change shared wire types there, never in a copy. CI: `.github/workflows/ci.yml`.

## Commands (repository root)

```bash
pnpm install        # also activates .githooks
pnpm dev            # api :4000, web :3000
pnpm check          # the full gate
pnpm check:ai       # guides / AGENTS / agents / hooks consistency
pnpm check:arch     # web + api architecture rules
pnpm format         # Prettier
pnpm exec intent list   # TanStack skills (run from the repo root)
```

## Environment variables

| App | Var | Default / example |
| --- | --- | --- |
| web | `VITE_API_URL` | `http://localhost:4000` (Zod-validated in `shared/lib/env.ts`) |
| web | `VITE_PUBLIC_FORM_PRIVACY_NOTICE` | empty (privacy wording on the public form, decision #9; empty hides the notice) |
| api | `NODE_ENV` | `development` (`development` / `test` / `production`) |
| api | `PORT` | `4000` |
| api | `DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/hr_events` (required) |
| api | `DATABASE_URL_TEST` | `postgres://postgres:postgres@localhost:5432/hr_events_test` (integration tests only; must end in `_test`) |
| api | `WEB_ORIGIN` | `http://localhost:3000` (CORS) |
| api | `TRUST_PROXY_HOPS` | `0` (reverse-proxy hops to trust for the client IP; `1` behind Caddy) |
| api | `MCID_BASE_URL` | `http://localhost:3001` |
| api | `MCID_API_KEY` | `dev_mcid_api_key` |
| api | `MCID_PROJECT_ID` | `dev_mcid_project_id` |
| api | `MCID_SERVER_ID` | `dev_mcid_server_id` |
| api | `MCID_REDIRECT_URI` | `http://localhost:4000/v1/public/auth/callback` |
| api | `MULTIAI_BASE_URL` | `http://localhost:8000` (MultiAi backend; event sync is off unless both MULTIAI vars are set) |
| api | `MULTIAI_SERVICE_KEY` | `dev_multiai_service_key` (shared secret sent as `X-Service-Key` to MultiAi) |
| api | `SECRETS_ENCRYPTION_KEY` | `0123456789abcdef...` (64 hex characters) |
| api | `WORKERS_ENABLED` | `true` (`true` / `false`) |
| api | `QUEUE_INTERVAL_SECONDS` | `10` |
| api | `PULL_INTERVAL_SECONDS` | `60` |
| api | `EMAIL_PROVIDER` | `log` (`log` / `http` / `smtp`; `log` sends nothing and is refused in production) |
| api | `EMAIL_FROM` | `HR Events <hr@localhost.test>` (sender shown to recipients; required for `http` and `smtp`) |
| api | `EMAIL_HTTP_API_KEY` | `dev_email_http_api_key` (email API key; required for `http`, server only) |
| api | `EMAIL_HTTP_BASE_URL` | `https://app.bortocall.org/v1` |
| api | `EMAIL_SMTP_HOST` | `localhost` (mail server; required for `smtp`) |
| api | `EMAIL_SMTP_PORT` | `587` |
| api | `EMAIL_SMTP_TLS` | `starttls` (`tls` = implicit TLS on 465, `starttls`, `none` = plain, refused in production) |
| api | `EMAIL_SMTP_USER` | `dev_smtp_user` (login; needs `EMAIL_SMTP_PASSWORD` too, omit both for an open relay) |
| api | `EMAIL_SMTP_PASSWORD` | `dev_smtp_password` |
| api | `SESSION_SECRET` | `dev_session_secret_0123456789...` (64 hex characters / min 32 chars) |
| api | `SESSION_TTL_SECONDS` | `604800` (7 days) |
| api | `PERMISSION_CACHE_TTL_SECONDS` | `60` |
| api | `WEB_LOGIN_REDIRECT` | `http://localhost:3000/dashboard` |

Copy each `.env.example` to `.env` (gitignored). Adding a variable: [guides/backend/config-env.md](guides/backend/config-env.md). Server secrets never use the `VITE_` prefix.
MCID credentials (project API key, inbound-webhook signing secret) are not wired yet; they belong to the API only, one set per environment.

## AI environment (what runs for you)

Hooks inject the scope and the guides that apply to the file you edit, block edits to protected files, and run the architecture checkers after every edit.
Reviewer agents: `architecture-guardian`, `backend-guardian`, `spec-guardian`, `state-architect`, `ui-guardian`. Commands: `/new-feature`, `/new-module`, `/add-ui`, `/check`.
Details and how to change any of it without contradictions: [guides/general/ai-workflow.md](guides/general/ai-workflow.md).

## Scaffolding record

- TanStack CLI (from `apps/`): `npx @tanstack/cli@latest create web --agent --package-manager pnpm --tailwind --add-ons tanstack-query,table`
  (`--tailwind` is deprecated and ignored: Tailwind v4 is always on). Its nested git/lockfile/workspace file were removed; demo routes were replaced by mcoli-ui theming.
- `npx @tanstack/intent@latest install` was run interactively in `apps/web`; `@tanstack/intent` is also a root devDependency, so `pnpm exec intent` works from the root.
- `npx mcoli-ui@latest init primary` + `add mc-button mc-card mc-input`, with a Vite `components.json` (`rsc: false`).
- Nest: `npx @nestjs/cli@latest new api --package-manager pnpm --skip-git --skip-install --strict`, then moved to SWC and the ack folder architecture.

## Gotchas

- Run `intent` from the repo root; inside `apps/web` a same-named binary from `@tanstack/devtools-vite` shadows it and crashes.
- Table is **v9** (`useTable`, `tableFeatures`); web tests stub `@tanstack/react-start/server` (no Start request context in unit tests).
- `@hr-event/contracts` is compiled: rebuild it (`pnpm --filter @hr-event/contracts build`) after changing it; turbo does this before dependents.
- Nothing under `dashboard/` ships without the auth guard (`routes/dashboard/route.tsx`; add every new area to `route-access.ts`).
- No ESLint (oxlint instead), no Playwright yet. PostgreSQL runs via `docker compose up -d` (or bring your own).
- Differences from MCID: Nest 12 (ESM, SWC, Vitest, oxlint) vs Nest 11 (CJS, Jest, ESLint).

## Deployment and next steps

Not configured (web: Intent skill `@tanstack/start-client-core#start-core/deployment`; api builds to `dist/`).
Next: `cp .env.example .env` in both apps, start PostgreSQL, `pnpm --filter @hr-event/api db:migrate`; then the backend module structure (being designed with the owner),
then auth (S1) and events (S2) end to end. Open decisions listed in the scope guide need the owner.
