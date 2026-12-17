# Media prep

The pages are built by Astro from `src/`. This folder only holds the script that
prepares plugin visuals and audio demos from stave-plugins:

    python3 _build/prep_media.py FACES_DIR LISTEN_DIR

It writes `public/img/plugins/<slug>.webp` (and `-card.webp`), `public/audio/plugins/<slug>-<preset>.m4a`,
and updates each plugin's `media` and `hear` entries in `src/data/plugins.json`.
