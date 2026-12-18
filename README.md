<p align="center">
  <a href="https://bitdepth.audio"><img src="img/og.png" alt="Bloom, the future of the DAW. A DAW by Bitdepth Audio." width="760"></a>
</p>

# bitdepth.audio

The website for **Bloom**, a DAW by Bitdepth Audio: Apple Silicon macOS (notarized) with early Windows and Linux builds included. Live at **[bitdepth.audio](https://bitdepth.audio)**.

Bloom hosts VST3 and CLAP plugins, plays Neural Amp Modeler (`.nam`) files, captures your own amp or pedal as a model, includes 31 Bitdepth plugins (26 on Windows &amp; Linux), and ships an MCP server so Claude or any MCP client can build, arrange, mix and render tracks headless. It's in early access.

- **Try it:** [early access on the Bitdepth shop](https://shop.bitdepth.audio/products/bloom)
- **Community:** [Discord](https://discord.com/invite/Pzs5bxfKk) · [r/bitdepth_audio](https://www.reddit.com/r/bitdepth_audio/) · [YouTube](https://www.youtube.com/@bitdepth_audio)
- **The plugins:** [bitdepth-audio/stave-plugins](https://github.com/bitdepth-audio/stave-plugins)

## What's in this repo

A static site served by GitHub Pages from `main` (custom domain in `CNAME`; `.nojekyll`, so files are served as they are).

| Path | What it is |
|---|---|
| `index.html`, `site.css` | The home page, with a playable demo session rendered by the real plugins |
| `features/`, `nam/`, `capture/`, `mcp/`, `faq/` | Product pages |
| `plugins/` | One page per Bitdepth plugin, listing what it does and every control |
| `learn/` | Step-by-step tutorials |
| `llms.txt`, `llms-full.txt` | Product facts for AI assistants and search ([llmstxt.org](https://llmstxt.org)) |
| `sitemap.xml`, `robots.txt` | For search engines |
| `img/`, `audio/` | Images and audio demos |
| `_build/` | The page generator (not published: Pages skips folders starting with `_`) |

## Working on it

Most reading pages are generated:

```sh
python3 _build/build_pages.py . pages   # features, nam, capture, plugins, learn, mcp, faq
python3 _build/build_pages.py . 404
```

Preview locally with any static server, for example `python3 -m http.server`, then open http://localhost:8000. Pushing to `main` publishes.

Found something wrong on the site? [Open an issue](https://github.com/bitdepth-audio/bitdepth.audio/issues).
