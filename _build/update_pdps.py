#!/usr/bin/env python3
"""Update all 31 plugin PDPs (/plugins/<slug>/index.html) and _build/plugin_media.json:
- Syncs plugin_media.json with all 31 plugins (including alnico, fracture, splinter, strata, streak).
- Wires standalone plugin pricing ($14.99/$19.99), curated $29 studio racks, Bloom + 31 Plugins ($19),
  and Bitdepth Complete Studio ($39) with 1-click Shop Pay permalinks from _build/shopify_catalog.json.
- Preserves live-plug WASM canvases and passes data-name/data-price/data-variant for live unlock bars.
- Replaces/injects loudness-matched Hear it demos + live visual Dry/Wet waveform bars.
- Tightens cross-platform SEO titles, meta descriptions (<= 165 chars), og:image, and JSON-LD offers.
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
SHOPIFY_CATALOG = REPO / "_build" / "shopify_catalog.json"
MASTER_CATALOG = REPO / "_build" / "catalog_master.json"
SITE = "https://bitdepth.audio"
SHOP = "https://shop.bitdepth.audio"
BUY_BLOOM = f"{SHOP}/products/bloom"
BUY_COMPLETE = f"{SHOP}/products/complete-studio"
BUY_HALFLIFE = f"{SHOP}/products/halflife"
LOGO = '<svg viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="6" fill="#0e1320" stroke="#222b3e"/><path d="M4 13h2v-4h2v-3h2v-1h2v1h2v3h2v4h2v4h2v3h2" fill="none" stroke="#37e3cf" stroke-width="1.8"/></svg>'
E = html.escape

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

PDP_HEADER = f"""<a class="skip-link" href="#main-content">Skip to main content</a>
<header class="top">
  <a class="brand" href="../../">{LOGO} BITDEPTH AUDIO</a>
  <nav class="cta" aria-label="Primary">
    <a class="btn" href="{BUY_BLOOM}">Bloom + 31 Plugins · $19</a> <a class="ghost" href="{BUY_COMPLETE}">Complete Studio · $39</a> <a class="ghost" href="{SHOP}/">Shop</a> <a class="ghost" href="../../blog/">Blog</a> <a class="ghost" href="../../dashboard/">Downloads</a>
  </nav>
</header>"""

PDP_FOOTER = f"""<footer class="sitefoot">
  <div class="foot-inner">
    <div class="foot-brand">
      <a class="brand" href="../../">{LOGO} BITDEPTH AUDIO</a>
      <p>Independent audio software. Bloom DAW, Halflife, and 31 studio plugins — built for modern hardware with no subscriptions and no iLok.</p>
    </div>
    <div class="foot-col">
      <h3>Products &amp; Pricing</h3>
      <ul>
        <li><a href="{BUY_COMPLETE}">Complete Studio ($39)</a></li>
        <li><a href="{BUY_BLOOM}">Bloom + 31 Plugins ($19)</a></li>
        <li><a href="{SHOP}/collections/bundles">Studio Bundles ($29)</a></li>
        <li><a href="{SHOP}/collections/plugins">Standalone Plugins ($14.99+)</a></li>
        <li><a href="../../halflife/">Halflife ($9.99)</a></li>
        <li><a href="../../bloom/">Bloom DAW</a></li>
        <li><a href="../../bloom/try/">Try Bloom Live ($0)</a></li>
        <li><a href="../../plugins/">All 31 Plugins</a></li>
        <li><a href="../../samples/">Free 24-bit WAVs</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Learn &amp; DSP</h3>
      <ul>
        <li><a href="../../blog/">DSP &amp; Producer Blog</a></li>
        <li><a href="../../learn/">Learn Bloom</a></li>
        <li><a href="../../features/">Features</a></li>
        <li><a href="../../nam/">Neural Amp Modeler</a></li>
        <li><a href="../../capture/">Hardware Capture</a></li>
        <li><a href="../../how-it-works/">How It Works</a></li>
        <li><a href="../../mcp/">Claude &amp; MCP</a></li>
        <li><a href="../../faq/">FAQ</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Company</h3>
      <ul>
        <li><a href="{SHOP}/">Bitdepth Storefront</a></li>
        <li><a href="../../dashboard/">Downloads &amp; Account</a></li>
        <li><a href="../../support/">Support &amp; Specs</a></li>
        <li><a href="../../privacy/">Privacy Policy</a></li>
        <li><a href="../../terms/">Terms &amp; License</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Community</h3>
      <ul>
        <li><a href="https://www.youtube.com/@bitdepth_audio?sub_confirmation=1">YouTube</a></li>
        <li><a href="https://www.tiktok.com/@bitdepth.audio">TikTok</a></li>
        <li><a href="https://www.instagram.com/bitdepthaudio/">Instagram</a></li>
        <li><a href="https://discord.com/invite/Pzs5bxfKk">Discord</a></li>
        <li><a href="https://www.reddit.com/r/bitdepth_audio/">Reddit</a></li>
        <li><a href="https://github.com/bitdepth-audio/stave-plugins">GitHub</a></li>
      </ul>
    </div>
  </div>
  <div class="foot-base">
    <span>© 2026 Bitdepth Audio. All rights reserved.</span>
    <span>macOS 11+ (Apple Silicon) · Windows · Linux · VST3 · CLAP · NAM</span>
  </div>
