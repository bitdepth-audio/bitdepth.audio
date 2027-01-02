#!/usr/bin/env python3
"""Sync full 39-product catalog, pricing, bundles, Shop Pay permalinks, headers, footers,
llms.txt, llms-full.txt, and README.md across bitdepth.audio while preserving custom page sections.
"""
import html
import json
import pathlib
import re
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
SHOP = "https://shop.bitdepth.audio"
BUY_BLOOM = f"{SHOP}/products/bloom"
BUY_COMPLETE = f"{SHOP}/products/complete-studio"
BUY_HALFLIFE = f"{SHOP}/products/halflife"
LOGO = '<svg viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="6" fill="#0e1320" stroke="#222b3e"/><path d="M4 13h2v-4h2v-3h2v-1h2v1h2v3h2v4h2v4h2v3h2" fill="none" stroke="#37e3cf" stroke-width="1.8"/></svg>'
E = html.escape
# Holiday sale line under the pricing heading of llms.txt and llms-full.txt; "" while no sale runs.
# HOLIDAY25 came off 2026-12-29: the store stopped applying the code. The last text was:
# "Holiday sale through 2027-01-01 23:59 America/Denver: 25% off everything with code HOLIDAY25 (Bloom $14.25, Complete Studio $29.25, racks $21.75, plugins from $11.24)."
SALE_NOTE = ""


def header_html(root: str) -> str:
    return f"""<a class="skip-link" href="#main-content">Skip to main content</a>
<header class="top">
  <a class="brand" href="{root}">{LOGO} BITDEPTH AUDIO</a>
  <nav class="cta" aria-label="Primary">
    <a class="btn" href="{BUY_BLOOM}">Bloom + 31 Plugins · $19</a> <a class="ghost" href="{BUY_COMPLETE}">Complete Studio · $39</a> <a class="ghost" href="{SHOP}/">Shop</a> <a class="ghost" href="{root}blog/">Blog</a> <a class="ghost" href="{root}dashboard/">Downloads</a>
  </nav>
</header>"""


def buy_section_html(bloom_vid: str, comp_vid: str) -> str:
    return f"""  <section class="buy" aria-label="Get Bitdepth Studio Software">
    <p><strong>One-time licenses. Zero subscriptions, zero iLok.</strong> Get <strong>Bloom DAW + All 31 Plugins</strong> for <strong>$19</strong> (Early Access Founder Tier, regularly $79), <strong>Complete Studio</strong> with Halflife for <strong>$39</strong> (regularly $149), curated studio racks for <strong>$29</strong>, or individual VST3/CLAP plugins from <strong>$14.99</strong>.</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      <a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">Bloom + 31 Plugins · $19</a>
      <a class="ghost" style="margin-left:0" href="{SHOP}/cart/{comp_vid}:1?payment=shop_pay">Complete Studio · $39</a>
      <a class="ghost" style="margin-left:0" href="{SHOP}/collections/bundles">Bundles · $29</a>
      <a class="ghost" style="margin-left:0" href="{BUY_HALFLIFE}">Halflife · $9.99</a>
    </div>
    <div class="trust-strip"><span>Apple Silicon macOS + Win &amp; Linux</span><span>VST3 &amp; CLAP</span><span>No iLok / Zero DRM</span><span>All Updates Through v1</span></div>
  </section>"""


