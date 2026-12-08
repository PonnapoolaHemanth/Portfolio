#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

for cmd in python3 node npm; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: '$cmd' is required but was not found on PATH." >&2
    exit 1
  fi
done

trap 'kill 0' EXIT INT TERM

echo "==> Setting up Python backend..."
if [ ! -d "$BACKEND_DIR/.venv" ]; then
  python3 -m venv "$BACKEND_DIR/.venv"
fi
# shellcheck disable=SC1091
source "$BACKEND_DIR/.venv/bin/activate"
pip install -q -r "$BACKEND_DIR/requirements.txt"

echo "==> Checking local LLM availability..."
LLM_STATUS_MSG="LLM server not detected, using built-in fallback responder"
LLM_PROBE_URL="${LLM_BASE_URL:-http://localhost:11434/v1}/models"
if command -v curl >/dev/null 2>&1 && curl -fsS --max-time 1.5 "$LLM_PROBE_URL" >/dev/null 2>&1; then
  LLM_STATUS_MSG="LLM server detected at ${LLM_BASE_URL:-http://localhost:11434/v1} (model: ${LLM_MODEL:-llama3.2})"
fi
echo "    $LLM_STATUS_MSG"

echo "==> Starting FastAPI backend on http://localhost:8000 ..."
(
  cd "$BACKEND_DIR"
  uvicorn main:app --port 8000 --reload
) &

echo "==> Setting up React + Vite frontend..."
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  (cd "$FRONTEND_DIR" && npm install)
fi

echo "==> Starting Vite frontend on http://localhost:5173 ..."
(
  cd "$FRONTEND_DIR"
  npm run dev -- --port 5173 --host
) &

echo ""
echo "===================================================="
echo " 3D Neighborhood AI Portfolio is running!"
echo " Frontend: http://localhost:5173"
echo " API Docs: http://localhost:8000/docs"
echo " AI Mode:  $LLM_STATUS_MSG"
echo " Press Ctrl+C to stop both servers."
echo "===================================================="
echo ""

wait