</footer>"""


def build_pdp_buy(slug: str, name: str, sp: dict, bundle: dict, sb: dict, bloom_vid: str, comp_vid: str) -> str:
    price = sp["price"]
    cmp_p = sp["compare_at"].replace(".00", "")
    p_vid = sp["variant_id"]
    b_name = bundle["short_name"]
    b_handle = bundle["handle"]
    b_cmp = f'{float(bundle["compare_at"]):.0f}'
    b_vid = sb["variant_id"]
    return f"""  <section class="pdp-buy" aria-label="Product details and purchase">
    <div class="pdp-buy-info">
      <span class="pdp-badge">VST3 · CLAP · macOS (Notarized) · Windows · Linux · Zero DRM</span>
      <h2 class="pdp-title">Get {E(name)} — Standalone, Rack, or Full Studio</h2>
      <p class="pdp-sub">Run {E(name)} in Ableton Live, Reaper, Bitwig, Studio One, FL Studio, or Bloom DAW. One-time license, instant download, no iLok.</p>
    </div>
    <div class="pdp-tiers">
      <div class="pdp-tier best">
        <span class="pdp-tier-kicker">Best Value · Founder Tier</span>
        <div class="pdp-tier-head"><b>Bloom + All 31 Plugins</b><span class="pdp-tier-price">$19<s>$79</s></span></div>
        <small>Includes {E(name)}, all 31 VST3/CLAP plugins, Bloom DAW, NAM &amp; capture + v1 updates.</small>
        <div class="pdp-tier-links">
          <a class="mini-btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">1-Click Shop Pay · $19</a>
          <a class="mini-ghost" href="{BUY_BLOOM}">Details</a>
        </div>
      </div>
      <div class="pdp-tier">
        <span class="pdp-tier-kicker">Standalone VST3 / CLAP</span>
        <div class="pdp-tier-head"><b>{E(name)} Only</b><span class="pdp-tier-price">${price}<s>${cmp_p}</s></span></div>
        <small>Perpetual cross-platform VST3 &amp; CLAP installer for macOS, Windows &amp; Linux.</small>
        <div class="pdp-tier-links">
          <a class="mini-ghost" href="{SHOP}/cart/{p_vid}:1?payment=shop_pay">1-Click · ${price}</a>
          <a class="mini-ghost" href="{SHOP}/products/{slug}">Store Page</a>
        </div>
      </div>
      <div class="pdp-tier">
        <span class="pdp-tier-kicker">Curated Rack or All-Access</span>
        <div class="pdp-tier-head"><b>{E(b_name)}</b><span class="pdp-tier-price">$29<s>${b_cmp}</s></span></div>
        <small>Or get <b>Complete Studio</b> (Bloom + Halflife + All 31 Plugins) for <b>$39</b> <s>$149</s>.</small>
        <div class="pdp-tier-links">
          <a class="mini-ghost" href="{SHOP}/cart/{b_vid}:1?payment=shop_pay">Rack · $29</a>
          <a class="mini-ghost" href="{SHOP}/cart/{comp_vid}:1?payment=shop_pay">Complete · $39</a>
        </div>
      </div>
    </div>
    <div class="trust-strip" style="width:100%"><span>Apple-Notarized DMG + Win &amp; Linux</span><span>VST3 &amp; CLAP</span><span>No iLok / No Subscription</span><span>Shop Pay · Apple Pay · Card</span></div>
  </section>"""


def build_bottom_offers(slug: str, name: str, sp: dict, bundle: dict, bloom_vid: str, comp_vid: str) -> str:
    price = sp["price"]
    cmp_p = sp["compare_at"].replace(".00", "")
    p_vid = sp["variant_id"]
    b_name = bundle["short_name"]
    b_handle = bundle["handle"]
    return f"""  <section class="buy" aria-label="Get Bitdepth plugins">
    <div class="offers-grid" style="margin:0">
      <article class="offer-card primary">
        <span class="offer-tag">Best Value · Founder Tier</span>
        <h3>Bloom DAW + All 31 Plugins</h3>
        <div class="offer-price">$19 <s>$79</s></div>
        <p>Includes {E(name)}, all 31 VST3/CLAP plugins, Bloom DAW (macOS, Win &amp; Linux), NAM &amp; capture through v1.</p>
        <div class="offer-cta"><a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">1-Click Shop Pay · $19</a><a class="ghost" href="{BUY_BLOOM}">Details</a></div>
      </article>
      <article class="offer-card studio">
        <span class="offer-tag">All-Access v1 Suite</span>
        <h3>Bitdepth Complete Studio</h3>
        <div class="offer-price">$39 <s>$149</s></div>
        <p>Everything we make: Bloom DAW + Halflife (100× tape decay Mac app) + all 31 plugins + 4 upcoming v1 plugins.</p>
        <div class="offer-cta"><a class="btn" href="{SHOP}/cart/{comp_vid}:1?payment=shop_pay">Complete Studio · $39</a></div>
      </article>
      <article class="offer-card">
        <span class="offer-tag">Standalone or Rack</span>
        <h3>{E(name)} VST3/CLAP</h3>
        <div class="offer-price">${price} <s>${cmp_p}</s></div>
        <p>Buy {E(name)} standalone, or grab the <a href="{SHOP}/products/{b_handle}">{E(b_name)}</a> rack for $29.</p>
        <div class="offer-cta"><a class="ghost" href="{SHOP}/cart/{p_vid}:1?payment=shop_pay">Buy {E(name)} · ${price}</a><a class="ghost" href="../../bloom/try/">Try DAW ($0)</a></div>
      </article>
    </div>
    <div class="trust-strip"><span>Apple-Notarized macOS + Win &amp; Linux</span><span>VST3 &amp; CLAP</span><span>Zero DRM / No iLok</span><span>Instant Digital Delivery</span></div>
  </section>"""


def build_hear_block(slug: str, name: str, accent: str, pdata: dict) -> str:
    demos = pdata["demos"]
    is_fx = pdata["kind"] == "fx"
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
    shopify = json.loads(SHOPIFY_CATALOG.read_text())
    master = json.loads(MASTER_CATALOG.read_text())
    master_plugs = {p["slug"]: p for p in master["plugins"]}
    master_bundles = {b["handle"]: b for b in master["bundles"]}
    bloom_vid = shopify["core"]["bloom"]["variant_id"]
    comp_vid = shopify["core"]["complete-studio"]["variant_id"]

    demos_by_slug = manifest["plugins"]
    media = sync_plugin_media(demos_by_slug)

    updated = 0
    for slug in sorted(KIND_MAP):
        pdp = REPO / "plugins" / slug / "index.html"
        if not pdp.exists():
            raise FileNotFoundError(pdp)
        txt = pdp.read_text()

        sp = shopify["plugins"][slug]
        mp = master_plugs[slug]
        b_handle = mp["primary_bundle"]
        bundle = master_bundles[b_handle]
        sb = shopify["bundles"][b_handle]
        price = sp["price"]

        # 1. CSS cache-bust
        txt = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=5", txt)

        # 2. Extract plugin display name from <h1>Name <em>...</em></h1>
        m_h1 = re.search(r"<h1>\s*([^<\n]+?)\s*<em>(.*?)</em>\s*</h1>", txt, re.S)
        name = m_h1.group(1).strip() if m_h1 else slug.capitalize()
        kind_short = KIND_MAP[slug]
        new_title = f"{name} — {kind_short} Plugin (VST3/CLAP) | Bitdepth Audio"

        # Build concise <= 158-char SEO description
        m_ans = re.search(r'<p class="answer">(.*?)</p>', txt, re.S)
        ans_plain = re.sub(r"<[^>]+>", "", m_ans.group(1)).strip() if m_ans else ""
        first_sent = ans_plain.split(".")[0].strip()
        suffix = f" VST3 & CLAP (macOS, Win, Linux) — ${price} standalone or $19 w/ Bloom + 31 plugins."
        max_lead = max(40, 158 - len(suffix))
        if len(first_sent) > max_lead:
            first_sent = first_sent[: max_lead - 1].rsplit(" ", 1)[0].rstrip(",;:")
        new_desc = f"{first_sent}.{suffix}"

        txt = re.sub(r"<title>.*?</title>", f"<title>{E(new_title)}</title>", txt, count=1, flags=re.S)
        txt = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(new_desc)}">', txt, count=1)
        txt = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(new_desc)}">', txt, count=1)
        txt = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{E(new_desc)}">', txt, count=1)

        img_url = f"{SITE}/img/plugins/{slug}.webp"
        im = Image.open(IMG_DIR / f"{slug}.webp")
        txt = re.sub(r'<meta property="og:image" content="[^"]*">', f'<meta property="og:image" content="{img_url}">', txt, count=1)
        txt = re.sub(r'<meta property="og:image:width" content="[^"]*">', f'<meta property="og:image:width" content="{im.width}">', txt, count=1)
        txt = re.sub(r'<meta property="og:image:height" content="[^"]*">', f'<meta property="og:image:height" content="{im.height}">', txt, count=1)
        txt = re.sub(r'<meta name="twitter:image" content="[^"]*">', f'<meta name="twitter:image" content="{img_url}">', txt, count=1)

        how_to_get_plain = (
            f"Buy {name} standalone as a VST3 & CLAP plugin for ${price} at shop.bitdepth.audio/products/{slug}, "
            f"get it inside the {bundle['short_name']} bundle ($29), or unlock all 31 Bitdepth plugins + Bloom DAW "
            f"for $19 Early Access ($39 Complete Studio with Halflife). One-time license, no subscription, no iLok."
        )

        # Update JSON-LD name, description, operatingSystem, image, AggregateOffer, FAQPage
        def patch_ld(m):
            obj = json.loads(m.group(1))
            low_p = f"{min(float(price), 19.00):.2f}"
            for node in obj.get("@graph", []):
                if node.get("@type") == "WebPage":
                    node["name"] = new_title
                    node["description"] = new_desc
                elif node.get("@type") == "SoftwareApplication":
                    node["operatingSystem"] = "macOS 11+ (Apple Silicon), Windows, Linux"
                    node["image"] = img_url
                    node["screenshot"] = img_url
                    node["offers"] = {
                        "@type": "AggregateOffer",
                        "priceCurrency": "USD",
                        "lowPrice": low_p,
                        "highPrice": "39.00",
                        "offerCount": 4,
                        "offers": [
                            {
                                "@type": "Offer",
                                "name": f"{name} Standalone VST3/CLAP License",
                                "url": f"{SHOP}/products/{slug}",
                                "price": price,
                                "priceCurrency": "USD",
                                "availability": "https://schema.org/InStock",
                            },
                            {
                                "@type": "Offer",
                                "name": "Bloom DAW + All 31 Plugins (Early Access Founder Tier)",
                                "url": BUY_BLOOM,
                                "price": "19.00",
                                "priceCurrency": "USD",
                                "availability": "https://schema.org/InStock",
                            },
                            {
                                "@type": "Offer",
                                "name": f"{bundle['short_name']} Bundle",
                                "url": f"{SHOP}/products/{b_handle}",
                                "price": "29.00",
                                "priceCurrency": "USD",
                                "availability": "https://schema.org/InStock",
                            },
                            {
                                "@type": "Offer",
                                "name": "Bitdepth Complete Studio (Bloom + Halflife + All 31 Plugins)",
                                "url": BUY_COMPLETE,
                                "price": "39.00",
                                "priceCurrency": "USD",
                                "availability": "https://schema.org/InStock",
                            },
                        ],
                    }
                elif node.get("@type") == "FAQPage":
                    for qnode in node.get("mainEntity", []):
                        if "How do I get" in qnode.get("name", ""):
                            qnode["acceptedAnswer"]["text"] = how_to_get_plain
            return '<script type="application/ld+json">\n' + json.dumps(obj, indent=1, ensure_ascii=False) + "\n</script>"

        txt = re.sub(r'<script type="application/ld\+json">\s*(\{.*?\})\s*</script>', patch_ld, txt, count=1, flags=re.S)

        # 3. Update Header, PDP-Buy, Specs, How-do-I-get paragraph, Bottom Buy, and Footer
        txt = re.sub(r'(?:<a class="skip-link"[^>]*>.*?</a>\s*)?<header class="top">.*?</header>', PDP_HEADER, txt, count=1, flags=re.S)
        txt = re.sub(r'<main class="wrap"(?:\s+id="main-content"\s+tabindex="-1")?>', '<main class="wrap" id="main-content" tabindex="-1">', txt, count=1)
        pdp_buy_html = build_pdp_buy(slug, name, sp, bundle, sb, bloom_vid, comp_vid)
        txt = re.sub(r'  <section class="pdp-buy"[^>]*>.*?</section>', pdp_buy_html, txt, count=1, flags=re.S)

        txt = re.sub(
            r'<li>Included with Bloom[^<]*</li>',
            f'<li>${price} Standalone · $19 w/ Bloom + 31 Plugins</li>',
            txt,
            count=1,
        )
        txt = re.sub(
            r'<li>\$[0-9.]+ Standalone[^<]*</li>',
            f'<li>${price} Standalone · $19 w/ Bloom + 31 Plugins</li>',
            txt,
            count=1,
        )

        how_to_get_html = (
            f'  <h2>How do I get {E(name)}?</h2>\n'
            f'  <p>Buy <strong>{E(name)}</strong> standalone as a VST3 &amp; CLAP plugin for '
            f'<a href="{SHOP}/products/{slug}">${price}</a>, grab it in the '
            f'<a href="{SHOP}/products/{b_handle}">{E(bundle["short_name"])}</a> bundle ($29), '
            f'or get <a href="{BUY_BLOOM}">Bloom DAW + All 31 Plugins</a> for <strong>$19</strong> '
            f'(<a href="{BUY_COMPLETE}">Complete Studio with Halflife · $39</a>). '
            f'Every license is one-time with zero DRM, no iLok, and free updates through v1.</p>'
        )
        txt = re.sub(
            rf'  <h2>How do I get {re.escape(E(name))}\?</h2>\s*<p>.*?</p>',
            how_to_get_html,
            txt,
            count=1,
            flags=re.S,
        )
        # Fallback if unescaped name in h2
        txt = re.sub(
            rf'  <h2>How do I get {re.escape(name)}\?</h2>\s*<p>.*?</p>',
            how_to_get_html,
            txt,
            count=1,
            flags=re.S,
        )

        # 4. Replace or inject Hear it block
        accent = media[slug]["accent"]
        hear_html = build_hear_block(slug, name, accent, demos_by_slug[slug])

        if "<h2>Hear it</h2>" in txt:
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

        # 5. Replace old .hear <script> or inject before <section class="buy"
        old_hear_js = re.compile(r"<script>\s*document\.querySelectorAll\(['\"]\.hear['\"]\).*?</script>", re.S)
        if old_hear_js.search(txt):
            txt = old_hear_js.sub(HEAR_JS, txt, count=1)
        else:
            txt = txt.replace('  <section class="buy"', HEAR_JS + '\n  <section class="buy"', 1)

        # 6. Normalize #live-plug config attrs & point module script to shared live-plug.js?v=004
        def patch_live_plug_tag(m):
            tag = m.group(0)
            for attr in ("data-wasm", "data-worklet", "data-proc", "data-arp", "data-vel", "data-name", "data-price", "data-handle", "data-variant"):
                tag = re.sub(rf'\s+{attr}="[^"]*"', "", tag)
            extra = [
                f'data-name="{E(name)}"',
                f'data-price="{price}"',
                f'data-handle="{slug}"',
                f'data-variant="{sp["variant_id"]}"',
            ]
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
            tag = tag[:-1] + " " + " ".join(extra) + ">"
            return tag

        txt = re.sub(r'<div class="live-plug" id="live-plug"[^>]*>', patch_live_plug_tag, txt, count=1)
        txt = re.sub(
            r'(</style>\s*)(?:<script type="module"(?:\s+src="[^"]*")?>.*?</script>)',
            r'\1<script type="module" src="../../live-plug.js?v=004"></script>',
            txt,
            count=1,
            flags=re.S,
        )

        # 7. Upgrade bottom .buy section & footer
        offers_html = build_bottom_offers(slug, name, sp, bundle, bloom_vid, comp_vid)
        txt = re.sub(r'  <section class="buy"[^>]*>.*?</section>', offers_html, txt, count=1, flags=re.S)
        txt = re.sub(r'<footer class="sitefoot">.*?</footer>', PDP_FOOTER, txt, count=1, flags=re.S)

        pdp.write_text(txt)
        updated += 1

    print(f"Updated {updated} plugin PDPs cleanly")


if __name__ == "__main__":
    main()