def footer_html(root: str) -> str:
    return f"""<footer class="sitefoot">
  <div class="foot-inner">
    <div class="foot-brand">
      <a class="brand" href="{root}">{LOGO} BITDEPTH AUDIO</a>
      <p>Independent audio software. Bloom DAW, Halflife, and 31 studio plugins — built for modern hardware with no subscriptions and no iLok.</p>
    </div>
    <div class="foot-col">
      <h3>Products &amp; Pricing</h3>
      <ul>
        <li><a href="{BUY_COMPLETE}">Complete Studio ($39)</a></li>
        <li><a href="{BUY_BLOOM}">Bloom + 31 Plugins ($19)</a></li>
        <li><a href="{SHOP}/collections/bundles">Studio Bundles ($29)</a></li>
        <li><a href="{SHOP}/collections/plugins">Standalone Plugins ($14.99+)</a></li>
        <li><a href="{root}halflife/">Halflife ($9.99)</a></li>
        <li><a href="{root}bloom/">Bloom DAW</a></li>
        <li><a href="{root}bloom/try/">Try Bloom Live ($0)</a></li>
        <li><a href="{root}plugins/">All 31 Plugins</a></li>
        <li><a href="{root}samples/">Free 24-bit WAVs</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Learn &amp; DSP</h3>
      <ul>
        <li><a href="{root}blog/">DSP &amp; Producer Blog</a></li>
        <li><a href="{root}learn/">Learn Bloom</a></li>
        <li><a href="{root}features/">Features</a></li>
        <li><a href="{root}nam/">Neural Amp Modeler</a></li>
        <li><a href="{root}capture/">Hardware Capture</a></li>
        <li><a href="{root}how-it-works/">How It Works</a></li>
        <li><a href="{root}mcp/">Claude &amp; MCP</a></li>
        <li><a href="{root}faq/">FAQ</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Company</h3>
      <ul>
        <li><a href="{SHOP}/">Bitdepth Storefront</a></li>
        <li><a href="{root}dashboard/">Downloads &amp; Account</a></li>
        <li><a href="{root}support/">Support &amp; Specs</a></li>
        <li><a href="{root}privacy/">Privacy Policy</a></li>
        <li><a href="{root}terms/">Terms &amp; License</a></li>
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


def update_plugins_hub(shopify: dict, master: dict):
    p = REPO / "plugins" / "index.html"
    txt = p.read_text()
    bloom_vid = shopify["core"]["bloom"]["variant_id"]
    comp_vid = shopify["core"]["complete-studio"]["variant_id"]
    plug_names = {pl["slug"]: pl["name"] for pl in master["plugins"]}

    txt = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=5", txt)
    txt = re.sub(r'(?:<a class="skip-link"[^>]*>.*?</a>\s*)?<header class="top">.*?</header>', header_html("../"), txt, count=1, flags=re.S)
    txt = re.sub(r'<main class="wrap"(?:\s+id="main-content"\s+tabindex="-1")?>', '<main class="wrap" id="main-content" tabindex="-1">', txt, count=1)
    txt = re.sub(r'<footer class="sitefoot">.*?</footer>', footer_html("../"), txt, count=1, flags=re.S)
    txt = re.sub(r'  <section class="buy"[^>]*>.*?</section>', buy_section_html(bloom_vid, comp_vid), txt, count=1, flags=re.S)

    new_desc = "31 Bitdepth VST3 & CLAP plugins for macOS, Windows & Linux: amps, waveguides, neural reverb, synths & mastering. $14.99+ standalone, $29 racks, $19 w/ Bloom."
    txt = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(new_desc)}">', txt, count=1)
    txt = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(new_desc)}">', txt, count=1)
    txt = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{E(new_desc)}">', txt, count=1)

    how_ans = (
        "Buy any plugin standalone as VST3 & CLAP ($14.99–$19.99) at shop.bitdepth.audio/collections/plugins, "
        "choose from 5 curated studio bundles ($29), or unlock all 31 plugins + Bloom DAW for $19 Early Access "
        "($39 Complete Studio with Halflife). Every license is perpetual with zero DRM and no iLok."
    )

    def patch_ld(m):
        obj = json.loads(m.group(1))
        for node in obj.get("@graph", []):
            if node.get("@type") == "WebPage":
                node["description"] = new_desc
            elif node.get("@type") == "FAQPage":
                for qn in node.get("mainEntity", []):
                    if "How do I get the plugins" in qn.get("name", ""):
                        qn["acceptedAnswer"]["text"] = how_ans
        return '<script type="application/ld+json">\n' + json.dumps(obj, indent=1, ensure_ascii=False) + "\n</script>"

    txt = re.sub(r'<script type="application/ld\+json">\s*(\{.*?\})\s*</script>', patch_ld, txt, count=1, flags=re.S)

    # Inject price badge on each plugin card
    for slug, sp in shopify["plugins"].items():
        price = sp["price"]
        # Remove existing pprice if re-running
        txt = re.sub(
            rf'(<a class="pcard" href="\.\./plugins/{re.escape(slug)}/"><span class="pthumb"[^>]*>)<span class="pprice">[^<]*</span>',
            r"\1",
            txt,
        )
        txt = re.sub(
            rf'(<a class="pcard" href="\.\./plugins/{re.escape(slug)}/"><span class="pthumb"[^>]*>)',
            rf'\1<span class="pprice">${price}</span>',
            txt,
            count=1,
        )

    # Inject Studio Bundles & All-Access Pricing block right before <h2>Which plugins are included?</h2>
    bundle_cards = []
    for b in master["bundles"]:
        bh = b["handle"]
        bvid = shopify["bundles"][bh]["variant_id"]
        bcmp = f'{float(b["compare_at"]):.0f}'
        pills = []
        if b.get("includes_halflife"):
            pills.append('<a href="../halflife/">Halflife App</a>')
        for ps in b["plugins"]:
            pills.append(f'<a href="../plugins/{ps}/">{E(plug_names.get(ps, ps.capitalize()))}</a>')
        bundle_cards.append(f"""    <article class="bundle-card">
      <div class="bundle-head"><h3>{E(b['short_name'])}</h3><span class="pdp-tier-price">$29<s>${bcmp}</s></span></div>
      <p style="margin:0;font-size:13.5px;color:var(--dim)">{E(b['tagline'])}</p>
      <div class="bundle-pills">{"".join(pills)}</div>
      <div class="pdp-tier-links">
        <a class="mini-btn" href="{SHOP}/cart/{bvid}:1?payment=shop_pay">1-Click · $29</a>
        <a class="mini-ghost" href="{SHOP}/products/{bh}">Details</a>
      </div>
    </article>""")

    bundles_section = f"""  <section id="bundles" aria-label="Bundles and suite pricing">
    <h2>All-Access Suites &amp; Curated $29 Studio Racks</h2>
    <p>Every plugin below is available standalone (<strong>$14.99–$19.99</strong>), grouped into genre-focused racks (<strong>$29</strong>), or unlocked together in <strong>Bloom + All 31 Plugins ($19 Founder Tier)</strong> and <strong>Complete Studio ($39 with Halflife)</strong>.</p>
    <div class="offers-grid" style="margin-top:14px">
      <article class="offer-card primary">
        <span class="offer-tag">Best Value · Founder Tier</span>
        <h3>Bloom DAW + All 31 Plugins</h3>
        <div class="offer-price">$19 <s>$79</s></div>
        <p>All 31 VST3/CLAP plugins + Bloom DAW (macOS, Win &amp; Linux) + 4 upcoming v1 plugins.</p>
        <div class="offer-cta"><a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">1-Click Shop Pay · $19</a><a class="ghost" href="{BUY_BLOOM}">Details</a></div>
      </article>
      <article class="offer-card studio">
        <span class="offer-tag">All-Access v1 Suite</span>
        <h3>Bitdepth Complete Studio</h3>
        <div class="offer-price">$39 <s>$149</s></div>
        <p>Bloom DAW + Halflife (100× tape decay Mac app) + all 31 plugins + all v1 releases.</p>
        <div class="offer-cta"><a class="btn" href="{SHOP}/cart/{comp_vid}:1?payment=shop_pay">Complete Studio · $39</a><a class="ghost" href="{BUY_COMPLETE}">Details</a></div>
      </article>
    </div>
    <div class="bundle-grid">
{chr(10).join(bundle_cards)}
    </div>
  </section>
