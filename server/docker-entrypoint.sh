#!/bin/sh
set -e

echo "[entrypoint] Running database migrations..."
npx prisma migrate deploy --schema=server/prisma/schema.prisma

if [ "$SEED_ON_BOOT" = "true" ]; then
  echo "[entrypoint] Seeding database (admin account)..."
  npx tsx server/prisma/seed.ts || echo "[entrypoint] Seed skipped/failed (likely already seeded)"
fi

echo "[entrypoint] Starting server..."
exec "$@"
