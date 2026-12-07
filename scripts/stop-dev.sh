#!/usr/bin/env bash
# Stop local ConnectXGEN processes started by scripts/start-dev.sh.
set -uo pipefail

pkill -f "daphne -b 127.0.0.1 -p 8000" 2>/dev/null && echo "Stopped backend" || true
pkill -f "vite --host 127.0.0.1 --port 5173" 2>/dev/null && echo "Stopped frontend" || true
pkill -f "vite.*5173" 2>/dev/null || true
echo "Redis was left running. Stop it with: redis-cli shutdown"
