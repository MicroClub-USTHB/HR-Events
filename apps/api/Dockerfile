# syntax=docker/dockerfile:1.7
# Build from the monorepo root:  docker build -f apps/api/Dockerfile .

ARG NODE_VERSION=24
ARG PNPM_VERSION=12.14.0

FROM node:${NODE_VERSION}-alpine AS base
ARG PNPM_VERSION
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true
RUN npm install -g pnpm@${PNPM_VERSION} && npm cache clean --force
WORKDIR /repo

# ---- build: install the api and what it depends on, compile contracts + api
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/typescript-config/package.json packages/typescript-config/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts=false --filter "@hr-event/api..."
COPY packages/contracts packages/contracts
COPY packages/typescript-config packages/typescript-config
COPY apps/api apps/api
RUN pnpm --filter @hr-event/contracts build \
    && pnpm --filter @hr-event/api build \
    && pnpm --filter @hr-event/api --prod deploy /out

# ---- runtime: production dependencies only, no build tools, non-root
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production \
    PORT=4000
WORKDIR /app
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /out/package.json ./package.json
COPY --from=build --chown=node:node /repo/apps/api/dist ./dist
COPY --from=build --chown=node:node /repo/apps/api/drizzle ./drizzle
COPY --from=build --chown=node:node /repo/apps/api/scripts/db-migrate.mjs /repo/apps/api/scripts/db-seed.mjs ./scripts/
USER node
EXPOSE 4000
# The API has no health route. Any HTTP answer from a public route means the
# process is up and serving (the route itself answers 4xx without a code).
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/v1/public/auth/callback',{redirect:'manual',signal:AbortSignal.timeout(4000)}).then(()=>process.exit(0),()=>process.exit(1))"
# MIGRATE_ON_START=true (compose default): apply drizzle migrations and the
# idempotent seeds first, so a Watchtower-pulled image is ready by itself.
CMD ["sh", "-c", "if [ \"$MIGRATE_ON_START\" = true ]; then node scripts/db-migrate.mjs && node scripts/db-seed.mjs; fi && exec node dist/main"]
