#!/usr/bin/env python3
"""Update homepage (index.html) and core SEO pages (nam/, how-it-works/, _build/).
Reads _build/demo_manifest.json, _build/plugin_media.json, _build/shopify_catalog.json, and _build/catalog_master.json.
"""
import html
import json
import pathlib
import re

REPO = pathlib.Path(__file__).resolve().parent.parent
E = html.escape
SHOP = "https://shop.bitdepth.audio"
BUY_BLOOM = f"{SHOP}/products/bloom"
BUY_COMPLETE = f"{SHOP}/products/complete-studio"
BUY_HALFLIFE = f"{SHOP}/products/halflife"
LOGO = '<svg viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="6" fill="#0e1320" stroke="#222b3e"/><path d="M4 13h2v-4h2v-3h2v-1h2v1h2v3h2v4h2v4h2v3h2" fill="none" stroke="#37e3cf" stroke-width="1.8"/></svg>'

HOME_CSS_EXTRA = """
/* Dry/Wet waveform cards, Halflife visual, bundles, & multi-offer grid */
.ab-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; margin: 18px 0 12px; }
.ab-card { --accent: var(--teal); background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; transition: border-color .15s; }
.ab-card:hover { border-color: color-mix(in srgb, var(--accent) 55%, var(--line)); }
.ab-card.playing { border-color: var(--accent); box-shadow: 0 0 28px color-mix(in srgb, var(--accent) 18%, transparent); }
.ab-thumb { position: relative; display: grid; place-items: center; aspect-ratio: 16/9; border-radius: 8px; overflow: hidden;
  background: radial-gradient(70% 90% at 50% 45%, color-mix(in srgb, var(--accent) 28%, transparent), transparent 76%), #05070d; }
.ab-thumb img { width: calc(100% - 16px); height: calc(100% - 16px); object-fit: contain; filter: drop-shadow(0 8px 18px rgba(0,0,0,.65)); }
.ab-badge { position: absolute; top: 8px; left: 8px; font: 600 10px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--fg); background: rgba(7,10,18,.84); border: 1px solid var(--line); border-radius: 999px; padding: 4px 8px; }
.ab-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.ab-head b { font: 700 16px/1.2 var(--display); font-stretch: 112%; color: var(--fg); }
.ab-plug { font: 600 11px/1 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--teal); text-decoration: none; border: 1px solid color-mix(in srgb, var(--teal) 35%, var(--line)); padding: 4px 8px; border-radius: 999px; white-space: nowrap; }
.ab-plug:hover { background: color-mix(in srgb, var(--teal) 14%, transparent); }
.ab-desc { font-size: 13px; line-height: 1.45; color: var(--dim); margin: 0; }
.wf-bars { display: flex; align-items: flex-end; gap: 2px; height: 34px; padding: 6px 8px; border-radius: 8px; background: #070a12; border: 1px solid var(--line); overflow: hidden; }
.wf-bars i { flex: 1; display: block; min-width: 2px; height: var(--h, 30%); border-radius: 2px; background: color-mix(in srgb, var(--accent) 75%, #fff); opacity: .78; transition: height .18s ease, background .18s ease, opacity .18s ease; }
.wf-bars.is-dry i { background: var(--amber); opacity: .72; }
.wf-bars.is-active i.now { background: #fff; opacity: 1; }
.ab-mode { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.mode-pill { font: 700 10.5px/1 var(--mono); letter-spacing: .09em; text-transform: uppercase; padding: 5px 9px; border-radius: 999px; display: inline-flex; align-items: center; gap: 6px; }
.mode-pill.wet { background: color-mix(in srgb, var(--accent, var(--teal)) 22%, #070a12); border: 1px solid color-mix(in srgb, var(--accent, var(--teal)) 70%, transparent); color: var(--accent, var(--teal)); }
.mode-pill.dry { background: var(--amber); border: 1px solid var(--amber); color: #120c00; }
.mode-hint { font: 500 11px/1.2 var(--mono); color: var(--dim); }
.ab-seg { display: inline-flex; border: 1px solid #2a3448; border-radius: 7px; overflow: hidden; background: #070a12; }
.ab-seg button { border: 0; border-radius: 0; background: transparent; color: var(--dim); padding: 7px 11px; font: 600 11.5px/1 var(--mono); letter-spacing: .06em; cursor: pointer; }
.ab-seg button + button { border-left: 1px solid #2a3448; }
.ab-seg .seg-dry.on { background: var(--amber); color: #120c00; font-weight: 700; }
.ab-seg .seg-wet.on { background: var(--accent, var(--teal)); color: #04110f; font-weight: 700; }
.wet-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: auto; }
.wet-actions button { font: 500 11.5px/1 var(--mono); letter-spacing: .05em; padding: 7px 10px; border-radius: 6px; border: 1px solid #2a3448; background: var(--raise); color: var(--fg); cursor: pointer; }
.wet-actions button:hover { border-color: var(--teal); }
.wet-actions button.on { background: var(--teal); border-color: var(--teal); color: #04110f; font-weight: 700; }
.wet-actions button.ab.dry { background: var(--amber); border-color: var(--amber); color: #120c00; font-weight: 700; }
.wet-actions a.dl { margin-left: auto; font: 500 11px/1 var(--mono); color: var(--dim); text-decoration: none; padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; }
.wet-actions a.dl:hover { color: var(--teal); border-color: var(--teal); }
.hl-split { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 22px; align-items: center; margin-top: 14px; }
.hl-shot { border-radius: 12px; border: 1px solid var(--line); background: #05070d; padding: 12px; display: block; }
.hl-shot img { width: 100%; height: auto; display: block; border-radius: 8px; }
.hl-demos { display: grid; gap: 10px; margin: 14px 0 16px; }
.offers-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }
.offer-card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 10px; }
.offer-card.primary { border-color: color-mix(in srgb, var(--teal) 55%, var(--line)); background: linear-gradient(155deg, color-mix(in srgb, var(--teal) 9%, var(--panel)), var(--panel)); }
.offer-card.studio { border-color: color-mix(in srgb, var(--amber) 55%, var(--line)); background: linear-gradient(155deg, color-mix(in srgb, var(--amber) 9%, var(--panel)), var(--panel)); }
.offer-tag { font: 600 10.5px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--teal); }
.offer-card.studio .offer-tag { color: var(--amber); }
.offer-card h3 { margin: 0; font: 700 20px/1.2 var(--display); font-stretch: 112%; color: var(--fg); }
.offer-price { font: 800 26px/1 var(--display); font-stretch: 112%; color: var(--amber); font-variant-numeric: tabular-nums; display: flex; align-items: baseline; gap: 8px; }
.offer-price s { font: 500 13px/1 var(--mono); color: var(--dim); text-decoration: line-through; }
.offer-card p { margin: 0; font-size: 14px; line-height: 1.45; color: var(--dim); }
.offer-card .offer-cta { margin-top: auto; display: flex; flex-wrap: wrap; gap: 8px; padding-top: 6px; }
.offer-card .offer-cta .btn { font-size: 13.5px; padding: 10px 14px; }
.offer-card .offer-cta .ghost { font-size: 13.5px; padding: 9px 12px; }
.bundle-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 14px; }
.bundle-card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; gap: 10px; }
.bundle-card:hover { border-color: color-mix(in srgb, var(--teal) 45%, var(--line)); }
.bundle-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.bundle-head h3 { margin: 0; font: 700 18px/1.2 var(--display); font-stretch: 112%; color: var(--fg); }
.bundle-price { font: 800 21px/1 var(--display); color: var(--amber); font-variant-numeric: tabular-nums; white-space: nowrap; }
.bundle-price s { font: 500 12px/1 var(--mono); color: var(--dim); margin-left: 5px; }
.bundle-card p { margin: 0; font-size: 13.5px; line-height: 1.45; color: var(--dim); }
.bundle-pills { display: flex; flex-wrap: wrap; gap: 5px; }
.bundle-pills a { font: 500 11px/1 var(--mono); text-decoration: none; color: var(--fg); background: var(--raise); border: 1px solid var(--line); border-radius: 999px; padding: 4px 8px; }
.bundle-pills a:hover { border-color: var(--teal); color: var(--teal); }
.trust-strip { padding-top: 14px; border-top: 1px solid var(--line); font: 500 11.5px/1.5 var(--mono); letter-spacing: .04em; color: var(--dim); display: flex; flex-wrap: wrap; gap: 8px 18px; }
.trust-strip span::before { content: "✓ "; color: var(--teal); }
@media (max-width: 820px) { .hl-split { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .wf-bars i { transition: none; } }
"""

