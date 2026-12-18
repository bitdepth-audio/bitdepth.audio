#!/usr/bin/env python3
"""Update all 31 plugin PDPs (/plugins/<slug>/index.html) and _build/plugin_media.json:
- Syncs plugin_media.json with all 31 plugins (including alnico, fracture, splinter, strata, streak).
- Preserves live-plug WASM canvases and pdp-buy blocks on every page.
- Replaces/injects loudness-matched Hear it demos + live visual Dry/Wet waveform bars.
- Tightens cross-platform SEO titles, meta descriptions, og:image, and JSON-LD.
- Upgrades bottom CTA to multi-offer Shopify grid (Bloom $0.99, Halflife $9.99, Free Samples).
"""
import colorsys
import html
import json
import pathlib
import re
from PIL import Image

REPO = pathlib.Path(__file__).resolve().parent.parent
IMG_DIR = REPO / "img" / "plugins"
MEDIA_PATH = REPO / "_build" / "plugin_media.json"
DEMO_MANIFEST = REPO / "_build" / "demo_manifest.json"
SITE = "https://bitdepth.audio"
BUY_BLOOM = "https://shop.bitdepth.audio/products/bloom"
BUY_HALFLIFE = "https://shop.bitdepth.audio/products/halflife"
E = html.escape

# Concise plugin kind labels for SEO <title>
KIND_MAP = {
    "aeolian": "Sympathetic String Reverb",
    "alnico": "Guitar & Bass DI",
    "anvil": "High-Gain Amp Head",
    "ballast": "Psychoacoustic Bass Enhancer",
    "chime": "Polyphonic Synth",
    "contour": "Dynamic Resonance EQ",
    "dynamo": "Physical Modeling Synth",
    "eddy": "Delay & Chorus",
    "engram": "Associative Reverb",
    "forge": "Amp Saturator",
    "fracture": "Formant & Glitch Synth",
    "halo": "Clean Amp Head",
    "heirloom": "Lo-Fi Tape & Vinyl",
    "lodestone": "Magnetic Distortion",
    "lucid": "Automatic Mastering EQ",
    "meridian": "Stereo Image & Pan",
    "multiband-comp": "Multiband Compressor",
    "opal": "4-Op FM Synth",
    "replica": "NAM & IR Loader",
    "revenant": "Neural Learning FX",
    "ribbon": "Tape Echo",
    "saga": "Reverse Delay & Reverb",
    "shiver": "Tube & Harmonic Tremolo",
    "smear": "Resonator Soundscape",
    "splinter": "Acoustic Percussion",
    "strata": "Circuit-Modeled Fuzz",
    "streak": "Spectral Grain Shifter",
    "tolex": "Physical Guitar Cabinet",
    "undertow": "Pitch-Tracking Sub",
    "vault": "Physical Space Reverb",
    "worldline": "Temporal Time Warp",
}


def extract_accent(im: Image.Image) -> str:
    small = im.convert("RGB").resize((96, 96))
    counts = {}
    pxs = small.get_flattened_data() if hasattr(small, "get_flattened_data") else small.getdata()
    for c in pxs:
        q = tuple(v // 16 * 16 + 8 for v in c)
        _, l, s_ = colorsys.rgb_to_hls(*(v / 255 for v in q))
        if 0.12 < l < 0.92:
            counts[q] = counts.get(q, 0) + 1
    if not counts:
        return "#37e3cf"
    c = max(counts, key=counts.get)
    h, l, s_ = colorsys.rgb_to_hls(*(v / 255 for v in c))
    if s_ < 0.2:
        return "#37e3cf"
    r, g, b = colorsys.hls_to_rgb(h, min(max(l, 0.55), 0.68), min(max(s_, 0.5), 0.85))
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))


def sync_plugin_media(demos_by_slug: dict) -> dict:
    media = json.loads(MEDIA_PATH.read_text()) if MEDIA_PATH.exists() else {}
    for slug in sorted(KIND_MAP):
        full = IMG_DIR / f"{slug}.webp"
        card = IMG_DIR / f"{slug}-card.webp"
        im = Image.open(full)
        cim = Image.open(card)
        prev = media.get(slug, {})
        accent = prev.get("accent") or extract_accent(im)
        entry = {
            "w": im.width // 2 if im.width > 1200 else im.width,
            "h": im.height // 2 if im.width > 1200 else im.height,
            "cw": cim.width // 2 if cim.width > 360 else cim.width,
            "ch": cim.height // 2 if cim.width > 360 else cim.height,
            "accent": accent,
        }
        # Preserve exact CSS sizes if already known
        if slug in media:
            for k in ("w", "h", "cw", "ch"):
                if k in media[slug]:
                    entry[k] = media[slug][k]
        if slug in demos_by_slug:
            entry["demos"] = [
                {"file": d["file"], "label": d["label"]}
                for d in demos_by_slug[slug]["demos"]
            ]
        media[slug] = entry
    MEDIA_PATH.write_text(json.dumps(media, indent=1))
    return media


