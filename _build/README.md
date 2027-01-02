# Site build & audio tooling

All scripts, manifests, and temporary work files live under `_build/` (ignored by GitHub Pages because of the leading `_`). Temporary renders, intermediate WAVs, and ZIP archives are cached inside `_build/.work/` (gitignored).

## Quick commands

- Full site update (using existing vetted demos in `_build/demo_manifest.json`):

      ./_build/rebuild_all.sh

- Re-render and re-vet all 31 VST3 plugins + curated samples, then update and verify the whole site:

      ./_build/rebuild_all.sh --render

## Scripts

- `render_and_vet_audio.py`: Prepares `-14 LUFS` instrument-matched dry stems, renders all 31 Bitdepth VST3 plugins via `stave-bench`, enforces loudness/peak/DC/delta vetting, writes `_build/demo_manifest.json`, encodes `audio/demos/*.m4a`, curates 10 signature 24-bit WAVs (`_build/.work/Bitdepth-Signature-FX-Pack.zip`) + `samples/preview/*.mp3`, and deduplicates session highlights.
  - Env overrides: `BITDEPTH_WORK_DIR` (default `_build/.work`), `STAVE_BENCH` (default `stave-bench` on `PATH` or `../stave/target/release/stave-bench`), `BITDEPTH_VST3_DIR` (default `~/Library/Audio/Plug-Ins/VST3`).
- `update_pdps.py`: Syncs `_build/plugin_media.json` and updates all 31 `/plugins/<slug>/index.html` pages with vetted demos, interactive Dry/Wet waveform bars, SEO metadata, and multi-offer buy cards (preserving `live-plug` WASM and `pdp-buy` blocks).
- `samples_page.py`: Rebuilds `/samples/index.html` from `_build/demo_manifest.json`.
- `update_home.py`: Updates `index.html`, `nam/`, `how-it-works/`, and `_build/` templates.
- `trust_pages.py`: Writes `/trust/`, `/changelog/`, `/roadmap/`, the "Why it's safe to buy" block (home, `/bloom/`, `/plugins/`), every plugin page's "How it's verified" lead and the trust section of `llms.txt`/`llms-full.txt`, between `<!-- trust:… -->`/`<!-- verify:… -->` markers, from `site_facts.json` and the owner-approved wording in `approved/`. Never edit those parts by hand: `verify_site.py` fails when they differ from the data.
  - `site_facts.json` comes from stave: `python3 scripts/site-facts.py --plugins ../stave-plugins --board board.json -o ../bitdepth.audio/_build/site_facts.json`, with `board.json` from `ctrl board bitdepth-audio.work --all` (the roadmap snapshot). It refuses a claim its source no longer supports.
  - `approved/*.json`: wording the owner approved (licence and refund, quoted from the live store policies). An item with no approved file is not shown.
- `compat_pages.py`: Writes `/compatibility/` (every plugin × host × OS, each format linked to the result that decided it) and a "Compatibility" link on every plugin page and `/bloom/`, between `<!-- compat:… -->` markers, from `_build/compat.json`. A host and OS with no recorded cell says "untested"; `verify_site.py` fails when the pages differ from the data.
  - `compat.json` is a snapshot of stave's `compat/` (the host-pass pipeline's results): `python3 _build/compat_pages.py --sync ../stave` with stave checked out at the commit to publish.
- `go_pages.py`: Writes a `/go/<handle>/` page (and `/go/<handle>/checkout/`, `/go/shop/`, `/go/collections/<name>/`) for every product in `_build/shopify_catalog.json`, then rewrites every Shopify link in the site's HTML and JS to it. Each page loads the Cloudflare beacon and then redirects to Shopify with `utm_source=bitdepth.audio&utm_content=<referring page>`, so a buy click is counted as a page view. Run it after the other generators (`rebuild_all.sh` does).
- `verify_site.py`: Verifies all 31 PDPs, audio LUFS/TP bounds, internal links, sitemap completeness, meta description lengths, and absence of stale URLs or hardcoded external scratch paths.
- `build_pages.py` / `pages_content.py` / `learn_pages.py` / `how_it_works.py`: Core reading-page templates and generators.
