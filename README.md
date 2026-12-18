<p align="center">
  <a href="https://bitdepth.audio"><img src="img/og.png" alt="Bloom DAW, Halflife & 31 VST3/CLAP Plugins by Bitdepth Audio" width="760"></a>
</p>

# bitdepth.audio

The website for **Bitdepth Audio** — **Bloom DAW**, **Halflife**, and **31 VST3 & CLAP studio plugins** for Apple Silicon macOS (notarized), Windows, and Linux. Live at **[bitdepth.audio](https://bitdepth.audio)** and **[shop.bitdepth.audio](https://shop.bitdepth.audio)**.

- **Bitdepth Complete Studio ($39):** [Bloom DAW + Halflife + All 31 Plugins](https://shop.bitdepth.audio/products/complete-studio)
- **Bloom DAW + All 31 Plugins ($19 Founder Tier):** [Early Access on the Bitdepth Shop](https://shop.bitdepth.audio/products/bloom)
- **Curated Studio Bundles ($29) & Standalone Plugins ($14.99–$19.99):** [Browse Bundles](https://shop.bitdepth.audio/collections/bundles) · [Browse Plugins](https://shop.bitdepth.audio/collections/plugins)
- **Halflife ($9.99 Mac App):** [100× Paulstretch & Tape Decay](https://shop.bitdepth.audio/products/halflife)
- **Try Free in Browser ($0):** [Bloom WebAssembly DAW](https://bitdepth.audio/bloom/try/) · [Free 24-bit WAV Samples](https://bitdepth.audio/samples/)
- **Open-Source Plugins & Framework (MIT):** [bitdepth-audio/stave-plugins](https://github.com/bitdepth-audio/stave-plugins) · [bitdepth-audio/stave](https://github.com/bitdepth-audio/stave)
- **Community:** [Discord](https://discord.com/invite/Pzs5bxfKk) · [r/bitdepth_audio](https://www.reddit.com/r/bitdepth_audio/) · [YouTube](https://www.youtube.com/@bitdepth_audio)

## Repository Structure

Static site served via GitHub Pages (`CNAME` → `bitdepth.audio`, `.nojekyll`):

| Path | Description |
|---|---|
| `index.html`, `site.css` | Homepage with Dry/Wet waveform proof, studio bundles, and pricing |
| `plugins/`, `plugins/<slug>/` | 31 interactive WebAssembly plugin PDPs with loudness-matched Dry/Wet demos |
| `halflife/` | Halflife Mac app showcase + 12 free Destroyed archival WAV renders |
| `blog/` | Technical DSP & music-production articles with live embedded WASM plugins |
| `samples/` | 18 Dry/Wet showcases + downloadable 24-bit royalty-free WAV packs |
| `bloom/`, `bloom/try/` | Bloom DAW overview and live browser WebAssembly DAW |
| `features/`, `nam/`, `capture/`, `mcp/`, `faq/`, `learn/` | Product guides and step-by-step documentation |
| `llms.txt`, `llms-full.txt` | Structured catalog & pricing reference for AI assistants |
| `_build/` | Site update, blog generation, and automated verification scripts (`rebuild_all.sh`) |

## Rebuilding & Verification

```sh
./_build/rebuild_all.sh
```

Runs `update_pdps.py`, `samples_page.py`, `update_home.py`, `blog_pages.py`, `sync_site_catalog.py`, refreshes `sitemap.xml`, and validates all 31 plugin PDPs, audio LUFS/TP specs, meta description lengths, internal links, and zero leaked URLs via `verify_site.py`.
