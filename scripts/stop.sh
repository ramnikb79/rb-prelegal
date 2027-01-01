#!/usr/bin/env bash
# Stops the Prelegal server. Shared by stop-mac.sh and stop-linux.sh.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_FILE="$ROOT/.run/backend.pid"

if [ ! -f "$PID_FILE" ]; then
  echo "Prelegal is not running (no .run/backend.pid)."
  exit 0
fi

SERVER_PID="$(cat "$PID_FILE")"

if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "No process with PID $SERVER_PID; clearing the stale pid file."
  rm -f "$PID_FILE"
  exit 0
fi

# `uv run` spawns uvicorn as a child, so the child goes first, then the parent.
pkill -TERM -P "$SERVER_PID" 2>/dev/null || true
kill -TERM "$SERVER_PID" 2>/dev/null || true

for _ in $(seq 1 20); do
  kill -0 "$SERVER_PID" 2>/dev/null || break
  sleep 0.5
done
kill -0 "$SERVER_PID" 2>/dev/null && kill -KILL "$SERVER_PID" 2>/dev/null || true

rm -f "$PID_FILE"
echo "Stopped Prelegal (PID $SERVER_PID)."
