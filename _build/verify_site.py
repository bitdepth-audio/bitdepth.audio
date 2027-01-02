#!/usr/bin/env python3
"""Automated verification for bitdepth.audio:
- All 31 plugin PDPs: Hear it demos, Dry/Wet sync, images, cross-platform title, og:image, meta desc <= 165 chars.
- Audio manifest vetting: LUFS, True Peak, waveform bar counts, and file existence.
- Internal links, asset paths, sitemap completeness, and zero old-domain / scratch-path leaks.
"""
import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
ERRORS = []


def err(msg):
    ERRORS.append(msg)
    print("FAIL:", msg)


def check_funnel(html_files):
    """The funnel counts: every page loads the beacon, no page calls another counter, and every Shopify link is a /go/ page view."""
    sys.path.insert(0, str(REPO / "_build"))
    import go_pages

    no_beacon = {"dashboard/index.html", "holiday/broadcast-overlay.html"}
    for f in html_files:
        rel = str(f.relative_to(REPO))
        if rel in no_beacon or re.fullmatch(r"google[0-9a-f]+\.html", rel):
            continue
        if "984f8078410a4974a9859e4779ce409d" not in f.read_text(errors="ignore"):
            err(f"{rel}: no Cloudflare Web Analytics beacon")

    cat = go_pages.catalog()
    targets = go_pages.targets(cat)
    for f in go_pages.site_files():
        rel = str(f.relative_to(REPO))
        txt = f.read_text(errors="ignore")
        if "abacus.jasoncameron.dev" in txt:
            err(f"{rel}: calls the abacus visit counter (the beacon is the site's only counter)")
        for m in go_pages.SHOP_HREF.finditer(txt):
            err(f"{rel}: Shopify link {m.group(2)} not through /go/ (run _build/go_pages.py)")
        for path in re.findall(r"(?<![\w.])/go/[a-z0-9-][a-z0-9/-]*/(?=[\"'\\`])", txt):
            if path not in targets:
                err(f"{rel}: {path} is not a /go/ page for a product in _build/shopify_catalog.json")
        for tag in re.findall(r"<[^>]*\bdata-handle=[^>]*>", txt):
            handle = re.search(r'data-handle="([^"]*)"', tag).group(1)
            variant = re.search(r'data-variant="([^"]*)"', tag)
            product = go_pages.products(cat).get(handle)
            if product is None:
                err(f"{rel}: data-handle {handle} is not in _build/shopify_catalog.json")
            elif variant and variant.group(1) != product["variant_id"]:
                err(f"{rel}: data-variant {variant.group(1)} is not {handle}'s variant {product['variant_id']}")

    built = {"/" + str(p.parent.relative_to(REPO)) + "/": p for p in (REPO / "go").rglob("index.html")}
    for path in sorted(targets.keys() - built.keys()):
        err(f"missing {path} (run _build/go_pages.py)")
    for path, page in sorted(built.items()):
        if path not in targets:
            err(f"{path} names no product in _build/shopify_catalog.json")
            continue
        title, url = targets[path]
        if page.read_text() != go_pages.page_html(title, url, True):
            err(f"{path} does not redirect to {url} as go_pages.py writes it")
    return len(built)


