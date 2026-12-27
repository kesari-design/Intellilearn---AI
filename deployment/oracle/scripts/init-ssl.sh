#!/usr/bin/env bash
# First-time Let's Encrypt HTTPS setup for IntelliLearn AI on Oracle Ubuntu VM (DuckDNS / free domain).
# Run from the repository root:  bash deployment/oracle/scripts/init-ssl.sh
set -euo pipefail

if [[ ! -f .env.prod ]]; then
  echo "ERROR: .env.prod not found. Copy .env.prod.example to .env.prod and fill in your values first."
  exit 1
fi

read_env_var() {
  local key="$1"
  local file="${2:-.env.prod}"
  local raw
  raw="$(grep -E "^[[:space:]]*${key}=" "${file}" | tail -n 1 | cut -d'=' -f2- || true)"
  raw="${raw%$'\r'}"
  if [[ ( "${raw}" == \"*\" && "${raw}" == *\" ) || ( "${raw}" == \'*\' && "${raw}" == *\' ) ]]; then
    raw="${raw:1:${#raw}-2}"
  fi
  printf '%s' "${raw}"
}

DOMAIN_NAME="$(read_env_var "DOMAIN_NAME")"
CERTBOT_EMAIL="$(read_env_var "CERTBOT_EMAIL")"
export DOMAIN_NAME

if [[ -z "${DOMAIN_NAME}" || "${DOMAIN_NAME}" == "your-subdomain.duckdns.org" ]]; then
  echo "ERROR: Set your real DOMAIN_NAME in .env.prod (e.g., my-intellilearn.duckdns.org)."
  exit 1
fi

if [[ -z "${CERTBOT_EMAIL}" || "${CERTBOT_EMAIL}" == "your-email@example.com" ]]; then
  echo "ERROR: Set your real CERTBOT_EMAIL in .env.prod."
  exit 1
fi

ACTIVE_CONF="deployment/oracle/nginx/active.conf"
INIT_TMPL="deployment/oracle/nginx/nginx-init.conf.template"
PROD_TMPL="deployment/oracle/nginx/nginx.conf.template"

echo "[1/4] Rendering HTTP-only Nginx config for ACME challenge..."
envsubst '${DOMAIN_NAME}' < "${INIT_TMPL}" > "${ACTIVE_CONF}"

echo "[2/4] Starting production stack (MySQL, AI Service, Spring Boot, Nginx, Certbot)..."
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

echo "[3/4] Requesting Let's Encrypt TLS certificate for ${DOMAIN_NAME}..."
docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm --entrypoint certbot certbot \
  certonly --webroot -w /var/www/certbot \
  -d "${DOMAIN_NAME}" \
  --email "${CERTBOT_EMAIL}" \
  --agree-tos --no-eff-email --non-interactive

echo "[4/4] Switching Nginx to HTTPS production config and reloading..."
envsubst '${DOMAIN_NAME}' < "${PROD_TMPL}" > "${ACTIVE_CONF}"
docker compose -f docker-compose.prod.yml --env-file .env.prod exec nginx nginx -t
docker compose -f docker-compose.prod.yml --env-file .env.prod exec nginx nginx -s reload

echo ""
echo "HTTPS enabled! Open: https://${DOMAIN_NAME}"
echo "Certbot container renews certificates every 12h (no Docker socket exposed)."
echo "Enable the host-side Nginx reload cron from ORACLE_CLOUD_DEPLOYMENT_GUIDE.md Step 7 so renewed certs take effect automatically."
echo "Test renewal anytime with:"
echo "  docker compose -f docker-compose.prod.yml --env-file .env.prod exec certbot certbot renew --dry-run"
