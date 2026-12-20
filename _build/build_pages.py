"""Generate bitdepth.audio reading pages from one template.
usage: python3 build_pages.py <repo> <which: 404|pages>"""
import json, sys, pathlib, html

REPO = pathlib.Path(sys.argv[1])
WHICH = sys.argv[2]
SITE = "https://bitdepth.audio"
FONTS = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,300..800&family=Instrument+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 26 26'%3E%3Crect width='26' height='26' rx='6' fill='%230e1320'/%3E%3Cpath d='M4 13h2v-4h2v-3h2v-1h2v1h2v3h2v4h2v4h2v3h2' fill='none' stroke='%2337e3cf' stroke-width='1.8'/%3E%3C/svg%3E"
LOGO = '<svg viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="6" fill="#0e1320" stroke="#222b3e"/><path d="M4 13h2v-4h2v-3h2v-1h2v1h2v3h2v4h2v4h2v3h2" fill="none" stroke="#37e3cf" stroke-width="1.8"/></svg>'
BUY = "https://shop.bitdepth.audio/products/bloom"


def page(*, slug, title, desc, h1, h1em, crumb, body, ld=(), root="../", og_title=None, parents=()):
    """parents: (name, slug) pairs between Bloom and this page, for the breadcrumb."""
    url = f"{SITE}/{slug}/" if slug else f"{SITE}/"
    graph = [{
        "@type": "WebPage", "@id": url, "url": url, "name": title, "description": desc,
        "isPartOf": {"@id": f"{SITE}/#website"}, "about": {"@id": f"{SITE}/#bloom"}, "inLanguage": "en",
    }]
    if slug:
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Bloom", "item": f"{SITE}/"},
            *[{"@type": "ListItem", "position": i + 2, "name": n, "item": f"{SITE}/{ps}/"} for i, (n, ps) in enumerate(parents)],
            {"@type": "ListItem", "position": len(parents) + 2, "name": crumb, "item": url}]})
    graph += list(ld)
    ldjson = json.dumps({"@context": "https://schema.org", "@graph": graph}, indent=1, ensure_ascii=False)
    if slug is None:
        graph = []
    ldblock = f'<script type="application/ld+json">\n{ldjson}\n</script>\n' if graph else ""
    e = html.escape
    ogt = og_title or title
    canon = "" if slug is None else f'<link rel="canonical" href="{url}">\n'
    robots = '<meta name="robots" content="noindex">\n' if slug is None else ""
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{canon}{robots}<meta name="theme-color" content="#070a12">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Bitdepth Audio">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(ogt)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE}/img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(ogt)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{SITE}/img/og.png">
<link rel="icon" href="{ICON}">
<link rel="apple-touch-icon" href="{root}img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="{root}site.css?v=5">
<script>/* Visit counter: page views only, no cookies or personal data; counts total, per page and the referring site's category. */(function(){{try{{var b="https://abacus.jasoncameron.dev/hit/bitdepth-audio-site/",p=(location.pathname.replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"home").toLowerCase().slice(0,60),h="";try{{h=document.referrer?new URL(document.referrer).hostname:""}}catch(e){{}}var r="";if(h&&h!==location.hostname){{var m=[["reddit","reddit"],["youtube","youtube"],["youtu.be","youtube"],["indiehackers","indiehackers"],["dev.to","devto"],["google","google"],["bing","bing"],["duckduckgo","duckduckgo"],["discord","discord"],["github","github"],["t.co","x"],["x.com","x"],["twitter","x"],["bsky","bluesky"],["news.ycombinator","hackernews"],["chatgpt","chatgpt"],["perplexity","perplexity"],["claude.ai","claude"]];r="other";for(var i=0;i<m.length;i++){{if(h.indexOf(m[i][0])>=0){{r=m[i][1];break}}}}}}var k=["total","page-"+p];if(r)k.push("ref-"+r);k.forEach(function(x){{fetch(b+x,{{mode:"no-cors",keepalive:true}}).catch(function(){{}})}})}}catch(e){{}}}})();</script>
{ldblock}</head>
<body>
<a class="skip-link" href="#main-content">Skip to main content</a>
<header class="top">
  <a class="brand" href="{root}">{LOGO} BITDEPTH AUDIO</a>
  <nav class="cta" aria-label="Primary">
    <a class="btn" href="{BUY}">Bloom + 31 Plugins · $19</a> <a class="ghost" href="https://shop.bitdepth.audio/products/complete-studio">Complete Studio · $39</a> <a class="ghost" href="https://shop.bitdepth.audio/">Shop</a> <a class="ghost" href="{root}blog/">Blog</a> <a class="ghost" href="{root}dashboard/">Downloads</a>
  </nav>
