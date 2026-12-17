<p align="center">
  <a href="https://bitdepth.audio"><img src="img/og.png" alt="Bloom, the future of the DAW. A DAW by Bitdepth Audio." width="760"></a>
</p>

# bitdepth.audio

The website for **Bloom**, a DAW by Bitdepth Audio: Mac first, with Windows and Linux coming. Live at **[bitdepth.audio](https://bitdepth.audio)**.

Bloom hosts VST3 and CLAP plugins, plays Neural Amp Modeler (`.nam`) files, captures your own amp or pedal as a model, includes the Bitdepth plugins, and ships an MCP server so Claude or any MCP client can build, arrange, mix and render tracks headless. It's in early access.

- **Try it:** [early access on Gumroad](https://ryanbahan.gumroad.com/l/bloom)
- **Community:** [Discord](https://discord.com/invite/Pzs5bxfKk) · [r/bitdepth_audio](https://www.reddit.com/r/bitdepth_audio/) · [YouTube](https://www.youtube.com/@bitdepth_audio)
- **The plugins:** [bitdepth-audio/stave-plugins](https://github.com/bitdepth-audio/stave-plugins)

## What's in this repo

An [Astro](https://astro.build) site, built by GitHub Actions and deployed to GitHub Pages (custom domain in `public/CNAME`).

The home page is built from Astro components. Every other page is still the static HTML the Python generator writes; it lives in `public/` and Astro copies it into the build unchanged, so all existing URLs keep working while pages move to Astro one at a time.

| Path | What it is |
|---|---|
| `src/pages/index.astro` | The home page |
| `src/components/` | Home page sections (hero, pricing, plugins, MCP, header, footer) |
| `src/layouts/Base.astro` | Shared `<head>`: meta tags, Open Graph, fonts, analytics |
| `src/styles/global.css` | Brand tokens (colors, fonts) and shared button styles |
| `src/data/` | Links, plugin list and categories, structured data |
| `public/features/`, `nam/`, `capture/`, `mcp/`, `faq/` | Product pages (generated) |
| `public/plugins/` | One page per Bitdepth plugin (generated) |
| `public/learn/` | Step-by-step tutorials (generated) |
| `public/bloom/try/`, `public/wasm/` | Bloom running in the browser |
| `public/llms.txt`, `llms-full.txt` | Product facts for AI assistants and search ([llmstxt.org](https://llmstxt.org)) |
| `public/sitemap.xml`, `robots.txt` | For search engines |
| `public/img/`, `public/audio/` | Images and audio demos |
| `_build/` | The page generator for the reading pages |
| `.github/workflows/` | Build check on pull requests, deploy to Pages on `main` |

## Working on it

Needs Node 22.23.4 or later.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/
```

Most reading pages are generated into `public/`:

```sh
npm run pages     # runs python3 _build/build_pages.py public pages, then 404
```

Pushing to `main` builds and publishes through the "Deploy site to GitHub Pages" workflow. In the repository's Settings → Pages, the source must be set to **GitHub Actions**.

Found something wrong on the site? [Open an issue](https://github.com/bitdepth-audio/bitdepth.audio/issues).
