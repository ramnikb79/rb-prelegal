#!/usr/bin/env bash
# Builds the frontend and serves the app and API from http://localhost:8000.
# Shared by start-mac.sh and start-linux.sh.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUN_DIR="$ROOT/.run"
PID_FILE="$RUN_DIR/backend.pid"
LOG_FILE="$RUN_DIR/backend.log"
PORT=8000

mkdir -p "$RUN_DIR"

if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
  echo "Prelegal is already running (PID $(cat "$PID_FILE"))."
  echo "Stop it first with scripts/stop-mac.sh or scripts/stop-linux.sh."
  exit 1
fi
rm -f "$PID_FILE"

echo "==> Installing backend dependencies"
(cd "$ROOT/backend" && uv sync)

echo "==> Building the frontend (static export)"
cd "$ROOT/frontend"
[ -d node_modules ] || npm install
npm run build
cd "$ROOT"

echo "==> Starting the server"
(
  cd "$ROOT/backend"
  uv run uvicorn app.main:app --host 127.0.0.1 --port "$PORT"
) >"$LOG_FILE" 2>&1 &
echo $! >"$PID_FILE"

for _ in $(seq 1 120); do
  sleep 0.5
  if ! kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then break; fi
  if curl -fsS "http://localhost:$PORT/api/health" >/dev/null 2>&1; then
    echo
    echo "Prelegal is running at http://localhost:$PORT"
    echo "API docs:              http://localhost:$PORT/docs"
    echo "Logs:                  $LOG_FILE"
    exit 0
  fi
done

# Leave nothing holding the port, or the next start cannot bind it.
SERVER_PID="$(cat "$PID_FILE")"
pkill -TERM -P "$SERVER_PID" 2>/dev/null || true
kill -TERM "$SERVER_PID" 2>/dev/null || true
rm -f "$PID_FILE"

echo "The server did not become healthy. Last lines of $LOG_FILE:"
tail -n 20 "$LOG_FILE"
exit 1
