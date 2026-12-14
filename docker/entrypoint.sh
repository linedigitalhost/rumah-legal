#!/bin/sh
# Entrypoint container app (ADR 0002):
# 1. Jalankan migrasi database (bisa dimatikan dengan MIGRATE_ON_START=false)
# 2. Jalankan server Next.js standalone
set -eu

if [ "${MIGRATE_ON_START:-true}" = "true" ]; then
  echo "[entrypoint] Menjalankan prisma migrate deploy..."
  attempt=1
  until node /opt/migrate/node_modules/prisma/build/index.js migrate deploy \
      --config /opt/migrate/prisma.config.ts; do
    if [ "$attempt" -ge 10 ]; then
      echo "[entrypoint] Migrasi gagal setelah $attempt percobaan. Berhenti." >&2
      exit 1
    fi
    echo "[entrypoint] Database belum siap, coba lagi dalam 3 detik ($attempt/10)..."
    attempt=$((attempt + 1))
    sleep 3
  done
fi

mkdir -p "${STORAGE_DIR:-/data/files}"

echo "[entrypoint] Menjalankan server di port ${PORT:-3000}..."
exec node /app/server.js
