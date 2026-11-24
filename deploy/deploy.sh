#!/usr/bin/env bash
# Deploy one release of HR-Events on the server.
#   ./deploy.sh <git-sha>     deploy (and roll back automatically on failure)
#   ./deploy.sh <older-sha>   manual rollback (migrations are skipped for a rollback
#                             when RUN_MIGRATIONS=false)
# Runs in /opt/hr-events next to compose.prod.yml and .env.
#   RUN_MIGRATIONS=true|false   apply drizzle migrations + seeds first (default true)
set -euo pipefail

cd "$(dirname "$0")"

SHA="${1:?usage: deploy.sh <git-sha>}"
RUN_MIGRATIONS="${RUN_MIGRATIONS:-true}"
COMPOSE=(docker compose -f compose.prod.yml --env-file .env)
API_URL="http://127.0.0.1:14000/v1/public/auth/callback"
WEB_URL="http://127.0.0.1:13001/"

[ -f .env ] || { echo "missing /opt/hr-events/.env" >&2; exit 1; }

previous=""
[ -f .last_sha ] && previous="$(cat .last_sha)"

healthy() {
  # any HTTP answer below 500 means the process is serving
  local code
  for url in "$API_URL" "$WEB_URL"; do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" || true)"
    [ -n "$code" ] && [ "$code" != "000" ] && [ "$code" -lt 500 ] || return 1
  done
}

# NOTE: release() runs inside `if`, where `set -e` is disabled, so every step
# must fail the function explicitly with `|| return 1`.
release() {
  export TAG="sha-$1"
  "${COMPOSE[@]}" pull postgres api web || return 1
  if [ "$2" = "true" ]; then
    "${COMPOSE[@]}" up -d --wait postgres || return 1
    "${COMPOSE[@]}" --profile tools run --rm migrate || return 1
  fi
  "${COMPOSE[@]}" up -d --remove-orphans --wait --wait-timeout 180 || return 1
  # the containers that answer must be the release we asked for
  for service in api web; do
    "${COMPOSE[@]}" ps --format '{{.Image}}' "$service" | grep -q ":sha-$1\$" || return 1
  done
  for _ in $(seq 1 20); do
    healthy && return 0
    sleep 3
  done
  return 1
}

echo "[deploy] releasing sha-$SHA (previous: ${previous:-none}, migrations: $RUN_MIGRATIONS)"
if release "$SHA" "$RUN_MIGRATIONS"; then
  echo "$SHA" > .last_sha
  # keep the disk small: remove older hr-events images, keep this release and
  # the previous one (only our own repositories; other apps on the host are untouched)
  for repo in hr-events-api hr-events-web; do
    docker image ls "ghcr.io/microclub-usthb/$repo" --format '{{.Repository}}:{{.Tag}}' \
      | grep -v -e ":sha-$SHA\$" -e ":sha-${previous:-none}\$" \
      | xargs -r docker rmi >/dev/null 2>&1 || true
  done
  echo "[deploy] sha-$SHA is live"
  exit 0
fi

echo "[deploy] sha-$SHA failed its health check" >&2
"${COMPOSE[@]}" logs --tail 40 api web >&2 || true
if [ -n "$previous" ] && [ "$previous" != "$SHA" ]; then
  echo "[deploy] rolling back to sha-$previous (database migrations are NOT reverted)" >&2
  release "$previous" false || echo "[deploy] rollback failed too, inspect the server" >&2
fi
exit 1