HEAR_JS = """<script>
document.querySelectorAll('.hear').forEach(function (box) {
  var audio = box.querySelector('audio');
  var buttons = box.querySelectorAll('button');
  var wf = box.querySelector('.hear-wf');
  var bars = wf ? wf.querySelectorAll('i') : [];
  var pill = box.querySelector('[data-hear-pill]');
  var hasDry = !!box.querySelector('.hear-dry');
  function setBars(wfStr, isDry) {
    if (!wf || !wfStr) return;
    wf.classList.toggle('is-dry', !!isDry);
    var vals = wfStr.split(',');
    bars.forEach(function (el, idx) {
      el.style.setProperty('--h', (vals[idx] || 18) + '%');
    });
  }
  function resetPill() {
    if (!pill) return;
    pill.classList.remove('dry');
    pill.classList.add('wet');
    pill.textContent = hasDry ? 'DRY ↔ FULL WET' : 'VST3 RENDER';
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var same = audio.dataset.src === b.dataset.src;
      var wasPlaying = !audio.paused && !!audio.dataset.src;
      var keepTime = wasPlaying && b.dataset.sync === '1' && box.dataset.syncGroup === b.dataset.syncGroup;
      buttons.forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      if (same && !audio.paused) {
        audio.pause();
        if (wf) wf.classList.remove('is-active');
        resetPill();
        return;
      }
      var t = same ? audio.currentTime : (keepTime ? audio.currentTime : 0);
      if (!same) {
        audio.src = b.dataset.src;
        audio.dataset.src = b.dataset.src;
      }
      var label = b.textContent.trim();
      var isDry = b.classList.contains('hear-dry') || label.indexOf('DRY') === 0 || label === 'BEFORE';
      setBars(b.dataset.wf, isDry);
      if (pill) {
        pill.classList.toggle('dry', isDry);
        pill.classList.toggle('wet', !isDry);
        pill.textContent = isDry ? ('PLAYING: ' + label) : ('PLAYING FULL WET: ' + label);
      }
      box.dataset.syncGroup = b.dataset.syncGroup || '';
      var applyTime = function () {
        try { if (t > 0 && isFinite(audio.duration)) audio.currentTime = t % audio.duration; } catch (_) {}
      };
      if (audio.readyState >= 1) applyTime();
      else audio.addEventListener('loadedmetadata', applyTime, { once: true });
      audio.play().catch(function () {});
      b.classList.add('on');
      b.setAttribute('aria-pressed', 'true');
      if (wf) wf.classList.add('is-active');
    });
  });
  audio.addEventListener('timeupdate', function () {
    if (!bars.length || !audio.duration) return;
    var activeIdx = Math.min(bars.length - 1, Math.floor((audio.currentTime / audio.duration) * bars.length));
    bars.forEach(function (el, idx) { el.classList.toggle('now', idx === activeIdx); });
  });
  audio.addEventListener('ended', function () {
    buttons.forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
    if (wf) wf.classList.remove('is-active');
    bars.forEach(function (el) { el.classList.remove('now'); });
    resetPill();
  });
});
</script>"""

OFFERS_HTML = f"""  <section class="buy" aria-label="Get Bitdepth plugins">
    <div class="offers-grid" style="margin:0">
      <article class="offer-card primary">
        <span class="offer-tag">Best value · Early access</span>
        <h3>Bloom DAW + All 31 Plugins</h3>
        <div class="offer-price">$0.99</div>
        <p>Full DAW + all 31 VST3/CLAP plugins for macOS, Windows &amp; Linux, with updates through v1.</p>
        <div class="offer-cta"><a class="btn" href="{BUY_BLOOM}">Buy Everything · $0.99</a></div>
      </article>
      <article class="offer-card">
        <span class="offer-tag">Standalone Mac App</span>
        <h3>Halflife</h3>
        <div class="offer-price">$9.99</div>
        <p>Paulstretch up to 100× per pass with seven switchable tape decay effects.</p>
        <div class="offer-cta"><a class="ghost" href="{BUY_HALFLIFE}">Buy Halflife · $9.99</a></div>
      </article>
      <article class="offer-card">
        <span class="offer-tag">Free · No Signup</span>
        <h3>Try Live + Free WAVs</h3>
        <div class="offer-price">$0</div>
        <p>Play Bloom in WebAssembly or download vetted 24-bit plugin stems.</p>
        <div class="offer-cta"><a class="ghost" href="../../bloom/try/">Try DAW</a><a class="ghost" href="../../samples/">Free WAVs</a></div>
      </article>
    </div>
  </section>"""


