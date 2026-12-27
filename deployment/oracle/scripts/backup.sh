#!/usr/bin/env bash
# Creates a consistent backup of MySQL database, uploaded PDFs, and FAISS indexes.
# Usage:  bash deployment/oracle/scripts/backup.sh
# Optional env: BACKUP_DIR=${HOME}/intellilearn-backups  KEEP_DAYS=7
set -euo pipefail

BACKUP_ROOT="${BACKUP_DIR:-${HOME}/intellilearn-backups}"
KEEP_DAYS="${KEEP_DAYS:-7}"
STAMP="$(date -u +%Y-%m-%d_%H%M%S)"
TARGET="${BACKUP_ROOT}/${STAMP}"
COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.prod"

if [[ ! -f .env.prod ]]; then
  echo "ERROR: .env.prod not found in current directory."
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

DB_NAME_VAL="$(read_env_var "DB_NAME")"
DB_NAME_VAL="${DB_NAME_VAL:-intellilearn_db}"

mkdir -p "${TARGET}"
chmod 700 "${BACKUP_ROOT}" "${TARGET}"

echo "[1/3] Backing up MySQL database (${DB_NAME_VAL})..."
${COMPOSE} exec -T mysql sh -c \
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump --single-transaction --routines --triggers -u root "$MYSQL_DATABASE"' \
  | gzip > "${TARGET}/mysql.sql.gz"

PROJECT_NAME="$(${COMPOSE} config --format json | python3 -c "import sys,json; print(json.load(sys.stdin)['name'])")"

echo "[2/3] Backing up uploaded PDFs (uploads_data volume)..."
docker run --rm \
  -v "${PROJECT_NAME}_uploads_data:/source:ro" \
  -v "${TARGET}:/backup" \
  alpine:3.20 tar -czf /backup/uploads.tar.gz -C /source .

echo "[3/3] Backing up FAISS vector indexes (faiss_data volume)..."
docker run --rm \
  -v "${PROJECT_NAME}_faiss_data:/source:ro" \
  -v "${TARGET}:/backup" \
  alpine:3.20 tar -czf /backup/faiss.tar.gz -C /source .

# Restrict archive permissions because backups contain user data and encrypted keys
chmod 600 "${TARGET}"/*

echo "Pruning backups older than ${KEEP_DAYS} days..."
find "${BACKUP_ROOT}" -mindepth 1 -maxdepth 1 -type d -mtime +"${KEEP_DAYS}" -exec rm -rf {} +

echo "Backup completed: ${TARGET}"
ls -lh "${TARGET}"