HOME_STRIP_ITEMS = [
    ("halo", "Amp · $19.99", "Halo", "High-headroom clean amp that blooms."),
    ("anvil", "Amp · $19.99", "Anvil", "High-gain amp with Drop & Collapse."),
    ("alnico", "0-In Guitar · $19.99", "Alnico", "Waveguide electric guitar & bass DI."),
    ("engram", "Reverb · $19.99", "Engram", "Attention-memory reverb that answers."),
    ("revenant", "Neural FX · $19.99", "Revenant", "96-neuron reservoir that learns live."),
    ("fracture", "Synth · $19.99", "Fracture", "8-voice vowel & stutter glitch synth."),
    ("worldline", "Time Warp · $19.99", "Worldline", "Step-drawn temporal playhead warp."),
    ("splinter", "Percussion · $14.99", "Splinter", "23 off-head rim, shell & bell hits."),
    ("strata", "Fuzz · $19.99", "Strata", "Circuit-modeled fuzz across 5 states."),
    ("streak", "Spectral · $14.99", "Streak", "Pixel-sorted audio grain streaks."),
    ("replica", "NAM + IR · $19.99", "Replica", "Neural Amp Modeler + cab IR loader."),
    ("ballast", "Bass · $14.99", "Ballast", "Psychoacoustic sub harmonics."),
]

