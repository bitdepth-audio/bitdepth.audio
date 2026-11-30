# Page generator

The reading pages (features, nam, capture, plugins and each plugin's page, learn and each lesson, mcp, faq, 404) are generated:

    python3 _build/build_pages.py . pages
    python3 _build/build_pages.py . 404

- `plugin_pages.py`: one entry per Bitdepth plugin. Controls come from each plugin's `params.rs` in stave-plugins.
- `learn_pages.py`: the lessons. To publish a video, set `video="yt:<id>"` (or an mp4 URL) and `duration="PT3M"` on the lesson and rebuild.

GitHub Pages does not publish folders that start with `_`.
