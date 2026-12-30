#!/usr/bin/env sh
set -eu

echo "Running database migrations..."
python -m alembic upgrade head

if [ "${RUN_SEED:-false}" = "true" ]; then
  echo "RUN_SEED=true -> Running idempotent seed..."
  python -m app.db.seed
fi

echo "Starting Uvicorn on port ${PORT:-8000}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
