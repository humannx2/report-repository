#!/usr/bin/env sh
set -e

# Railway (and most PaaS) inject $PORT. Default to 8000 for local Docker runs.
PORT="${PORT:-8000}"

# Run migrations if a real DB is configured; for SQLite fallback, create_all in
# app.main handles schema creation, so this is best-effort.
if [ -n "${SKIP_MIGRATIONS:-}" ]; then
    echo "SKIP_MIGRATIONS set; skipping alembic upgrade"
else
    echo "Running alembic upgrade head..."
    alembic upgrade head || echo "alembic upgrade failed (continuing; create_all will run on app startup)"
fi

# Ensure storage dir exists (Railway volume mount, local bind mount, etc.).
mkdir -p "${STORAGE_DIR:-/app/storage}/reports"

echo "Starting uvicorn on 0.0.0.0:${PORT}"
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT}" --proxy-headers --forwarded-allow-ips='*'
