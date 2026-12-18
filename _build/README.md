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
- `verify_site.py`: Verifies all 31 PDPs, audio LUFS/TP bounds, internal links, sitemap completeness, meta description lengths, and absence of stale URLs or hardcoded external scratch paths.
- `build_pages.py` / `pages_content.py` / `learn_pages.py` / `how_it_works.py`: Core reading-page templates and generators.