</header>
<main class="wrap" id="main-content" tabindex="-1">
<a class="holiday-bar" href="/holiday/" aria-label="Frostlight Village, a free holiday music world. Play free" style="position:fixed;left:16px;bottom:16px;z-index:60;display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:linear-gradient(90deg,#123540,#1c4a43 55%,#4a3520);color:#fff1cc;font:600 14px/1.2 Inter,system-ui,-apple-system,sans-serif;text-decoration:none;border:1px solid #f4c68088;box-shadow:0 10px 30px rgba(0,0,0,.45)"><span aria-hidden="true">❄</span><span>Frostlight Village</span><span style="color:#8fe7cf;white-space:nowrap">Play free →</span></a>
  <p class="crumbs"><a href="{root}">Bloom</a> / {"".join(f'<a href="{root}{ps}/">{e(n)}</a> / ' for n, ps in parents)}{e(crumb)}</p>
  <h1>{h1}{f" <em>{h1em}</em>" if h1em else ""}</h1>
{body}
  <section class="buy" aria-label="Get Bitdepth Studio Software">
    <p><strong>One-time licenses. Zero subscriptions, zero iLok.</strong> Get <strong>Bloom DAW + All 31 Plugins</strong> for <strong>$19</strong> (Early Access Founder Tier, regularly $79), <strong>Complete Studio</strong> with Halflife for <strong>$39</strong> (regularly $149), curated studio racks for <strong>$29</strong>, or individual VST3/CLAP plugins from <strong>$14.99</strong>.</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      <a class="btn" href="https://shop.bitdepth.audio/cart/72079486320662:1?payment=shop_pay">Bloom + 31 Plugins · $19</a>
      <a class="ghost" style="margin-left:0" href="https://shop.bitdepth.audio/cart/72091844411414:1?payment=shop_pay">Complete Studio · $39</a>
      <a class="ghost" style="margin-left:0" href="https://shop.bitdepth.audio/collections/bundles">Bundles · $29</a>
      <a class="ghost" style="margin-left:0" href="https://shop.bitdepth.audio/products/halflife">Halflife · $9.99</a>
    </div>
    <div class="trust-strip"><span>Apple-Notarized macOS + Win &amp; Linux</span><span>VST3 &amp; CLAP</span><span>No iLok / Zero DRM</span><span>All Updates Through v1</span></div>
  </section>
</main>
<footer class="sitefoot">
  <div class="foot-inner">
    <div class="foot-brand">
      <a class="brand" href="{root}">{LOGO} BITDEPTH AUDIO</a>
      <p>Independent audio software. Bloom DAW, Halflife, and 31 studio plugins — built for modern hardware with no subscriptions and no iLok.</p>
    </div>
    <div class="foot-col">
      <h3>Products &amp; Pricing</h3>
      <ul>
        <li><a href="https://shop.bitdepth.audio/products/complete-studio">Complete Studio ($39)</a></li>
        <li><a href="{BUY}">Bloom + 31 Plugins ($19)</a></li>
        <li><a href="https://shop.bitdepth.audio/collections/bundles">Studio Bundles ($29)</a></li>
        <li><a href="https://shop.bitdepth.audio/collections/plugins">Standalone Plugins ($14.99+)</a></li>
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
        <li><a href="https://shop.bitdepth.audio/">Bitdepth Storefront</a></li>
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
</footer>
<!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{"token": "984f8078410a4974a9859e4779ce409d"}}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
"""


def faq_ld(qas):
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qas]}


def qa_html(qas):
    return "\n".join(f"  <h2>{html.escape(q)}</h2>\n  <p>{html.escape(a)}</p>" for q, a in qas)


if WHICH == "404":
    body = """  <p class="answer">There is no page at this address. It may have moved, or the link may be mistyped.</p>
  <h2>Where to go next</h2>
  <p><a href="/">Go to the Bloom home page</a> to hear the demo session, or <a href="/llms.txt">read the product facts</a>.</p>
  <script>/* A /go/ link to a product newer than _build/shopify_catalog.json (go_pages.py): open it at Shopify. */(function(){var m=location.pathname.match(/^\\/go\\/([a-z0-9-]+)\\/(?:checkout\\/)?$/);if(m&&m[1]!=="shop"&&m[1]!=="collections")location.replace("https://shop.bitdepth.audio/products/"+m[1]+"?utm_source=bitdepth.audio&utm_content=go-missing")})();</script>"""
    out = page(slug=None, title="Page not found | Bloom by Bitdepth Audio", desc="This page does not exist on bitdepth.audio.",
               h1="Not found", h1em="404", crumb="404", body=body, root="/")
    # 404 is served at any depth: absolute asset paths, and no page links block (they'd be relative).
    (REPO / "404.html").write_text(out)
    sys.exit(0)

exec(open(pathlib.Path(__file__).with_name("pages_content.py")).read())
