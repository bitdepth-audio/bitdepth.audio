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

An [Astro](https://astro.build) site, built by GitHub Actions and deployed to GitHub Pages (custom domain in `public/CNAME`). Every page is built from `src/`; `public/` holds only static files (images, audio, the WebAssembly builds, `llms.txt`, the sitemap).

| Path | What it is |
|---|---|
| `src/pages/index.astro` | The home page, built from `src/components/` |
| `src/pages/plugins/` | The plugins index and one page per plugin, all from `src/data/plugins.json` |
| `src/pages/learn/` | The Learn hub and one page per lesson, from `src/data/learn.json` |
| `src/pages/*.astro` | Product and legal pages: Bloom, Features, How it works, NAM, Capture, MCP, FAQ, Halflife, Samples, Support, Privacy, Terms, 404 |
| `src/pages/bloom/try.astro` | Bloom running in the browser (WebAssembly, full window) |
| `src/layouts/` | `Base.astro` (the `<head>`) and `Page.astro` (header, breadcrumb, H1, "Get Bloom" box, footer for reading pages) |
| `src/components/` | Home page sections, header, footer, plugin card, live plugin, audio preview player, Q&A list |
| `src/styles/` | `global.css` (brand tokens), `content.css` (reading pages), `learn.css` |
| `src/lib/` | Typed access to the data, and structured-data (JSON-LD) helpers |
| `public/` | Images, audio, `wasm/` and `bloom-wasm/`, `llms.txt`, `sitemap.xml`, `robots.txt`, `CNAME` |
| `_build/prep_media.py` | Prepares plugin images and audio demos from stave-plugins and updates `plugins.json` |
| `.github/workflows/` | Build check on pull requests, deploy to Pages on `main` |

## Working on it

Needs Node 22.23.4 or later.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/
```

- **Add or edit a plugin:** edit its entry in `src/data/plugins.json`. Its page, card, the plugins index and the home page counts update from there.
- **Publish a lesson video:** in `src/data/learn.json`, set the lesson's `video` to `"yt:<id>"` (or an mp4 URL) and `duration` to e.g. `"PT3M"`.
- **Edit a product page:** edit `src/pages/<page>.astro`. Pages with a FAQ keep their questions in a `qas` list at the top, which feeds both the page and its structured data.

## Deploying to GitHub Pages

The site is static, so GitHub Pages hosts it as before. The difference is that Pages now publishes the Astro build (`dist/`) from a GitHub Actions workflow, instead of serving files straight from `main`.

**One-time setup, before the first Astro merge to `main`:**

1. In the repository that serves bitdepth.audio, open **Settings → Pages** and set **Source** to **GitHub Actions**. If it stays on "Deploy from a branch", Pages serves the raw Astro source and the site breaks.
2. Keep the custom domain on that repository only. `public/CNAME` (bitdepth.audio) ships in every build, and GitHub lets only one repository claim a domain, so don't turn on Pages for a fork with this CNAME.
3. Leave **Enforce HTTPS** on, as it is today.

**After that:**

- Every push to `main` runs "Deploy site to GitHub Pages" (`.github/workflows/deploy.yml`), which builds and publishes in about a minute. Watch it under the Actions tab.
- Pull requests only run "Build check" (`.github/workflows/build.yml`). Nothing is published until a merge to `main`.
- Changes from a fork reach the live site through a PR into `bitdepth-audio/bitdepth.audio:main`.
- No server headers are needed. The WebAssembly demos (`/bloom/try/` and the live plugins) run on plain Pages hosting, and `404.html` is served for unknown URLs.
- Limits: the build is about 120 MB, well under Pages' 1 GB site limit. Keep single files under 100 MB, or put them in a GitHub release the way the Halflife and sample downloads are.

Found something wrong on the site? [Open an issue](https://github.com/bitdepth-audio/bitdepth.audio/issues).
