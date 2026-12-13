#!/usr/bin/env bash
# Based on Dr. Olsen's textbook ch.25 startup script. Changes: pinned Malloyyo commit, instance name,
# telemetry off, 2 GB swap (for the e2-micro runtime). Secrets come from VM metadata, never from this file.
set -euo pipefail
exec > >(tee -a /var/log/malloyyo-startup.log) 2>&1
echo "=== Malloyyo startup $(date -u) ==="
meta() {
  curl -sf -H "Metadata-Flavor: Google" \
    "http://metadata.google.internal/computeMetadata/v1/instance/attributes/$1" 2>/dev/null || true
}
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
if ! command -v docker >/dev/null 2>&1; then
  apt-get update
  apt-get install -y ca-certificates curl git openssl
  curl -fsSL https://get.docker.com | sh
fi
mkdir -p /opt/malloyyo
cd /opt/malloyyo
COMMIT=$(meta malloyyo-commit)
COMMIT=${COMMIT:-37c0e1839a7ebbdd030dddbd8c28f433737b09e2}
if [ ! -d /opt/malloyyo/app ]; then
  git clone https://github.com/malloydata/malloyyo.git /opt/malloyyo/app
fi
git -C /opt/malloyyo/app checkout -q "$COMMIT"
if ! docker image inspect malloyyo:local >/dev/null 2>&1; then
  docker build -t malloyyo:local /opt/malloyyo/app
fi
[ -f /opt/malloyyo/.auth_secret ] || openssl rand -base64 32 > /opt/malloyyo/.auth_secret
[ -f /opt/malloyyo/.pg_pass ]     || openssl rand -hex 16     > /opt/malloyyo/.pg_pass
chmod 600 /opt/malloyyo/.auth_secret /opt/malloyyo/.pg_pass
AUTH_SECRET=$(cat /opt/malloyyo/.auth_secret)
PG_PASS=$(cat /opt/malloyyo/.pg_pass)
APP_BASE_URL=$(meta app-base-url)
APP_ADMIN_EMAILS=$(meta app-admin-emails)
AUTH_GOOGLE_ID=$(meta auth-google-id)
AUTH_GOOGLE_SECRET=$(meta auth-google-secret)
# Preferred: read the client secret from Secret Manager (VM service account has accessor on that one secret only).
SECRET_NAME=$(meta auth-google-secret-name)
if [ -n "$SECRET_NAME" ]; then
  GCP_PROJECT=$(curl -sf -H "Metadata-Flavor: Google" http://metadata.google.internal/computeMetadata/v1/project/project-id)
  TOKEN=$(curl -sf -H "Metadata-Flavor: Google" "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token" | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
  AUTH_GOOGLE_SECRET=$(curl -sf -H "Authorization: Bearer ${TOKEN}" \
    "https://secretmanager.googleapis.com/v1/projects/${GCP_PROJECT}/secrets/${SECRET_NAME}/versions/latest:access" \
    | python3 -c 'import sys,json,base64;print(base64.b64decode(json.load(sys.stdin)["payload"]["data"]).decode(),end="")')
  unset TOKEN
  [ -n "$AUTH_GOOGLE_SECRET" ] || { echo "ERROR: could not read secret ${SECRET_NAME}"; exit 1; }
fi
EXTRA_ENV=$(meta extra-env)
HOST_ONLY="${APP_BASE_URL#https://}"
HOST_ONLY="${HOST_ONLY#http://}"
cat > /opt/malloyyo/.env <<EOF
APP_BASE_URL=${APP_BASE_URL}
POSTGRES_PASSWORD=${PG_PASS}
DATABASE_URL=postgresql://malloyyo:${PG_PASS}@postgres:5432/malloyyo
AUTH_SECRET=${AUTH_SECRET}
APP_ADMIN_EMAILS=${APP_ADMIN_EMAILS}
INSTANCE_NAME=Maritime Intelligence
INSTANCE_CODE=maritime
MALLOYYO_TELEMETRY_DISABLED=1
EOF
[ -n "$AUTH_GOOGLE_ID" ]     && echo "AUTH_GOOGLE_ID=${AUTH_GOOGLE_ID}"         >> /opt/malloyyo/.env
[ -n "$AUTH_GOOGLE_SECRET" ] && echo "AUTH_GOOGLE_SECRET=${AUTH_GOOGLE_SECRET}" >> /opt/malloyyo/.env
[ -n "$EXTRA_ENV" ]          && printf "\n%s\n" "$EXTRA_ENV"                    >> /opt/malloyyo/.env
chmod 600 /opt/malloyyo/.env
if [[ "$HOST_ONLY" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  printf '%s {\n  tls internal\n  reverse_proxy malloyyo:3000\n}\n' "$HOST_ONLY" > /opt/malloyyo/Caddyfile
else
  printf '%s {\n  reverse_proxy malloyyo:3000\n}\n' "$HOST_ONLY" > /opt/malloyyo/Caddyfile
fi
cat > /opt/malloyyo/docker-compose.yml <<'EOF'
services:
  postgres:
    image: postgres:17
    restart: unless-stopped
    environment:
      POSTGRES_USER: malloyyo
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: malloyyo
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U malloyyo"]
      interval: 5s
      timeout: 5s
      retries: 10
  malloyyo:
    image: malloyyo:local
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    env_file:
      - .env
    expose:
      - "3000"
  caddy:
    image: caddy:2
    restart: unless-stopped
    depends_on:
      - malloyyo
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
volumes:
  pgdata:
  caddy_data:
  caddy_config:
EOF
docker compose -f /opt/malloyyo/docker-compose.yml up -d --force-recreate malloyyo caddy
docker compose -f /opt/malloyyo/docker-compose.yml up -d
echo "=== Malloyyo startup complete $(date -u) ==="
