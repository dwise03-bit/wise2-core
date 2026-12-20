#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
if [[ -f .env.local ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.local
  set +a
fi
export WISE_HVAC_DEMO_MODE="${WISE_HVAC_DEMO_MODE:-true}"
export NEXT_PUBLIC_DEMO_MODE="${NEXT_PUBLIC_DEMO_MODE:-true}"
export HOSTNAME="${WISE_HVAC_BIND_HOST:-127.0.0.1}"
exec pnpm dev