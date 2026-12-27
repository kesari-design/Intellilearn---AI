#!/usr/bin/env bash
# Restores MySQL database, uploaded PDFs, and FAISS indexes from a backup directory.
# Usage:  bash deployment/oracle/scripts/restore.sh "${HOME}/intellilearn-backups/YYYY-MM-DD_HHMMSS"
set -euo pipefail

BACKUP_PATH="${1:-}"
if [[ -z "${BACKUP_PATH}" || ! -d "${BACKUP_PATH}" ]]; then
  echo "Usage: bash deployment/oracle/scripts/restore.sh \${HOME}/intellilearn-backups/YYYY-MM-DD_HHMMSS"
  exit 1
fi

for f in mysql.sql.gz uploads.tar.gz faiss.tar.gz; do
  if [[ ! -f "${BACKUP_PATH}/${f}" ]]; then
    echo "ERROR: Missing expected backup file: ${BACKUP_PATH}/${f}"
    exit 1
  fi
done

if [[ ! -f .env.prod ]]; then
  echo "ERROR: .env.prod not found in current directory."
  exit 1
fi

read -r -p "This will OVERWRITE current MySQL data, PDFs, and FAISS indexes. Continue? (yes/no): " CONFIRM
if [[ "${CONFIRM}" != "yes" ]]; then
  echo "Restore cancelled."
  exit 0
fi

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.prod"
PROJECT_NAME="$(${COMPOSE} config --format json | python3 -c "import sys,json; print(json.load(sys.stdin)['name'])")"

echo "[1/4] Stopping backend and ai-service during restore..."
${COMPOSE} stop backend ai-service

echo "[2/4] Restoring MySQL database..."
gunzip -c "${BACKUP_PATH}/mysql.sql.gz" | ${COMPOSE} exec -T mysql sh -c \
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -u root "$MYSQL_DATABASE"'

echo "[3/4] Restoring uploaded PDFs and FAISS vector indexes..."
docker run --rm \
  -v "${PROJECT_NAME}_uploads_data:/target" \
  -v "${BACKUP_PATH}:/backup:ro" \
  alpine:3.20 sh -c "rm -rf /target/* && tar -xzf /backup/uploads.tar.gz -C /target"

docker run --rm \
  -v "${PROJECT_NAME}_faiss_data:/target" \
  -v "${BACKUP_PATH}:/backup:ro" \
  alpine:3.20 sh -c "rm -rf /target/* && tar -xzf /backup/faiss.tar.gz -C /target"

echo "[4/4] Starting backend and ai-service..."
${COMPOSE} start ai-service backend

echo "Restore completed from ${BACKUP_PATH}. Verify health and login."
