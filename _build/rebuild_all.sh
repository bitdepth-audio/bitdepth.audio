#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export BITDEPTH_WORK_DIR="${BITDEPTH_WORK_DIR:-$ROOT/_build/.work}"

if [[ "${1:-}" == "--render" ]]; then
  echo "==> Rendering and vetting all 31 plugin demos + curated samples..."
  python3 "$ROOT/_build/render_and_vet_audio.py"
fi

echo "==> Updating 31 plugin PDPs..."
python3 "$ROOT/_build/update_pdps.py"

echo "==> Rebuilding /samples/..."
python3 "$ROOT/_build/samples_page.py"

echo "==> Updating homepage & core SEO..."
python3 "$ROOT/_build/update_home.py"

echo "==> Running full site verification..."
python3 "$ROOT/_build/verify_site.py"