def main():
    dm_path = REPO / "_build" / "demo_manifest.json"
    if not dm_path.exists():
        err("Missing _build/demo_manifest.json")
        sys.exit(1)
    dm = json.loads(dm_path.read_text())

    # 1. Verify all 31 plugins in demo_manifest.json + audio/demos files
    plug_dirs = sorted(p.name for p in (REPO / "plugins").iterdir() if p.is_dir())
    if len(plug_dirs) != 31:
        err(f"Expected 31 plugin dirs, found {len(plug_dirs)}")

    for slug in plug_dirs:
        if slug not in dm["plugins"]:
            err(f"Missing {slug} in demo_manifest.json")
            continue
        pd = dm["plugins"][slug]
        wet_demos = [d for d in pd["demos"] if d["label"] != "DRY"]
        if not wet_demos:
            err(f"{slug}: 0 wet demos")
        for d in pd["demos"]:
            f = REPO / "audio" / "demos" / d["file"]
            if not f.exists() or f.stat().st_size < 1000:
                err(f"{slug}: missing or tiny demo file {f}")
            lufs_floor = -17.5 if slug in ("splinter", "alnico") else -16.0
            if not (lufs_floor <= d["lufs"] <= -12.0):
                err(f"{slug}/{d['label']}: LUFS {d['lufs']} out of range")
            if d["tp_db"] > -0.5:
                err(f"{slug}/{d['label']}: TP {d['tp_db']} > -0.5 dBTP")
            if len(d.get("waveform", [])) != 48:
                err(f"{slug}/{d['label']}: waveform length != 48")

        # Verify PDP HTML
        pdp = REPO / "plugins" / slug / "index.html"
        txt = pdp.read_text()
        if "<h2>Hear it</h2>" not in txt:
            err(f"plugins/{slug}/index.html: missing Hear it section")
        if "hear-wf" not in txt:
            err(f"plugins/{slug}/index.html: missing hear-wf waveform bars")
        if not (REPO / "img" / "plugins" / f"{slug}.webp").exists():
            err(f"missing img/plugins/{slug}.webp")
        if not (REPO / "img" / "plugins" / f"{slug}-card.webp").exists():
            err(f"missing img/plugins/{slug}-card.webp")
        if f"https://bitdepth.audio/img/plugins/{slug}.webp" not in txt:
            err(f"plugins/{slug}/index.html: og:image not pointing to plugin webp")
        m_desc = re.search(r'<meta name="description" content="([^"]*)"', txt)
        if not m_desc or len(m_desc.group(1)) > 165:
            err(f"plugins/{slug}/index.html: description len={len(m_desc.group(1)) if m_desc else 0} > 165")

    # 2. Verify signature pack previews
    for item in dm.get("signature_pack", []):
        p = REPO / "samples" / "preview" / f"{item['slug']}.mp3"
        if not p.exists() or p.stat().st_size < 1000:
            err(f"Missing signature preview {p}")

    # 3. Verify SEO meta description lengths on key pages
    for rel in ["index.html", "nam/index.html", "how-it-works/index.html", "samples/index.html"]:
        txt = (REPO / rel).read_text()
        m_desc = re.search(r'<meta name="description" content="([^"]*)"', txt)
        if not m_desc or len(m_desc.group(1)) > 165:
            err(f"{rel}: description len={len(m_desc.group(1)) if m_desc else 0} > 165")

    # 4. Verify all internal links/assets, sitemap, and zero leaks across HTML
    html_files = sorted(
        p for p in REPO.rglob("*.html")
        if not any(part.startswith(".") or part.startswith("_") for part in p.relative_to(REPO).parts)
    )
    for f in html_files:
        txt = f.read_text(errors="ignore")
        rel = str(f.relative_to(REPO))
        no_script = re.sub(r"<script\b[^>]*>.*?</script>", "", txt, flags=re.S | re.I)
        if 'href=\\"' in no_script or 'src=\\"' in no_script:
            err(f"{rel}: escaped quote in HTML href/src attribute")
        for m in re.finditer(r'(?:href|src)="([^"]+)"', no_script):
            url = m.group(1).strip()
            if not url or url.startswith(("#", "mailto:", "javascript:", "data:", "//")):
                continue
            if url.startswith(("http://", "https://")):
                if any(bad in url.lower() for bad in ["gumroad", "myshopify", "stave-dsp", "xp-hidspkzw"]):
                    err(f"{rel}: leaked stale URL {url}")
                continue
            clean = url.split("#", 1)[0].split("?", 1)[0]
            if not clean:
                continue
            target = (REPO / clean.lstrip("/")) if clean.startswith("/") else (f.parent / clean)
            target = target.resolve()
            ok = target.is_file() or (target.is_dir() and (target / "index.html").is_file())
            if not ok:
                err(f"{rel}: broken internal link/asset {url}")

    # A sale banner is only ever whole: hidden in the markup, shown by the end-date guard.
    for f in html_files:
        txt = f.read_text(errors="ignore")
        rel = f.relative_to(REPO).as_posix()
        if "sale-banner" not in txt:
            continue
        m = re.search(r"<!-- sale-banner:start -->(.*?)<!-- sale-banner:end -->", txt, re.S)
        if not m:
            err(f"{rel}: sale banner without its start/end markers")
            continue
        block = m.group(1)
        if not re.search(r'<div id="sale-banner" hidden[ >]', block):
            err(f"{rel}: sale banner is not hidden by default")
        if not re.search(r'if\(Date\.now\(\)<Date\.parse\("\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ"\)\)document\.getElementById\("sale-banner"\)\.hidden=false;', block):
            err(f"{rel}: sale banner without its end-date guard")
        if txt.count("sale-banner:start") != 1 or "sale-banner" in txt.replace(m.group(0), ""):
            err(f"{rel}: sale banner outside its one marked block")
        if rel.startswith(("dashboard/", "holiday/")):
            err(f"{rel}: sale banner on a page that must not have one")

    # Sitemap completeness (excluding noindex pages)
    disk_urls = set()
    for p in REPO.rglob("index.html"):
        r = p.relative_to(REPO)
        if any(part.startswith(".") or part.startswith("_") for part in r.parts):
            continue
        if 'name="robots" content="noindex' in p.read_text(errors="ignore"):
            continue
        disk_urls.add("https://bitdepth.audio/" + ("" if str(r) == "index.html" else str(r.parent) + "/"))
    sm_urls = set(re.findall(r"<loc>([^<]+)</loc>", (REPO / "sitemap.xml").read_text()))
    if disk_urls != sm_urls:
        err(f"Sitemap mismatch: missing={sorted(disk_urls - sm_urls)}, extra={sorted(sm_urls - disk_urls)}")

    go_count = check_funnel(html_files)

    # Ensure zero hardcoded .gemini scratch paths in _build scripts
    for py in sorted((REPO / "_build").glob("*.py")) + sorted((REPO / "_build").glob("*.sh")):
        if py.name == "verify_site.py":
            continue
        if ".gemini" in py.read_text():
            err(f"{py.name}: still contains hardcoded .gemini scratch path")

    # Claims the facts don't support: no build is shown notarized yet (stave
    # Buyer trust 2/7's audit), and Bloom is already GPLv3 on GitHub.
    unsupported = re.compile(r"notari[sz]|prepar\w* for GPLv3 release", re.I)
    public = [p for p in REPO.rglob("*") if p.is_file() and p.suffix in (".html", ".txt", ".md", ".xml", ".json")
              and not any(part.startswith((".", "_")) for part in p.relative_to(REPO).parts)]
    for p in public + sorted((REPO / "_build").glob("*.py")):
        if p.name == "verify_site.py":
            continue
        # trust_pages.py's regions say "coming" for what isn't done; it checks those itself.
        text = re.sub(r"<!-- (trust|verify):(?:start|page) -->.*?<!-- \1:(?:end|page-end) -->", "",
                      p.read_text(errors="ignore"), flags=re.S)
        m = unsupported.search(text)
        if m:
            err(f"{p.relative_to(REPO)}: unsupported claim {m.group(0)!r}")

    # The trust pages, blocks and plugin verification leads are what the facts say (trust_pages.py).
    sys.path.insert(0, str(REPO / "_build"))
    import trust_pages
    try:
        for rel in trust_pages.stale():
            err(f"{rel}: trust content differs from _build/site_facts.json (run _build/trust_pages.py)")
    except SystemExit as refused:
        err(f"trust_pages.py: {refused}")
    for rel in ["trust/index.html", "changelog/index.html", "roadmap/index.html"]:
        if not (REPO / rel).exists():
            err(f"missing {rel} (run _build/trust_pages.py)")

    # /compatibility/ and its links are what stave's recorded host passes say (compat_pages.py).
    import compat_pages
    try:
        for rel in compat_pages.stale():
            err(f"{rel}: compatibility content differs from _build/compat.json (run _build/compat_pages.py)")
    except SystemExit as refused:
        err(f"compat_pages.py: {refused}")
    if not (REPO / "compatibility" / "index.html").exists():
        err("missing compatibility/index.html (run _build/compat_pages.py)")

    if ERRORS:
        print(f"\nVerification FAILED with {len(ERRORS)} error(s).")
        sys.exit(1)
    print(
        f"Verification PASSED: {len(plug_dirs)} plugins, "
        f"{sum(len(v['demos']) for v in dm['plugins'].values())} vetted demos, "
        f"{len(dm.get('signature_pack', []))} signature WAVs, "
        f"{len(dm.get('session_highlights', []))} session highlights, "
        f"{len(html_files)} HTML files, {go_count} /go/ pages, 0 broken links, 0 leaks."
    )


if __name__ == "__main__":
    main()
