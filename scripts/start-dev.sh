#!/usr/bin/env bash
# Start ConnectXGEN locally: Redis + Django/Channels (Daphne) + Vite frontend.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

echo "==> ConnectXGEN local start"

# 1. Redis -------------------------------------------------------------------
if ! redis-cli ping >/dev/null 2>&1; then
  echo "==> Starting Redis"
  if command -v redis-server >/dev/null 2>&1; then
    redis-server --daemonize yes
    sleep 1
  else
    echo "Redis is not installed. Install redis-server and retry." >&2
    exit 1
  fi
fi
echo "==> Redis: $(redis-cli ping)"

# 2. Backend -----------------------------------------------------------------
cd "$BACKEND_DIR"
if [ ! -d venv ]; then
  echo "==> Creating Python virtual environment"
  python3 -m venv venv
fi
# shellcheck disable=SC1091
source venv/bin/activate

if [ ! -f .env ]; then
  cp .env.example .env
fi

echo "==> Installing backend dependencies (if needed)"
pip install -q -r requirements.txt

echo "==> Applying migrations"
python manage.py migrate --noinput

echo "==> Starting Daphne on http://127.0.0.1:8000"
venv/bin/daphne -b 127.0.0.1 -p 8000 config.asgi:application &
BACKEND_PID=$!
cleanup() {
  echo ""
  echo "==> Stopping backend (pid $BACKEND_PID)"
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# Wait for backend to accept connections
for _ in $(seq 1 30); do
  if curl -s -o /dev/null "http://127.0.0.1:8000/admin/login/"; then
    break
  fi
  sleep 1
done

# 3. Frontend ----------------------------------------------------------------
cd "$FRONTEND_DIR"
if [ ! -d node_modules ]; then
  echo "==> Installing frontend dependencies"
  npm install
fi
if [ ! -f .env ]; then
  cp .env.example .env
fi

echo ""
echo "============================================================"
echo "  ConnectXGEN is starting"
echo "  Frontend : http://127.0.0.1:5173"
echo "  Backend  : http://127.0.0.1:8000/api/"
echo "  Admin    : http://127.0.0.1:8000/admin/"
echo "  WebSocket: ws://127.0.0.1:8000/ws/chat/"
echo "  Console  : http://127.0.0.1:5173/admin (owner/admin/staff)"
echo "  Report   : docs/ConnectXGEN_Project_Report.pdf"
echo "  Stop     : Ctrl+C"
echo "============================================================"
echo ""

npm run dev -- --host 127.0.0.1 --port 5173
