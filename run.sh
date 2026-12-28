#!/usr/bin/env bash
# ./run.sh            install what is missing, build the site once, start everything on http://localhost:8000
# ./run.sh build      build the website again (after a change in frontend/)
# ./run.sh snapshot   build a website that works without the service (search is off); result: frontend/out
# ./run.sh test       run all checks
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-8003}"; HOST="${HOST:-127.0.0.1}"
PY=backend/.venv/bin/python
if [ ! -x "$PY" ]; then python3 -m venv backend/.venv; "$PY" -m pip install -q -r backend/requirements.txt; fi
site() { [ -d frontend/node_modules ] || (cd frontend && npm install --no-audit --no-fund); (cd frontend && npm run build); }
case "${1:-start}" in
  build) site ;;
  snapshot) site; (cd backend && .venv/bin/python -m app.snapshot ../frontend/out/snapshot) ;;
  test) (cd backend && .venv/bin/python -m pytest -q tests); (cd frontend && npm run typecheck) ;;
  start) [ -d frontend/out ] || site
    echo "Website and API: http://$HOST:$PORT   (stop with Ctrl+C)"
    cd backend && exec .venv/bin/python -m uvicorn app.main:app --host "$HOST" --port "$PORT" ;;
  *) sed -n '2,5p' "$0"; exit 1 ;;
esac
