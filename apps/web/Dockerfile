# syntax=docker/dockerfile:1.7
# Build from the monorepo root:
#   docker build -f apps/web/Dockerfile \
#     --build-arg VITE_API_URL=https://<HR_HOST>/api .
# VITE_* values are compiled into the bundle, so they are build arguments.

ARG NODE_VERSION=24
ARG PNPM_VERSION=12.14.0

FROM node:${NODE_VERSION}-alpine AS base
ARG PNPM_VERSION
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true
RUN npm install -g pnpm@${PNPM_VERSION} && npm cache clean --force
WORKDIR /repo

# ---- build: compile contracts, then the TanStack Start bundle
FROM base AS build
ARG VITE_API_URL
ARG VITE_PUBLIC_FORM_PRIVACY_NOTICE=""
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_PUBLIC_FORM_PRIVACY_NOTICE=${VITE_PUBLIC_FORM_PRIVACY_NOTICE}
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/typescript-config/package.json packages/typescript-config/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter "@hr-event/web..."
COPY packages/contracts packages/contracts
COPY packages/typescript-config packages/typescript-config
COPY apps/web apps/web
# The SSR bundle keeps react, tanstack, zod, ... as external imports, so the
# runtime needs the production dependencies next to dist. Build tooling that
# @tanstack/react-start pulls in transitively (bundlers, native binaries,
# prettier, tailwind compiler) is never imported at runtime and is pruned.
# CD boots the image and curls it, so a prune that breaks SSR fails the build.
RUN pnpm --filter @hr-event/contracts build \
    && pnpm --filter @hr-event/web build \
    && pnpm --filter @hr-event/web --prod deploy /out \
    && cd /out/node_modules/.pnpm \
    && rm -rf @rolldown+* rolldown@* @esbuild+* esbuild@* lightningcss* prettier@* \
       @kobalte+* solid-js@* caniuse-lite@* @tailwindcss+* tailwindcss@* vite@* \
    && find /out/node_modules -type l ! -exec test -e {} \; -delete

# ---- runtime: dist + production node_modules + a small Node server
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/apps/web/dist ./dist
COPY --chown=node:node apps/web/deploy/serve.mjs ./serve.mjs
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=5 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/',{redirect:'manual',signal:AbortSignal.timeout(4000)}).then(r=>process.exit(r.status<500?0:1),()=>process.exit(1))"
CMD ["node", "serve.mjs"]
