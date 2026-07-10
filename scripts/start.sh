#!/bin/bash
# Claude Status — Start API + Dashboard + optional Collector
#
# Usage:
#   ./scripts/start.sh              # API + Dashboard
#   ./scripts/start.sh --all        # API + Dashboard + Collector
#   ./scripts/start.sh --api-only   # API only
#   ./scripts/start.sh --dash-only  # Dashboard only

set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
API_PORT=${PORT:-3001}
DASH_PORT=${DASHBOARD_PORT:-5678}
COLLECTOR_LOG="${ROOT_DIR}/collector.log"

cleanup() {
  echo ""
  echo "⏹  Shutting down Claude Status..."
  if [ -n "$API_PID" ]; then
    kill "$API_PID" 2>/dev/null || true
    echo "   ✕ API server stopped"
  fi
  if [ -n "$DASH_PID" ]; then
    kill "$DASH_PID" 2>/dev/null || true
    echo "   ✕ Dashboard stopped"
  fi
  if [ -n "$COLLECTOR_PID" ]; then
    kill "$COLLECTOR_PID" 2>/dev/null || true
    echo "   ✕ Collector stopped"
  fi
  wait 2>/dev/null || true
  echo "✓ Claude Status stopped"
}

trap cleanup EXIT INT TERM

start_api() {
  echo "■ Starting API server on port ${API_PORT}..."
  (cd "${ROOT_DIR}/packages/api" && node dist/index.js) &
  API_PID=$!
  sleep 2
  if kill -0 "$API_PID" 2>/dev/null; then
    echo "  ✓ API server running (PID: $API_PID)"
  else
    echo "  ✕ API server failed to start"
    exit 1
  fi
}

start_dashboard() {
  echo "■ Starting Dashboard on port ${DASH_PORT}..."
  (cd "${ROOT_DIR}/packages/dashboard" && npm run dev) &
  DASH_PID=$!
  echo "  ✓ Dashboard starting (PID: $DASH_PID)"
}

start_collector() {
  echo "■ Starting Data Collector..."
  (cd "${ROOT_DIR}/packages/collector" && node dist/index.js) > "$COLLECTOR_LOG" 2>&1 &
  COLLECTOR_PID=$!
  echo "  ✓ Collector running (PID: $COLLECTOR_PID, log: $COLLECTOR_LOG)"
}

echo ""
echo "╔══════════════════════════════════════╗"
echo "║     Claude Status                    ║"
echo "║     Local observability for Claude   ║"
echo "╚══════════════════════════════════════╝"
echo ""

MODE="${1:---all}"

case "$MODE" in
  --api-only)
    start_api
    echo ""
    echo "  API:      http://localhost:${API_PORT}"
    echo "  WS:       ws://localhost:${API_PORT}/ws"
    echo ""
    wait "$API_PID"
    ;;
  --dash-only)
    start_dashboard
    echo ""
    echo "  Dashboard: http://localhost:${DASH_PORT}"
    echo ""
    wait "$DASH_PID"
    ;;
  --all|*)
    start_api
    start_dashboard
    start_collector
    echo ""
    echo "  API:        http://localhost:${API_PORT}"
    echo "  WS:         ws://localhost:${API_PORT}/ws"
    echo "  Dashboard:  http://localhost:${DASH_PORT}"
    echo "  Collector:  ${COLLECTOR_LOG}"
    echo ""
    echo "  Press Ctrl+C to stop all services"
    echo ""
    wait
    ;;
esac
