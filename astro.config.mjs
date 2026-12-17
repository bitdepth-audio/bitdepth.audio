// @ts-check
import { defineConfig } from 'astro/config';

// The new home page is built by Astro. Every other page still lives in
// public/ as the static HTML the Python generator in _build/ writes, and is
// copied into dist/ unchanged, so existing URLs keep working.
export default defineConfig({
  site: 'https://bitdepth.audio',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
});
