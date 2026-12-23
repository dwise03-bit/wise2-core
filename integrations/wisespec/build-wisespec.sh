#!/usr/bin/env bash
# Build WiseSpec 3D for WISE² /hvac/ (simulation). Does not push upstream.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$ROOT/../.." && pwd)"
PIN="d8e3796b7c0a4e5b1583fe3ee34be954de71a83c"
# Keep checkout outside the monorepo so Vite does not pick up root postcss.config.js
UPSTREAM="${WISESPEC_UPSTREAM_DIR:-/tmp/wisespec-3d-upstream}"

mkdir -p "$(dirname "$UPSTREAM")"
if [[ ! -d "$UPSTREAM/.git" ]]; then
  git clone https://github.com/wisevillain86/wisespec-3d.git "$UPSTREAM"
fi

cd "$UPSTREAM"
git fetch origin "$PIN" --depth 1
git checkout --force "$PIN"
git clean -fdx

git apply --check "$ROOT/wise2-deployment.patch"
git apply "$ROOT/wise2-deployment.patch"
cp "$ROOT/HvacSnapshotPanel.tsx" src/components/
cp "$ROOT/hvacSnapshotAdapter.ts" src/lib/

git apply --check "$ROOT/wise2-platform-nav.patch"
git apply "$ROOT/wise2-platform-nav.patch"
cp "$ROOT/Wise2HvacPlatformNav.tsx" src/components/
cp "$ROOT/hvacPlatformNavData.ts" src/lib/

npm ci
npm run build

echo "Built: $UPSTREAM/dist (Vite base /hvac/)"