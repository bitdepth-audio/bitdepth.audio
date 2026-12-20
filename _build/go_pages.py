#!/usr/bin/env python3
"""First-party /go/ pages for every Shopify link, so a buy click is a page view.

Each /go/<path>/ page loads the Cloudflare Web Analytics beacon (no cookies,
no storage), then a moment after load replaces itself with the Shopify URL,
tagged utm_source=bitdepth.audio&utm_content=<page the click came from>,
taken from the same-origin referrer. A plain link is the fallback.

  /go/shop/                      -> shop.bitdepth.audio/
  /go/<handle>/                  -> /products/<handle>
  /go/<handle>/checkout/         -> /cart/<variant>:1?payment=shop_pay
  /go/collections/<collection>/  -> /collections/<collection>

Handles and variants come from _build/shopify_catalog.json. The old /store/,
/shop/, /buy/ and /stave/ redirects are written the same way, so they count too.

Run after the page generators: it writes the pages, then rewrites every
Shopify href in the site's HTML and JS to its /go/ path (anchors lose
rel=noreferrer, which would hide the page the click came from).
verify_site.py checks the result.
"""
import html
import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
SHOP = "https://shop.bitdepth.audio"
COLLECTIONS = ("bundles", "plugins")
BEACON = (
    "<!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' "
    "data-cf-beacon='{\"token\": \"984f8078410a4974a9859e4779ce409d\"}'></script><!-- End Cloudflare Web Analytics -->"
)
# Redirects that predate /go/: path -> (title, target, tag the target for Shopify).
ALIASES = {
    "store": ("Bitdepth Shop", f"{SHOP}/", True),
    "shop": ("Bitdepth Shop", f"{SHOP}/", True),
    "buy": ("Buy Bloom — Bitdepth Shop", f"{SHOP}/products/bloom", True),
    "stave": ("Stave Audio Plugin Framework", "https://bitdepth-audio.github.io/", False),
}
# A Shopify URL as the site writes it, ending where the attribute or string does.
SHOP_URL = re.compile(
    r"https://shop\.bitdepth\.audio"
    r"(?:/products/[a-z0-9-]+|/cart/\d+:1\?payment=shop_pay|/collections/[a-z0-9-]+|/)?"
    r"(?=[\"'\\`\s<>])"
)
# An href holding one: an HTML attribute (also inside JS strings) or a JS .href assignment.
SHOP_HREF = re.compile(r"(\bhref\s*=\s*\\?[\"'])(" + SHOP_URL.pattern + ")")
ANCHOR = re.compile(r"<a\b[^>]*>")


def catalog():
    return json.loads((REPO / "_build" / "shopify_catalog.json").read_text())


def products(cat):
    """Every product in the catalog by handle, whatever its group."""
    return {h: p for group in cat.values() for h, p in group.items()}


def targets(cat):
    """Each /go/ path and its (title, Shopify URL)."""
    out = {"/go/shop/": ("Bitdepth Shop", f"{SHOP}/")}
    for handle, p in products(cat).items():
        out[f"/go/{handle}/"] = (p["title"], f"{SHOP}/products/{handle}")
        out[f"/go/{handle}/checkout/"] = (p["title"], f"{SHOP}/cart/{p['variant_id']}:1?payment=shop_pay")
    for c in COLLECTIONS:
        out[f"/go/collections/{c}/"] = (f"Bitdepth {c.title()}", f"{SHOP}/collections/{c}")
    return out


def go_path(url, cat):
    """The /go/ path for a Shopify URL, or None if it isn't one the catalog knows."""
    by_url = {u.rstrip("/"): path for path, (_, u) in targets(cat).items()}
    return by_url.get(url.rstrip("/"))


def tagged(url, content):
    sep = "&" if "?" in url else "?"
    return f"{url}{sep}utm_source=bitdepth.audio&utm_content={content}"


def page_html(title, target, tag):
    fallback = tagged(target, "direct") if tag else target
    e = html.escape
    # utm_content is the referring page's path, slashes as dashes: "plugins-anvil", "home".
    script = (
        "(function(){var a=document.getElementById('go');"
        + (
            "try{var r=new URL(document.referrer);if(r.origin===location.origin){var u=new URL(a.href);"
            "u.searchParams.set('utm_content',r.pathname.replace(/index\\.html$/,'').replace(/^\\/+|\\/+$/g,'').replace(/\\//g,'-')||'home');"
            "a.href=u.href}}catch(e){}"
            if tag
            else ""
        )
        + "function go(){setTimeout(function(){location.replace(a.href)},400)}"
        "document.readyState==='complete'?go():addEventListener('load',go)})();"
    )
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{e(title)}</title>
  <noscript><meta http-equiv="refresh" content="0; url={e(fallback)}"></noscript>
  {BEACON}
</head>
<body>
  <p>Opening <a id="go" href="{e(fallback)}">{e(title)}</a>…</p>
  <script>{script}</script>
</body>
</html>
"""


def write_pages(cat):
    go = REPO / "go"
    wanted = set()
    for path, (title, url) in targets(cat).items():
        f = REPO / path.strip("/") / "index.html"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(page_html(title, url, True))
        wanted.add(f)
    # Drop pages for products that left the catalog.
    for f in go.rglob("index.html"):
        if f not in wanted:
            f.unlink()
    for d in sorted((p for p in go.rglob("*") if p.is_dir()), reverse=True):
        if not any(d.iterdir()):
            d.rmdir()
    for path, (title, url, tag) in ALIASES.items():
        (REPO / path / "index.html").write_text(page_html(title, url, tag))
    return len(wanted)


def site_files():
    """The public HTML and JS a visitor can load, but not the pages written here."""
    skip = {"go", *ALIASES}
    for f in sorted(REPO.rglob("*")):
        if f.suffix not in (".html", ".js") or not f.is_file():
            continue
        parts = f.relative_to(REPO).parts
        if parts[0] in skip or any(p.startswith((".", "_")) for p in parts):
            continue
        yield f


def rewrite(text, cat, unknown):
    def anchor(m):
        tag = m.group(0)
        if not SHOP_HREF.search(tag):
            return tag
        tag = re.sub(r"\s+rel=([\"'])noreferrer\1", "", tag)
        return re.sub(r"(\brel=[\"'][^\"']*?)\s*\bnoreferrer\b", r"\1", tag)

    def href(m):
        path = go_path(m.group(2), cat)
        if path is None:
            unknown.add(m.group(2))
            return m.group(0)
        return m.group(1) + path

    return SHOP_HREF.sub(href, ANCHOR.sub(anchor, text))


def main():
    cat = catalog()
    n = write_pages(cat)
    changed, unknown = 0, set()
    for f in site_files():
        txt = f.read_text()
        new = rewrite(txt, cat, unknown)
        if new != txt:
            f.write_text(new)
            changed += 1
    print(f"Wrote {n} /go/ pages and {len(ALIASES)} redirects; rewrote Shopify links in {changed} files.")
    if unknown:
        print("Shopify links with no /go/ page (not in _build/shopify_catalog.json):", *sorted(unknown), sep="\n  ")
        sys.exit(1)


if __name__ == "__main__":
    main()
