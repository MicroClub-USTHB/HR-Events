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

## Rules

- **Test-only variables** (`DATABASE_URL_TEST`) are read by test tooling (the integration global setup), never by
  `src/`, so they skip `AppEnvSchema` and `configs/` — production must not depend on them. They still get a row in
  `.env.example` and the `AGENTS.md` table (`check:ai` keeps the two in sync).
- Secrets (MCID project API key, inbound-webhook signing secret, email credentials) live only in the API's
  environment, one set **per environment**, never in the web app, never logged, never in responses.
- Names are `UPPER_SNAKE_CASE` in the environment, camelCase inside configs.
- No `NODE_ENV` branching in business code; if behaviour differs per environment it is a config value.
- Keep defaults safe: a default that opens access or skips a check is forbidden.
