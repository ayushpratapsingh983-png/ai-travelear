#!/usr/bin/env bash
# ------------------------------------------------------------
# AI Travelear — Run both servers with one command.
# Usage:
#   ./run.sh         # start backend + frontend
#   ./run.sh stop    # kill both
# ------------------------------------------------------------

set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_PORT=8000
FRONTEND_PORT=5173

start_backend() {
  echo "🔧  Starting backend on port $BACKEND_PORT ..."
  cd "$ROOT/backend"
  if [ ! -d "venv" ]; then
    echo "📦  Creating Python venv ..."
    python -m venv venv
  fi
  # shellcheck disable=SC1091
  source venv/bin/activate
  pip install -q -r requirements.txt
  if [ ! -f ".env" ]; then
    echo "⚠️   No .env found — copying from .env.example"
    cp .env.example .env
    echo "👉  Edit backend/.env and add your OPENROUTER_API_KEY"
  fi
  python main.py &
  echo $! > "$ROOT/.backend.pid"
}

start_frontend() {
  echo "🎨  Starting frontend on port $FRONTEND_PORT ..."
  cd "$ROOT/frontend"
  if [ ! -d "node_modules" ]; then
    echo "📦  Installing npm packages ..."
    npm install
  fi
  npm run dev &
  echo $! > "$ROOT/.frontend.pid"
}

stop_all() {
  echo "🛑  Stopping servers ..."
  [ -f "$ROOT/.backend.pid"  ] && kill "$(cat "$ROOT/.backend.pid")"  2>/dev/null || true
  [ -f "$ROOT/.frontend.pid" ] && kill "$(cat "$ROOT/.frontend.pid")" 2>/dev/null || true
  rm -f "$ROOT/.backend.pid" "$ROOT/.frontend.pid"
  echo "✅  Stopped."
}

case "${1:-start}" in
  stop)  stop_all ;;
  start) start_backend; start_frontend ;;
  *)     echo "Usage: $0 {start|stop}"; exit 1 ;;
esac