def build_hear_block(slug: str, name: str, accent: str, pdata: dict) -> str:
    demos = pdata["demos"]
    is_fx = pdata["kind"] == "fx"
    # Default waveform bars shown before clicking (first wet demo if FX, else first preset)
    preview_demo = next((d for d in demos if d["label"] != "DRY"), demos[0])
    bars_html = "".join(f'<i style="--h:{h}%"></i>' for h in preview_demo["waveform"])
    sync_group = slug if is_fx else ""
    btns = []
    for idx, d in enumerate(demos):
        wf_str = ",".join(str(x) for x in d["waveform"])
        is_dry_btn = is_fx and d["label"] == "DRY"
        cls_attr = ' class="hear-dry"' if is_dry_btn else ""
        btns.append(
            f'<button type="button"{cls_attr} data-src="../../audio/demos/{E(d["file"])}" '
            f'data-wf="{wf_str}" data-sync="{"1" if is_fx else "0"}" data-sync-group="{sync_group}" '
            f'aria-pressed="false"><span class="ic" aria-hidden="true"></span>{E(d["label"])}</button>'
        )
        if is_dry_btn and idx == 0 and len(demos) > 1:
            btns.append('<span class="hear-sep" aria-hidden="true">↔</span>')
    intro = (
        f"Loudness-matched VST3 renders. Toggle <b>DRY</b> ↔ <b>FULL WET</b> while playing."
        if is_fx
        else f"Loudness-matched VST3 renders played directly from {E(name)}."
    )
    status_pill = (
        '<div class="hear-status"><span class="mode-pill wet" data-hear-pill>DRY ↔ FULL WET</span>'
        '<span class="mode-hint">Click DRY or any preset while playing</span></div>'
        if is_fx
        else '<div class="hear-status"><span class="mode-pill wet" data-hear-pill>VST3 RENDER</span></div>'
    )
    return (
        f'  <h2>Hear it</h2>\n'
        f'  <p>{intro}</p>\n'
        f'  <div class="hear" style="--accent:{accent}">'
        f'<div class="presets">{"".join(btns)}</div>'
        f'{status_pill}'
        f'<div class="wf-bars hear-wf" aria-hidden="true">{bars_html}</div>'
        f'<audio preload="none" loop></audio></div>'
    )


