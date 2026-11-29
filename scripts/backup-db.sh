#!/usr/bin/env bash
# Backup PostgreSQL (run from project root with Docker postgres up)
set -euo pipefail
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
OUT="backups/refjobb_${TIMESTAMP}.sql"
mkdir -p backups
docker exec refjobb-postgres pg_dump -U refjobb refjobb > "$OUT"
echo "Backup written to $OUT"