"""
    txt = re.sub(r'  <section id="bundles"[^>]*>.*?</section>\s*', "", txt, flags=re.S)
    txt = txt.replace("  <h2>Which plugins are included?</h2>", bundles_section + "  <h2>Which plugins are included?</h2>", 1)

    txt = re.sub(
        r'<h1>Plugins <em>[^<]*</em></h1>',
        '<h1>Plugins <em>31 VST3 &amp; CLAP instruments and effects</em></h1>',
        txt,
        count=1,
    )
    txt = re.sub(
        r'  <h2>How do I get the plugins\?</h2>\s*<p>.*?</p>',
        f'  <h2>How do I get the plugins?</h2>\n  <p>Buy any plugin standalone (<a href="{SHOP}/collections/plugins">$14.99–$19.99</a>), grab a curated <a href="{SHOP}/collections/bundles">studio bundle ($29)</a>, or unlock all 31 plugins + Bloom DAW for <a href="{BUY_BLOOM}"><strong>$19 Early Access</strong></a> (<a href="{BUY_COMPLETE}">$39 Complete Studio with Halflife</a>). One-time licenses, zero DRM, no iLok.</p>',
        txt,
        count=1,
        flags=re.S,
    )

    p.write_text(txt)
    print("Updated plugins/index.html cleanly")


def update_halflife(shopify: dict):
    p = REPO / "halflife" / "index.html"
    txt = p.read_text()
    hl_vid = shopify["core"]["halflife"]["variant_id"]
    time_vid = shopify["bundles"]["time-tape-decay-suite"]["variant_id"]
    comp_vid = shopify["core"]["complete-studio"]["variant_id"]
    bloom_vid = shopify["core"]["bloom"]["variant_id"]

    txt = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=5", txt)
    txt = re.sub(r'(?:<a class="skip-link"[^>]*>.*?</a>\s*)?<header class="top">.*?</header>', header_html("../"), txt, count=1, flags=re.S)
    txt = re.sub(r'<main class="wrap"(?:\s+id="main-content"\s+tabindex="-1")?>', '<main class="wrap" id="main-content" tabindex="-1">', txt, count=1)
    txt = re.sub(r'<footer class="sitefoot">.*?</footer>', footer_html("../"), txt, count=1, flags=re.S)
    txt = re.sub(r'  <section class="buy"[^>]*>.*?</section>', buy_section_html(bloom_vid, comp_vid), txt, count=1, flags=re.S)

    hl_desc = "Halflife stretches any sound 1×–100× with paulstretch and 7 switchable tape decay circuits (macOS). $9.99 standalone or $39 Complete Studio."
    txt = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(hl_desc)}">', txt, count=1)
    txt = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(hl_desc)}">', txt, count=1)
    txt = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{E(hl_desc)}">', txt, count=1)

    def patch_ld(m):
        obj = json.loads(m.group(1))
        for node in obj.get("@graph", []):
            if node.get("@type") == "WebPage":
                node["description"] = hl_desc
            elif node.get("@type") == "FAQPage":
                for qn in node.get("mainEntity", []):
                    if "How much is it" in qn.get("name", ""):
                        qn["acceptedAnswer"]["text"] = (
                            "$9.99 one-time standalone, or included in the Time, Tape & Decay Suite ($29 with 6 delay/tape VST3/CLAP plugins) "
                            "and Bitdepth Complete Studio ($39 with Bloom DAW + all 31 plugins)."
                        )
        return '<script type="application/ld+json">\n' + json.dumps(obj, indent=1, ensure_ascii=False) + "\n</script>"

    txt = re.sub(r'<script type="application/ld\+json">\s*(\{.*?\})\s*</script>', patch_ld, txt, count=1, flags=re.S)

    hl_cta_row = (
        f'  <p style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">'
        f'<a class="btn" href="{SHOP}/cart/{hl_vid}:1?payment=shop_pay">1-Click Buy Halflife · $9.99</a>'
        f'<a class="ghost" href="{SHOP}/cart/{time_vid}:1?payment=shop_pay">Time, Tape &amp; Decay Suite · $29</a>'
        f'<a class="ghost" href="{SHOP}/cart/{comp_vid}:1?payment=shop_pay">Complete Studio · $39</a>'
        f'</p>'
    )
    txt = re.sub(
        r'  <p[^>]*>\s*<a class="btn" href="https://shop\.bitdepth\.audio/(?:products/halflife|cart/[^"]+)">.*?</a>.*?</p>',
        hl_cta_row,
        txt,
        count=1,
        flags=re.S,
    )
    txt = re.sub(
        r'  <h2>How much is it\?</h2>\s*<p>.*?</p>',
        f'  <h2>How much is it?</h2>\n  <p><strong>$9.99</strong> standalone (<a href="{BUY_HALFLIFE}">one-time license, no DRM</a>), or included in the <a href="{SHOP}/products/time-tape-decay-suite">Time, Tape &amp; Decay Suite ($29)</a> and <a href="{BUY_COMPLETE}">Bitdepth Complete Studio ($39)</a>.</p>',
        txt,
        count=1,
        flags=re.S,
    )
    p.write_text(txt)
    print("Updated halflife/index.html cleanly")


def update_reading_pages(shopify: dict):
    bloom_vid = shopify["core"]["bloom"]["variant_id"]
    comp_vid = shopify["core"]["complete-studio"]["variant_id"]

    # Update bloom/try/index.html top CTA bar
    try_p = REPO / "bloom" / "try" / "index.html"
    tt = try_p.read_text()
    new_try_cta = f"""    <nav class="cta" aria-label="Purchase options">
      <a class="ghost" href="../">Bloom Overview</a>
      <a class="ghost" href="../../plugins/">31 Plugins</a>
      <a class="ghost" href="{BUY_COMPLETE}">Complete Studio · $39</a>
      <a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">Unlock Desktop + 31 Plugins · $19</a>
    </nav>"""
    tt = re.sub(r'    <nav class="cta"[^>]*>.*?</nav>', new_try_cta, tt, count=1, flags=re.S)
    try_p.write_text(tt)

    # Update all reading & learn HTML pages (1-level and 2-level)
    one_level = ["bloom", "faq", "support", "terms", "privacy", "features", "nam", "capture", "mcp", "how-it-works", "learn"]
    two_level = sorted(d.relative_to(REPO) for d in (REPO / "learn").iterdir() if d.is_dir())

    for rel_dir in [pathlib.Path(x) for x in one_level] + list(two_level):
        f = REPO / rel_dir / "index.html"
        if not f.exists():
            continue
        depth = len(rel_dir.parts)
        root = "../" * depth
        txt = f.read_text()
        txt = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=5", txt)
        txt = re.sub(r'(?:<a class="skip-link"[^>]*>.*?</a>\s*)?<header class="top">.*?</header>', header_html(root), txt, count=1, flags=re.S)
        txt = re.sub(r'<main class="(wrap(?:\s+learn)?)"(?:\s+id="main-content"\s+tabindex="-1")?>', r'<main class="\1" id="main-content" tabindex="-1">', txt, count=1)
        txt = re.sub(r'<footer class="sitefoot">.*?</footer>', footer_html(root), txt, count=1, flags=re.S)
        txt = re.sub(r'  <section class="buy"[^>]*>.*?</section>', buy_section_html(bloom_vid, comp_vid), txt, count=1, flags=re.S)

        # Specific pricing & JSON-LD replacements
        txt = txt.replace('"price": "0.99"', '"price": "19.00"')
        txt = txt.replace("from $0.99", "$19 Early Access ($39 Complete Studio)")
        txt = txt.replace("Buy early access · $0.99", "Bloom + 31 Plugins · $19")
        txt = txt.replace(
            "Bloom is in early access with Founder #1 pricing at $0.99 on the Bitdepth shop (then $9.99 and $29.99). Every update through v1 is included.",
            "Bloom DAW + All 31 Plugins is $19 during Early Access Founder Tier (regularly $79), and Bitdepth Complete Studio (with Halflife) is $39 (regularly $149). Standalone VST3/CLAP plugins are $14.99–$19.99 and curated studio racks are $29. Every update through v1 is included with zero DRM and no iLok.",
        )
        txt = txt.replace(
            "Early access is $0.99 on the Bitdepth shop (shop.bitdepth.audio) and includes every update through v1. No subscription, no iLok, and no always-online DRM.",
            "Bloom + All 31 Plugins is $19 Early Access ($39 Complete Studio with Halflife, $29 curated bundles, $14.99–$19.99 standalone plugins) at shop.bitdepth.audio and includes every update through v1. No subscription, no iLok, and no always-online DRM.",
        )
        txt = txt.replace("$0.99", "$19")
        f.write_text(txt)

    # Refresh dashboard CSS link version
    dash = REPO / "dashboard" / "index.html"
    if dash.exists():
        dash.write_text(re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=5", dash.read_text()))

    # Refresh 404.html via build_pages.py
    subprocess.run([sys.executable, str(REPO / "_build" / "build_pages.py"), str(REPO), "404"], check=True)

    # Clean stale 0.99 strings in legacy _build content files so repo stays 100% consistent
    for bfile in ["pages_content.py", "plugin_pages.py"]:
        bp = REPO / "_build" / bfile
        if bp.exists():
            bt = bp.read_text()
            bt = bt.replace('"price": "0.99"', '"price": "19.00"')
            bt = bt.replace("Founder #1 pricing at $0.99 on the Bitdepth shop (then $9.99 and $29.99)", "Early Access Founder Tier pricing at $19 on the Bitdepth shop ($39 Complete Studio with Halflife)")
            bt = bt.replace("from $0.99", "from $19")
            bt = bt.replace("$0.99", "$19")
            bp.write_text(bt)

    print("Updated reading, tutorial, try-live, and 404 pages cleanly")


def update_llms_and_readme(shopify: dict, master: dict):
    llms = f"""# Bitdepth Audio — Bloom DAW, Halflife & 31 VST3/CLAP Studio Plugins

