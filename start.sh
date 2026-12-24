#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PORT="${1:-8080}"
echo "AlwaysOn disponible en: http://127.0.0.1:${PORT}"
exec python3 -m http.server "${PORT}" --bind 127.0.0.1