HOME_AB_PICKS = [
    ("engram", "Engram · Attention Reverb", "Spiderwebs Harp", "Recalls earlier harp runs into a 16-node room."),
    ("revenant", "Revenant · Neural Ghost", "Spiderwebs Music Box", "Reservoir network that learns & answers live."),
    ("anvil", "Anvil · Collapse Head", "Drop-C Chugs", "High-gain amp with picking-triggered Collapse loop."),
    ("worldline", "Worldline · Reverse Warp", "Spiderwebs Music Box", "Step-drawn playhead bending time & pitch."),
    ("streak", "Streak · Spectral Sweep", "Spiderwebs Drums", "Pixel-sorted drum grains laid into tonal streaks."),
    ("fracture", "Fracture · Glitch Choir", "0-In Synth", "Formant vowel synth with stutter gate & shimmer."),
]


def make_ab_card(slug, title, badge, desc, pdata, accent):
    is_fx = pdata["kind"] == "fx"
    dry_demo = next((d for d in pdata["demos"] if d["label"] == "DRY"), None)
    wet_demo = next((d for d in pdata["demos"] if d["label"] != "DRY"), pdata["demos"][0])
    wet_wf = ",".join(str(x) for x in wet_demo["waveform"])
    dry_wf = ",".join(str(x) for x in dry_demo["waveform"]) if dry_demo else wet_wf
    bars = "".join(f'<i style="--h:{h}%"></i>' for h in wet_demo["waveform"])
    mode_bar = '<div class="ab-mode"><span class="mode-pill wet" data-mode-pill>FULL WET</span><span class="mode-hint">Switch DRY ↔ WET while playing</span></div>' if is_fx else '<div class="ab-mode"><span class="mode-pill wet">INSTRUMENT</span></div>'
    ab_btn = '<div class="ab-seg" role="group" aria-label="Dry / Wet toggle"><button type="button" class="seg-dry" data-set-dry="1" aria-pressed="false">DRY</button><button type="button" class="seg-wet on" data-set-dry="0" aria-pressed="true">FULL WET</button></div>' if is_fx else ""
    dry_attr = f' data-dry="audio/demos/{E(dry_demo["file"])}" data-dry-wf="{dry_wf}"' if dry_demo else ""
    return f"""    <article class="ab-card" style="--accent:{accent}" data-wet="audio/demos/{E(wet_demo["file"])}" data-wet-wf="{wet_wf}"{dry_attr}>
      <a class="ab-thumb" href="plugins/{slug}/"><span class="ab-badge">{E(badge)}</span><img src="img/plugins/{slug}-card.webp" alt="{E(title)}" loading="lazy"></a>
      <div class="ab-head"><b>{E(title)}</b><a class="ab-plug" href="plugins/{slug}/">Open →</a></div>
      <p class="ab-desc">{E(desc)}</p>
      {mode_bar}
      <div class="wf-bars" aria-hidden="true">{bars}</div>
      <div class="wet-actions">
        <button type="button" data-wplay aria-pressed="false">▶ Play</button>
        {ab_btn}
        <a class="dl" href="audio/demos/{E(wet_demo["file"])}" download>Save</a>
      </div>
    </article>"""