> Bitdepth Audio builds low-latency, physically modeled, and real-time neural audio software with zero subscriptions, zero ads, and no iLok DRM. Flagship products include **Bloom DAW** (macOS 11+ Apple Silicon, Windows x86_64 (unsigned), Linux x86_64), **Halflife** (1×–100× paulstretch & 7-circuit tape decay Mac app), and **31 standalone VST3 & CLAP instruments and effects** (compatible with Ableton Live, Reaper, Bitwig, Studio One, FL Studio, and Bloom).

Key catalog & pricing facts (USD, one-time perpetual licenses at https://shop.bitdepth.audio):

{f"- **{SALE_NOTE}**{chr(10)}" if SALE_NOTE else ""}- **Free Tier ($0):** Play Bloom DAW and all 31 plugins live in your browser via WebAssembly (https://bitdepth.audio/bloom/try/) and download 40+ royalty-free 24-bit WAV stems (https://bitdepth.audio/samples/ & https://bitdepth.audio/halflife/#destroyed).
- **Halflife Standalone Mac App ($9.99, regularly $19.99):** 1×–100× paulstretch per pass + 7 switchable tape decay circuits, mic recording, 24-bit WAV export — https://shop.bitdepth.audio/products/halflife
- **31 Standalone VST3 & CLAP Plugins ($14.99 standard / $19.99 flagship):** Perpetual cross-platform installers for macOS, Windows, and Linux — https://shop.bitdepth.audio/collections/plugins
- **Bloom DAW + All 31 Plugins — Early Access Founder Tier ($19.00, regularly $79.00):** Full DAW + all 31 VST3/CLAP plugins + NAM (.nam) & hardware amp/pedal capture + 44-tool `bloom-mcp` server + 4 upcoming v1 plugins (`Howl`, `Tails`, `Delta`, `Pull`) — https://shop.bitdepth.audio/products/bloom
- **5 Curated Studio Racks ($29.00 each, regularly $85–$120):**
  1. [Heavy & Physical Guitar Rig](https://shop.bitdepth.audio/products/heavy-physical-rig) ($29): Anvil, Halo, Tolex, Strata, Replica, Alnico.
  2. [Time, Tape & Decay Suite](https://shop.bitdepth.audio/products/time-tape-decay-suite) ($29): Halflife Mac App + Ribbon, Saga, Heirloom, Worldline, Eddy, Streak.
  3. [Living Space & Neural FX Bundle](https://shop.bitdepth.audio/products/living-space-neural-fx) ($29): Engram, Revenant, Aeolian, Smear, Vault.
  4. [Zero-Latency Mastering & Low-End Chain](https://shop.bitdepth.audio/products/zero-latency-mastering-chain) ($29): Lucid, Contour, Multiband, Ballast, Undertow, Meridian.
  5. [Surreal Instrument Collection](https://shop.bitdepth.audio/products/surreal-instrument-collection) ($29): Fracture, Splinter, Dynamo, Opal, Chime, Alnico, Shiver.
- **Bitdepth Complete Studio — v1 All-Access ($39.00, regularly $149.00):** Everything Bitdepth makes — Bloom DAW + Halflife + All 31 VST3/CLAP plugins + all 4 upcoming v1 releases — https://shop.bitdepth.audio/products/complete-studio
- **Open source:** The Stave Rust plugin framework (https://github.com/bitdepth-audio/stave) and Bitdepth plugins (https://github.com/bitdepth-audio/stave-plugins) are MIT-licensed on GitHub; Bloom DAW is open source under GPLv3 (github.com/bitdepth-audio/stave, tools/bitdepth-daw).
- **Support & creator partnerships:** info@bitdepth.audio

## Product & Documentation Pages

- [Bitdepth Audio Home](https://bitdepth.audio/): Interactive dry/wet demos, 31 plugins, bundles, and pricing.
- [Frostlight Village](https://bitdepth.audio/holiday/): A free holiday game with generative art, live Bloom music and digital gifts.
- [Bloom DAW](https://bitdepth.audio/bloom/): Cross-platform overview, specs, and v1 roadmap.
- [Try Bloom Live in Browser](https://bitdepth.audio/bloom/try/): Real WebAssembly DAW & multi-track session.
- [All 31 Plugins & Studio Bundles](https://bitdepth.audio/plugins/): Every VST3/CLAP plugin with interactive WASM UIs and loudness-matched Dry/Wet renders (`https://bitdepth.audio/plugins/<slug>/`).
- [Halflife (Mac)](https://bitdepth.audio/halflife/): 100× paulstretch & tape decay app ($9.99) + 12 free Destroyed archival WAVs.
- [DSP & Producer Blog](https://bitdepth.audio/blog/): Technical articles on lock-free real-time Rust audio threads, softmax-attention reverb, reservoir computing, dual-path high-gain saturation, and tape decay.
- [Neural Amp Modeler (.nam)](https://bitdepth.audio/nam/) and [Hardware Amp/Pedal Capture](https://bitdepth.audio/capture/).
- [Claude & MCP (`bloom-mcp`)](https://bitdepth.audio/mcp/): 44 headless DAW tools for AI-assisted arrangement and mixing.
- [Free 24-bit WAV Samples](https://bitdepth.audio/samples/): 18 Dry/Wet showcases + royalty-free sound-design stems.
- [Learn Bloom](https://bitdepth.audio/learn/), [How It Works](https://bitdepth.audio/how-it-works/), [FAQ](https://bitdepth.audio/faq/), [Support](https://bitdepth.audio/support/), and [Full Product Facts](https://bitdepth.audio/llms-full.txt).

## Storefront & Direct Links

- [Bitdepth Shop](https://shop.bitdepth.audio/)
- [Bitdepth Complete Studio ($39)](https://shop.bitdepth.audio/products/complete-studio)
- [Bloom DAW + All 31 Plugins ($19)](https://shop.bitdepth.audio/products/bloom)
- [Curated Studio Bundles ($29)](https://shop.bitdepth.audio/collections/bundles)
- [Standalone VST3/CLAP Plugins ($14.99–$19.99)](https://shop.bitdepth.audio/collections/plugins)
- [Halflife ($9.99)](https://shop.bitdepth.audio/products/halflife)

## Holiday world

- [Frostlight Village](https://bitdepth.audio/holiday/): Free guest browser game by Bitdepth Audio. Explore a snowy 3D village, make generative art, hear music from Bloom Mini, and visit the online Winter Festival. Use keyboard or touch controls; GPS is optional.
"""
    (REPO / "llms.txt").write_text(llms)

    plug_lines = []
    for pl in master["plugins"]:
        slug = pl["slug"]
        sp = shopify["plugins"][slug]
        sub = html.unescape(pl["subtitle"])
        plug_lines.append(
            f"- **{pl['name']}** (${sp['price']} standalone, SKU `{sp['sku']}`, {SHOP}/products/{slug} | PDP: https://bitdepth.audio/plugins/{slug}/): {sub}."
        )

    bundle_lines = []
    for b in master["bundles"]:
        bh = b["handle"]
        sb = shopify["bundles"][bh]
        inc = (["Halflife"] if b.get("includes_halflife") else []) + [x.capitalize() for x in b["plugins"]]
        bundle_lines.append(
            f"- **{b['short_name']}** ($29.00, compare-at ${b['compare_at']}, SKU `{sb['sku']}`, {SHOP}/products/{bh}): {b['tagline']} Includes: {', '.join(inc)}."
        )

    llms_full = f"""# Bitdepth Audio — Complete Catalog & Technical Reference

> Independent audio software by Bitdepth Audio: **Bloom DAW**, **Halflife**, and **31 VST3 & CLAP plugins** built in Rust for modern multicore/ARM/GPU hardware with zero subscriptions, zero ads, and no iLok DRM.

Website: https://bitdepth.audio/
Storefront: https://shop.bitdepth.audio/
Blog: https://bitdepth.audio/blog/
Support: info@bitdepth.audio
GitHub: https://github.com/bitdepth-audio
YouTube: https://www.youtube.com/@bitdepth_audio
TikTok: https://www.tiktok.com/@bitdepth.audio
Instagram: https://www.instagram.com/bitdepthaudio/
Reddit: https://www.reddit.com/r/bitdepth_audio/
Discord: https://discord.com/invite/Pzs5bxfKk

## Pricing & Product Tiers (One-Time Perpetual Licenses)

{f"{SALE_NOTE}{chr(10)}{chr(10)}" if SALE_NOTE else ""}1. **Bitdepth Complete Studio — $39.00** (compare-at $149.00, SKU `BITDEPTH-COMPLETE`, {BUY_COMPLETE})
   Includes Bloom DAW (macOS DMG, Windows x86_64, Linux x86_64), Halflife (macOS), all 31 VST3/CLAP plugins, NAM & hardware capture, 44-tool `bloom-mcp`, and all 4 upcoming v1 plugins (`Howl`, `Tails`, `Delta`, `Pull`).
2. **Bloom DAW + All 31 Plugins (Early Access Founder Tier) — $19.00** (compare-at $79.00, SKU `BLOOM-EA`, {BUY_BLOOM})
   Includes Bloom DAW (macOS, Windows, Linux), all 31 VST3/CLAP plugins, NAM & hardware capture, `bloom-mcp`, and free updates through v1.
3. **Halflife (macOS Standalone App) — $9.99** (compare-at $19.99, SKU `HALFLIFE-1`, {BUY_HALFLIFE})
   Stretches any audio 1×–100× per pass via paulstretch with 7 switchable tape decay circuits (saturate, dull, wow, flutter, hiss, hum, dropouts), mic capture, and 24-bit WAV export.
4. **Curated Genre & Workflow Studio Bundles — $29.00 each** ({SHOP}/collections/bundles):
{chr(10).join(bundle_lines)}
5. **31 Standalone VST3 & CLAP Plugins — $14.99 / $19.99 each** ({SHOP}/collections/plugins):
{chr(10).join(plug_lines)}

## Holiday world

- [Frostlight Village](https://bitdepth.audio/holiday/): Guest browser game with 3D exploration, generative art, Bloom Mini music and digital gifting. GPS is optional.

## Platform, Plugin Format & Engine Specifications

- **Platforms:** macOS 11+ on Apple Silicon (DMG), plus self-contained Windows x86_64 and Linux x86_64 builds included (the Windows build is not code-signed, so SmartScreen warns on first run) (31 plugins on macOS; 26 on early Windows/Linux builds with remaining ports in progress).
- **Plugin Formats:** VST3 and CLAP (tested in Ableton Live, Bitwig, Reaper, Studio One, FL Studio, and Bloom DAW). Audio Units (AU) for Logic Pro are in active development.
- **Audio Engine:** Lock-free real-time Rust audio graph benchmarked at a 32-sample buffer recording 100 tracks while playing 100 tracks with zero dropouts. Silent plugins automatically sleep.
- **Neural Amp Modeler & Capture:** First-class `.nam` and cab IR support via Replica, plus built-in 3-minute hardware amp/pedal capture and training on macOS.
- **AI / MCP Integration:** `bloom-mcp` exposes 44 tools over Model Context Protocol (`claude mcp add bloom -- /Applications/Bloom.app/Contents/MacOS/bloom-mcp`) plus local HTTP API and headless offline rendering.
- **Open Source:** `stave` framework (https://github.com/bitdepth-audio/stave) and `stave-plugins` (https://github.com/bitdepth-audio/stave-plugins) are MIT-licensed; Bloom DAW is GPLv3 (https://github.com/bitdepth-audio/stave/tree/main/tools/bitdepth-daw).

## Holiday world

- [Frostlight Village](https://bitdepth.audio/holiday/): Free guest browser game by Bitdepth Audio. Explore a snowy 3D village, make generative art, hear music from Bloom Mini, and visit the online Winter Festival. Use W/A/S/D, arrow keys or touch controls to walk; tap the ground on a phone and drag to look around. GPS is optional and is never needed. No account or purchase is required.
"""
    (REPO / "llms-full.txt").write_text(llms_full)

    readme = """<p align="center">
  <a href="https://bitdepth.audio"><img src="img/og.png" alt="Bloom DAW, Halflife & 31 VST3/CLAP Plugins by Bitdepth Audio" width="760"></a>
</p>

# bitdepth.audio

The website for **Bitdepth Audio** — **Bloom DAW**, **Halflife**, and **31 VST3 & CLAP studio plugins** for Apple Silicon macOS, Windows, and Linux. Live at **[bitdepth.audio](https://bitdepth.audio)** and **[shop.bitdepth.audio](https://shop.bitdepth.audio)**.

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
"""
    (REPO / "README.md").write_text(readme)
    print("Updated llms.txt, llms-full.txt, and README.md cleanly")


def main():
    shopify = json.loads((REPO / "_build" / "shopify_catalog.json").read_text())
    master = json.loads((REPO / "_build" / "catalog_master.json").read_text())
    update_plugins_hub(shopify, master)
    update_halflife(shopify)
    update_reading_pages(shopify)
    update_llms_and_readme(shopify, master)


if __name__ == "__main__":
    main()
