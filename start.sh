#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting CyberShield Backend on http://127.0.0.1:8000 ..."
(
  cd "$ROOT_DIR/backend"
  PYTHONPATH=. .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
) &
BACKEND_PID=$!

echo "Starting CyberShield Frontend on http://127.0.0.1:5173 ..."
(
  cd "$ROOT_DIR/frontend"
  PATH="/Users/arshad/.local/node/bin:$PATH" npm run dev
) &
FRONTEND_PID=$!

trap 'kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true' EXIT
wait