def main():
    manifest = json.loads(DEMO_MANIFEST.read_text())
    demos_by_slug = manifest["plugins"]
    media = sync_plugin_media(demos_by_slug)

    updated = 0
    for slug in sorted(KIND_MAP):
        pdp = REPO / "plugins" / slug / "index.html"
        if not pdp.exists():
            raise FileNotFoundError(pdp)
        txt = pdp.read_text()

        # 1. CSS cache-bust
        txt = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=4", txt)

        # 2. Extract plugin display name from <h1>Name <em>...</em></h1>
        m_h1 = re.search(r"<h1>\s*([^<\n]+?)\s*<em>(.*?)</em>\s*</h1>", txt, re.S)
        name = m_h1.group(1).strip() if m_h1 else slug.capitalize()
        kind_short = KIND_MAP[slug]
        new_title = f"{name} — {kind_short} Plugin (VST3/CLAP) | Bitdepth Audio"

        # Build concise ~145-char SEO description
        m_ans = re.search(r'<p class="answer">(.*?)</p>', txt, re.S)
        ans_plain = re.sub(r"<[^>]+>", "", m_ans.group(1)).strip() if m_ans else ""
        first_sent = ans_plain.split(".")[0].strip()
        suffix = " VST3 & CLAP for macOS, Windows & Linux — included with Bloom ($0.99)."
        max_lead = max(50, 155 - len(suffix))
        if len(first_sent) > max_lead:
            first_sent = first_sent[: max_lead - 1].rsplit(" ", 1)[0].rstrip(",;:")
        new_desc = f"{first_sent}.{suffix}"

        txt = re.sub(r"<title>.*?</title>", f"<title>{E(new_title)}</title>", txt, count=1, flags=re.S)
        txt = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(new_desc)}">', txt, count=1)
        txt = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(new_desc)}">', txt, count=1)
        txt = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{E(new_desc)}">', txt, count=1)

        # Ensure og:image and twitter:image point to plugin render
        img_url = f"{SITE}/img/plugins/{slug}.webp"
        im = Image.open(IMG_DIR / f"{slug}.webp")
        txt = re.sub(r'<meta property="og:image" content="[^"]*">', f'<meta property="og:image" content="{img_url}">', txt, count=1)
        txt = re.sub(r'<meta property="og:image:width" content="[^"]*">', f'<meta property="og:image:width" content="{im.width}">', txt, count=1)
        txt = re.sub(r'<meta property="og:image:height" content="[^"]*">', f'<meta property="og:image:height" content="{im.height}">', txt, count=1)
        txt = re.sub(r'<meta name="twitter:image" content="[^"]*">', f'<meta name="twitter:image" content="{img_url}">', txt, count=1)

        # Update JSON-LD name, description, operatingSystem, image
        def patch_ld(m):
            obj = json.loads(m.group(1))
            for node in obj.get("@graph", []):
                if node.get("@type") == "WebPage":
                    node["name"] = new_title
                    node["description"] = new_desc
                elif node.get("@type") == "SoftwareApplication":
                    node["operatingSystem"] = "macOS 11+ (Apple Silicon), Windows, Linux"
                    node["image"] = img_url
                    node["screenshot"] = img_url
            return '<script type="application/ld+json">\n' + json.dumps(obj, indent=1, ensure_ascii=False) + "\n</script>"

        txt = re.sub(r'<script type="application/ld\+json">\s*(\{.*?\})\s*</script>', patch_ld, txt, count=1, flags=re.S)

        # 3. Replace or inject Hear it block
        accent = media[slug]["accent"]
        hear_html = build_hear_block(slug, name, accent, demos_by_slug[slug])

        if "<h2>Hear it</h2>" in txt:
            # Replace from <h2>Hear it</h2> up to right before <p><a href="../../samples/ or <h2>How it works</h2> or <h2>What does
            txt = re.sub(
                r'  <h2>Hear it</h2>.*?(?=  (?:<p><a href="../../samples/|<h2>How it works</h2>|<h2>What does ))',
                hear_html + "\n",
                txt,
                count=1,
                flags=re.S,
            )
        else:
            txt = re.sub(
                r'(  <ul class="specs">.*?</ul>\n)',
                r"\1" + hear_html + "\n",
                txt,
                count=1,
                flags=re.S,
            )

        # 4. Replace old .hear <script> or inject before <section class="buy"
        old_hear_js = re.compile(r"<script>\s*document\.querySelectorAll\(['\"]\.hear['\"]\).*?</script>", re.S)
        if old_hear_js.search(txt):
            txt = old_hear_js.sub(HEAR_JS, txt, count=1)
        else:
            txt = txt.replace('  <section class="buy"', HEAR_JS + '\n  <section class="buy"', 1)

        # 5. Normalize #live-plug config attrs & point module script to shared live-plug.js
        def patch_live_plug_tag(m):
            tag = m.group(0)
            for attr in ("data-wasm", "data-worklet", "data-proc", "data-arp", "data-vel"):
                tag = re.sub(rf'\s+{attr}="[^"]*"', "", tag)
            extra = []
            if slug == "splinter":
                extra.extend([
                    'data-wasm="../../wasm-splinter/splinter_web"',
                    'data-worklet="../../wasm-splinter-worklet.js?v=003"',
                    'data-proc="stave-splinter-processor"',
                    'data-arp="low"',
                    'data-vel="68"',
                ])
            elif slug in ("alnico", "opal"):
                extra.extend(['data-arp="low"', 'data-vel="68"'])
            if extra:
                tag = tag[:-1] + " " + " ".join(extra) + ">"
            return tag

        txt = re.sub(r'<div class="live-plug" id="live-plug"[^>]*>', patch_live_plug_tag, txt, count=1)
        txt = re.sub(
            r'(</style>\s*)(?:<script type="module"(?:\s+src="[^"]*")?>.*?</script>)',
            r'\1<script type="module" src="../../live-plug.js?v=003"></script>',
            txt,
            count=1,
            flags=re.S,
        )

        # 6. Upgrade bottom .buy section to multi-offer grid
        txt = re.sub(
            r'  <section class="buy"[^>]*>.*?</section>',
            OFFERS_HTML,
            txt,
            count=1,
            flags=re.S,
        )

        pdp.write_text(txt)
        updated += 1

    print(f"Updated {updated} plugin PDPs cleanly")


if __name__ == "__main__":
    main()
