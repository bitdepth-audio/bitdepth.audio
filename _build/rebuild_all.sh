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

echo "==> Syncing catalog, pricing, bundles & AI facts across reading pages..."
python3 "$ROOT/_build/sync_site_catalog.py"

echo "==> Writing /trust/, /changelog/, /roadmap/ and the trust blocks from site_facts.json..."
python3 "$ROOT/_build/trust_pages.py"

echo "==> Writing /compatibility/ and its links from compat.json..."
python3 "$ROOT/_build/compat_pages.py"

echo "==> Building /blog/ articles, RSS feed & sitemap.xml..."
python3 "$ROOT/_build/blog_pages.py"

echo "==> Writing /go/ pages and routing Shopify links through them..."
python3 "$ROOT/_build/go_pages.py"

# HOLIDAY25 came off on 2026-12-29 (the store stopped applying the code). To bring the banner back,
# check a cart first, then drop --remove here.
echo "==> Holiday sale banner: off..."
python3 "$ROOT/_build/sale_banner.py" --remove

echo "==> Running full site verification..."
python3 "$ROOT/_build/verify_site.py"