def update_index(dm, pm, shopify, master):
    idx_path = REPO / "index.html"
    txt = idx_path.read_text()

    bloom_vid = shopify["core"]["bloom"]["variant_id"]
    comp_vid = shopify["core"]["complete-studio"]["variant_id"]
    hl_vid = shopify["core"]["halflife"]["variant_id"]
    plug_names = {p["slug"]: p["name"] for p in master["plugins"]}

    # 1. SEO meta descriptions (140 chars <= 165)
    home_desc = "Bloom DAW + 31 VST3/CLAP plugins, NAM, hardware capture & MCP for macOS, Windows & Linux. $19 Early Access, $29 racks, $39 Complete Studio."
    txt = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(home_desc)}">', txt, count=1)
    txt = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(home_desc)}">', txt, count=1)
    txt = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{E(home_desc)}">', txt, count=1)

    # 1b. Update JSON-LD Offer & FAQ pricing on homepage
    def patch_home_ld(m):
        obj = json.loads(m.group(1))
        for node in obj.get("@graph", []):
            if node.get("@type") == "SoftwareApplication":
                node["offers"] = {
                    "@type": "AggregateOffer",
                    "priceCurrency": "USD",
                    "lowPrice": "19.00",
                    "highPrice": "39.00",
                    "offerCount": 2,
                    "offers": [
                        {
                            "@type": "Offer",
                            "name": "Bloom DAW + All 31 Plugins (Early Access Founder Tier)",
                            "url": BUY_BLOOM,
                            "priceCurrency": "USD",
                            "price": "19.00",
                            "availability": "https://schema.org/InStock",
                        },
                        {
                            "@type": "Offer",
                            "name": "Bitdepth Complete Studio (Bloom DAW + Halflife + All 31 Plugins)",
                            "url": BUY_COMPLETE,
                            "priceCurrency": "USD",
                            "price": "39.00",
                            "availability": "https://schema.org/InStock",
                        },
                    ],
                }
            elif node.get("@type") == "FAQPage":
                for qn in node.get("mainEntity", []):
                    if "How much does Bloom cost" in qn.get("name", ""):
                        qn["acceptedAnswer"]["text"] = (
                            "Bloom DAW + All 31 Plugins is $19 during Early Access Founder Tier (regularly $79), "
                            "and Bitdepth Complete Studio (Bloom + Halflife + All 31 Plugins) is $39 (regularly $149). "
                            "Standalone VST3/CLAP plugins are $14.99–$19.99 and curated studio bundles are $29. "
                            "Every license is a one-time purchase with no subscription and no iLok DRM."
                        )
        return '<script type="application/ld+json">\n' + json.dumps(obj, indent=2, ensure_ascii=False) + "\n</script>"

    txt = re.sub(r'<script type="application/ld\+json">\s*(\{.*?\})\s*</script>', patch_home_ld, txt, count=1, flags=re.S)

    # 2. Inject/refresh extra CSS in <style>
    txt = re.sub(
        r'/\* Dry/Wet waveform cards, Halflife visual,.*?(?=/\* Company footer \*/)',
        HOME_CSS_EXTRA.lstrip() + "\n",
        txt,
        count=1,
        flags=re.S,
    )

    # 2b. Update main nav (Shop dropdown + Blog link + top CTA)
    new_shop_drop = f"""      <a href="learn/">Learn</a>
      <a href="blog/">Blog</a>
      <div class="navdrop">
        <a class="navlink" href="{SHOP}/">Shop</a>
        <button type="button" class="navtog" aria-expanded="false" aria-haspopup="true" aria-label="Shop submenu"><svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button>
        <div class="navmenu">
          <a href="{BUY_COMPLETE}">Complete Studio · $39</a>
          <a href="{BUY_BLOOM}">Bloom + 31 Plugins · $19</a>
          <a href="{SHOP}/collections/bundles">Studio Bundles · $29</a>
          <a href="{SHOP}/collections/plugins">Standalone Plugins · $14.99+</a>
          <a href="{BUY_HALFLIFE}">Halflife (Mac) · $9.99</a>
          <a href="{SHOP}/">Storefront Home</a>
          <a href="dashboard/">My Downloads &amp; Account</a>
        </div>
      </div>"""
    txt = re.sub(
        r'      <a href="learn/">Learn</a>(?:\s*<a href="blog/">Blog</a>)?\s*<div class="navdrop">\s*<a class="navlink" href="https://shop\.bitdepth\.audio/">Shop</a>.*?</div>\s*</div>',
        new_shop_drop,
        txt,
        count=1,
        flags=re.S,
    )

    new_top_cta = f"""    <nav class="cta" aria-label="Account and purchase">
      <a class="ghost" href="dashboard/">Downloads</a>
      <a class="btn" id="buy" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">Get Bloom <span>· $19</span></a>
    </nav>"""
    txt = re.sub(r'    <nav class="cta"[^>]*>.*?</nav>', new_top_cta, txt, count=1, flags=re.S)

    # 3. Hero CTAs (concise 2-button ad/storefront conversion row)
    new_hero_actions = f"""      <div class="hero-actions" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
        <a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">Get Bloom + 31 Plugins · $19</a>
        <a class="ghost" href="bloom/try/" data-try-funnel>Try Live Free →</a>
      </div>"""
    txt = re.sub(
        r'      <div class="hero-actions"[^>]*>.*?</div>',
        new_hero_actions,
        txt,
        count=1,
        flags=re.S,
    )

    # 4. Expand 12-plugin strip with standalone prices
    strip_items = "\n".join(
        f'    <a class="pitem" href="plugins/{slug}/"><img src="img/plugins/{slug}-card.webp" alt="{E(name)}" loading="lazy"><span>{E(kind)}</span><b>{E(name)}</b><small>{E(desc)}</small></a>'
        for slug, kind, name, desc in HOME_STRIP_ITEMS
    )
    txt = re.sub(
        r'  <div class="pstrip">.*?  </div>',
        f'  <div class="pstrip">\n{strip_items}\n  </div>',
        txt,
        count=1,
        flags=re.S,
    )

    # 5. Build 6-card Dry/Wet showcase + Halflife visual/audio + Pricing & Studio Racks
    ab_cards = "\n".join(
        make_ab_card(slug, title, badge, desc, dm["plugins"][slug], pm.get(slug, {}).get("accent", "#37e3cf"))
        for slug, title, badge, desc in HOME_AB_PICKS
    )

    hl_cards = []
    for h in dm.get("halflife_demos", [])[:2]:
        wet_wf = ",".join(str(x) for x in h["wet_wf"])
        dry_wf = ",".join(str(x) for x in h["dry_wf"])
        bars = "".join(f'<i style="--h:{val}%"></i>' for val in h["wet_wf"])
        hl_cards.append(f"""      <article class="ab-card" style="--accent:#ffb547" data-wet="{E(h['wet'])}" data-wet-wf="{wet_wf}" data-dry="{E(h['dry'])}" data-dry-wf="{dry_wf}">
        <div class="ab-head"><b>{E(h['label'])}</b><a class="ab-plug" href="halflife/">Halflife</a></div>
        <div class="ab-mode"><span class="mode-pill wet" data-mode-pill>FULL WET</span><span class="mode-hint">Switch DRY ↔ WET while playing</span></div>
        <div class="wf-bars" aria-hidden="true">{bars}</div>
        <div class="wet-actions">
          <button type="button" data-wplay aria-pressed="false">▶ Play</button>
          <div class="ab-seg" role="group" aria-label="Dry / Wet toggle"><button type="button" class="seg-dry" data-set-dry="1" aria-pressed="false">DRY</button><button type="button" class="seg-wet on" data-set-dry="0" aria-pressed="true">FULL WET</button></div>
        </div>
      </article>""")

    bundle_cards = []
    for b in master["bundles"]:
        bh = b["handle"]
        bvid = shopify["bundles"][bh]["variant_id"]
        bcmp = f'{float(b["compare_at"]):.0f}'
        pills = []
        if b.get("includes_halflife"):
            pills.append('<a href="halflife/">Halflife App</a>')
        for ps in b["plugins"]:
            pills.append(f'<a href="plugins/{ps}/">{E(plug_names.get(ps, ps.capitalize()))}</a>')
        bundle_cards.append(f"""    <article class="bundle-card">
      <div class="bundle-head"><h3>{E(b['short_name'])}</h3><span class="bundle-price">$29<s>${bcmp}</s></span></div>
      <p>{E(b['tagline'])}</p>
      <div class="bundle-pills">{"".join(pills)}</div>
      <div class="offer-cta">
        <a class="btn" href="{SHOP}/cart/{bvid}:1?payment=shop_pay">1-Click Shop Pay · $29</a>
        <a class="ghost" href="{SHOP}/products/{bh}">Details</a>
      </div>
    </article>""")

    ab_js = """<script>
(function () {
  const audio = new Audio();
  audio.loop = true;
  let activeCard = null;
  function setBars(card, wfStr, isDry) {
    const wf = card.querySelector(".wf-bars");
    if (!wf || !wfStr) return;
    wf.classList.toggle("is-dry", !!isDry);
    const vals = wfStr.split(",");
    wf.querySelectorAll("i").forEach((el, i) => el.style.setProperty("--h", (vals[i] || 18) + "%"));
  }
  function stopActive() {
    if (!activeCard) return;
    activeCard.classList.remove("playing");
    const pb = activeCard.querySelector("[data-wplay]");
    if (pb) { pb.classList.remove("on"); pb.setAttribute("aria-pressed", "false"); pb.textContent = "▶ Play"; }
    const wf = activeCard.querySelector(".wf-bars");
    if (wf) { wf.classList.remove("is-active"); wf.querySelectorAll("i").forEach((el) => el.classList.remove("now")); }
    activeCard = null;
  }
  document.querySelectorAll(".ab-card").forEach((card) => {
    const playBtn = card.querySelector("[data-wplay]");
    const dryBtn = card.querySelector('[data-set-dry="1"]');
    const wetBtn = card.querySelector('[data-set-dry="0"]');
    const pill = card.querySelector("[data-mode-pill]");
    let isDry = false;
    function setMode(dry) {
      isDry = !!dry;
      if (dryBtn) { dryBtn.classList.toggle("on", isDry); dryBtn.setAttribute("aria-pressed", String(isDry)); }
      if (wetBtn) { wetBtn.classList.toggle("on", !isDry); wetBtn.setAttribute("aria-pressed", String(!isDry)); }
      if (pill) {
        pill.classList.toggle("dry", isDry);
        pill.classList.toggle("wet", !isDry);
        pill.textContent = isDry ? "DRY · Source" : "FULL WET";
      }
      setBars(card, (isDry && card.dataset.dryWf) ? card.dataset.dryWf : card.dataset.wetWf, isDry);
      if (activeCard === card && !audio.paused) {
        const t = audio.currentTime;
        audio.src = (isDry && card.dataset.dry) ? card.dataset.dry : card.dataset.wet;
        const apply = () => { try { if (isFinite(audio.duration)) audio.currentTime = t % audio.duration; } catch (_) {} };
        if (audio.readyState >= 1) apply();
        else audio.addEventListener("loadedmetadata", apply, { once: true });
        audio.play().catch(() => {});
      }
    }
    playBtn.addEventListener("click", () => {
      const same = activeCard === card && !audio.paused;
      stopActive();
      if (same) { audio.pause(); return; }
      activeCard = card;
      const src = (isDry && card.dataset.dry) ? card.dataset.dry : card.dataset.wet;
      audio.src = src;
      audio.currentTime = 0;
      setBars(card, (isDry && card.dataset.dryWf) ? card.dataset.dryWf : card.dataset.wetWf, isDry);
      audio.play().catch(() => {});
      card.classList.add("playing");
      card.querySelector(".wf-bars")?.classList.add("is-active");
      playBtn.classList.add("on");
      playBtn.setAttribute("aria-pressed", "true");
      playBtn.textContent = "■ Stop";
    });
    if (dryBtn) dryBtn.addEventListener("click", () => setMode(true));
    if (wetBtn) wetBtn.addEventListener("click", () => setMode(false));
  });
  audio.addEventListener("timeupdate", () => {
    if (!activeCard || !audio.duration) return;
    const bars = activeCard.querySelectorAll(".wf-bars i");
    const idx = Math.min(bars.length - 1, Math.floor((audio.currentTime / audio.duration) * bars.length));
    bars.forEach((el, i) => el.classList.toggle("now", i === idx));
  });
})();
</script>"""

    total_wavs = len(dm.get("signature_pack", [])) + len(dm.get("session_highlights", []))
    middle_block = f"""<section class="products" id="hear-fx" aria-labelledby="hear-fx-h">
  <div class="products-h">
    <h2 id="hear-fx-h">Hear Full-Wet FX. <em style="font-style:normal;color:var(--teal)">Instant Dry ↔ Wet proof.</em></h2>
    <a href="samples/">All 18 showcases &amp; free 24-bit WAVs →</a>
  </div>
  <div class="ab-grid">
{ab_cards}
  </div>
</section>

<section class="watch" id="watch" aria-labelledby="watch-h">
  <h2 id="watch-h">Explore <em>the instruments.</em></h2>
  <div class="shorts">
    <figure class="short"><iframe src="https://www.youtube-nocookie.com/embed/xQ3DK68CS7U" title="I'm building a DAW. Alone." loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>
    <figure class="short"><iframe src="https://www.youtube-nocookie.com/embed/QfP8MCUKhRU" title="Engram: a reverb that remembers what you played" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>
    <figure class="short"><iframe src="https://www.youtube-nocookie.com/embed/zrRJU-4WaDU" title="Revenant: an effect with a brain" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>
    <figure class="short"><iframe src="https://www.youtube-nocookie.com/embed/bAH7uLOnVtQ" title="Halo: a clean amp that blooms" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>
  </div>
</section>

<section class="watch" id="halflife" aria-labelledby="halflife-h">
  <h2 id="halflife-h">Halflife. <em>100× Paulstretch and tape decay.</em></h2>
  <div class="hl-split">
    <a class="hl-shot" href="halflife/"><img src="img/halflife.webp" width="1040" height="650" alt="Halflife Mac app: paulstretch and seven tape decay effects" loading="lazy"></a>
    <div>
      <p style="margin-top:0">Stretch any sound up to 100× per pass with seven switchable tape decay effects. $9.99 standalone, or included in <b>Time, Tape &amp; Decay Suite ($29)</b> and <b>Complete Studio ($39)</b>.</p>
      <div class="hl-demos">
{chr(10).join(hl_cards)}
      </div>
      <div class="buyrow">
        <a class="btn" href="{SHOP}/cart/{hl_vid}:1?payment=shop_pay">Buy Halflife · $9.99</a>
        <a class="ghost" href="halflife/">All 17 renders + free WAVs</a>
      </div>
    </div>
  </div>
</section>

<section class="why" id="why" aria-labelledby="why-h">
  <div class="products-h" style="margin-bottom:0">
    <h2 id="why-h" style="max-width:none;font-size:clamp(26px,3.6vw,40px)">One-time licenses. <em>No subscriptions. No iLok.</em></h2>
    <a href="{SHOP}/collections/plugins">Browse 31 standalone plugins ($14.99–$19.99) →</a>
  </div>
  <div class="offers-grid">
    <article class="offer-card primary">
      <span class="offer-tag">Best Value · Founder Tier</span>
      <h3>Bloom DAW + All 31 Plugins</h3>
      <div class="offer-price">$19 <s>$79</s></div>
      <p>Full DAW + all 31 VST3/CLAP plugins (macOS notarized, Windows &amp; Linux), NAM &amp; hardware capture, 44-tool MCP, and all v1 updates.</p>
      <div class="offer-cta"><a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">1-Click Shop Pay · $19</a><a class="ghost" href="{BUY_BLOOM}">Details</a></div>
    </article>
    <article class="offer-card studio">
      <span class="offer-tag">All-Access v1 Suite</span>
      <h3>Bitdepth Complete Studio</h3>
      <div class="offer-price">$39 <s>$149</s></div>
      <p>Everything we make: Bloom DAW + Halflife (Mac) + all 31 VST3/CLAP plugins + 4 upcoming v1 plugins (Howl, Tails, Delta, Pull).</p>
      <div class="offer-cta"><a class="btn" href="{SHOP}/cart/{comp_vid}:1?payment=shop_pay">Complete Studio · $39</a><a class="ghost" href="{BUY_COMPLETE}">Details</a></div>
    </article>
    <article class="offer-card">
      <span class="offer-tag">Standalone Mac App</span>
      <h3>Halflife</h3>
      <div class="offer-price">$9.99 <s>$19.99</s></div>
      <p>Extreme 1×–100× paulstretch + seven switchable tape decay circuits for ambient beds, pads, and sound design.</p>
      <div class="offer-cta"><a class="ghost" href="{SHOP}/cart/{hl_vid}:1?payment=shop_pay">Buy Halflife · $9.99</a><a class="ghost" href="halflife/">Hear Demos</a></div>
    </article>
    <article class="offer-card">
      <span class="offer-tag">Free Account · Instant Access</span>
      <h3>Try Live &amp; Free WAVs</h3>
      <div class="offer-price">$0</div>
      <p>Run Bloom DAW &amp; all 31 plugins in WebAssembly or download {total_wavs} vetted, royalty-free 24-bit WAV renders.</p>
      <div class="offer-cta"><a class="ghost" href="bloom/try/" data-try-funnel>Try DAW</a><a class="ghost" href="samples/">Free WAVs</a></div>
    </article>
  </div>

  <div>
    <div class="products-h" style="margin-bottom:14px">
      <h3 style="margin:0;font:700 22px/1.2 var(--display)">Curated Studio Racks · <span style="color:var(--amber)">$29 each</span></h3>
      <a href="{SHOP}/collections/bundles">View all bundles on shop.bitdepth.audio →</a>
    </div>
    <div class="bundle-grid">
{chr(10).join(bundle_cards)}
    </div>
  </div>
  <div class="trust-strip"><span>Apple-Notarized macOS + Windows &amp; Linux</span><span>VST3 &amp; CLAP Hosts (Ableton, Reaper, Bitwig, Studio One)</span><span>Zero DRM / No iLok</span><span>Instant Digital Delivery via Shop Pay</span></div>
</section>
{ab_js}"""

    txt = re.sub(
        r'(?:<section class="products" id="hear-fx".*?</section>\s*)*<section class="watch" id="watch".*?</section>\s*<section class="watch" id="halflife".*?</section>\s*<section class="why" id="why".*?</section>(?:\s*<script>\s*\(function \(\) \{.*?</script>)?',
        middle_block,
        txt,
        count=1,
        flags=re.S,
    )

    home_footer = f"""<footer class="sitefoot">
  <div class="foot-inner">
    <div class="foot-brand">
      <a class="brand" href="./">{LOGO} BITDEPTH AUDIO</a>
      <p>Independent audio software. Bloom DAW, Halflife, and 31 studio plugins — built for modern hardware with no subscriptions and no iLok.</p>
    </div>
    <div class="foot-col">
      <h3>Products &amp; Pricing</h3>
      <ul>
        <li><a href="{BUY_COMPLETE}">Complete Studio ($39)</a></li>
        <li><a href="{BUY_BLOOM}">Bloom + 31 Plugins ($19)</a></li>
        <li><a href="{SHOP}/collections/bundles">Studio Bundles ($29)</a></li>
        <li><a href="{SHOP}/collections/plugins">Standalone Plugins ($14.99+)</a></li>
        <li><a href="halflife/">Halflife ($9.99)</a></li>
        <li><a href="bloom/">Bloom DAW</a></li>
        <li><a href="bloom/try/">Try Bloom Live ($0)</a></li>
        <li><a href="plugins/">All 31 Plugins</a></li>
        <li><a href="samples/">Free 24-bit WAVs</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Learn &amp; DSP</h3>
      <ul>
        <li><a href="blog/">DSP &amp; Producer Blog</a></li>
        <li><a href="learn/">Learn Bloom</a></li>
        <li><a href="features/">Features</a></li>
        <li><a href="nam/">Neural Amp Modeler</a></li>
        <li><a href="capture/">Hardware Capture</a></li>
        <li><a href="how-it-works/">How It Works</a></li>
        <li><a href="mcp/">Claude &amp; MCP</a></li>
        <li><a href="faq/">FAQ</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Company</h3>
      <ul>
        <li><a href="{SHOP}/">Bitdepth Storefront</a></li>
        <li><a href="dashboard/">Downloads &amp; Account</a></li>
        <li><a href="support/">Support &amp; Specs</a></li>
        <li><a href="privacy/">Privacy Policy</a></li>
        <li><a href="terms/">Terms &amp; License</a></li>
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
    txt = re.sub(r'<footer class="sitefoot">.*?</footer>', home_footer, txt, count=1, flags=re.S)

    idx_path.write_text(txt)
    print("Updated index.html cleanly")


def update_core_seo():
    nam_desc = "Play Neural Amp Modeler (.nam) files and cab IRs natively in Bloom on Mac, or load Replica as VST3/CLAP ($19.99 standalone or $19 w/ Bloom + 31 plugins)."
    hw_desc = "Narrated video explainers with transcripts: Engram's attention reverb, Revenant's reservoir network, and why a DAW audio thread never waits."

    for slug, new_d in [("nam", nam_desc), ("how-it-works", hw_desc)]:
        p = REPO / slug / "index.html"
        t = p.read_text()
        t = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=5", t)
        t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(new_d)}">', t, count=1)
        t = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(new_d)}">', t, count=1)
        t = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{E(new_d)}">', t, count=1)
        t = re.sub(r'("description":\s*")[^"]*(")', rf'\g<1>{E(new_d)}\g<2>', t, count=1)
        p.write_text(t)

    pc = REPO / "_build" / "pages_content.py"
    pct = pc.read_text()
    pct = re.sub(
        r'desc="Play Neural Amp Modeler[^"]*"',
        f'desc="{nam_desc}"',
        pct,
    )
    pc.write_text(pct)

    hw = REPO / "_build" / "how_it_works.py"
    hwt = hw.read_text()
    hwt = re.sub(
        r'desc="Narrated[^"]*"',
        f'desc="{hw_desc}"',
        hwt,
    )
    hw.write_text(hwt)

    bp = REPO / "_build" / "build_pages.py"
    bpt = bp.read_text()
    bpt = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=5", bpt)
    bp.write_text(bpt)
    print("Updated nam/, how-it-works/, and _build/ SEO")


if __name__ == "__main__":
    dm = json.loads((REPO / "_build" / "demo_manifest.json").read_text())
    pm = json.loads((REPO / "_build" / "plugin_media.json").read_text())
    sc = json.loads((REPO / "_build" / "shopify_catalog.json").read_text())
    mc = json.loads((REPO / "_build" / "catalog_master.json").read_text())
    update_index(dm, pm, sc, mc)
    update_core_seo()
