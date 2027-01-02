#!/usr/bin/env python3
"""Writes the pages that answer buying worries, from data only (Buyer trust 7/7).

- /trust/, /changelog/ and /roadmap/, whole pages on the site's shell;
- the "Why it's safe to buy" block on the home page, /bloom/ and /plugins/;
- the "How it's verified" lead on every plugin page;
- the trust section of llms.txt and llms-full.txt.

Inputs: `_build/site_facts.json`, written by stave's scripts/site-facts.py
(every claim checked against its source and linked to it at a commit), the
demo loudness in `_build/demo_manifest.json`, and owner-approved wording in
`_build/approved/`. An approved file that doesn't exist shows nothing.

What this writes sits between `<!-- trust:… -->` markers; a second run
changes nothing. `--check` writes nothing and lists what is stale, and
verify_site.py fails the build on it, so no one edits these by hand.

    python3 _build/trust_pages.py [--check]
"""
import html
import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
BUILD = REPO / "_build"
SITE = "https://bitdepth.audio"
E = html.escape

GROUPS = [
    ("work", "Your work is safe"),
    ("own", "You own it"),
    ("vanish", "It won't vanish"),
    ("setup", "It works with your setup"),
    ("signed", "Is it signed?"),
]
VANISH = "If Bitdepth stops, you keep everything and the code stays public."
BLOCK_PAGES = {  # page: the line the block goes in front of, the first time
    "index.html": '<section class="why" id="why"',
    "bloom/index.html": '  <section class="buy"',
    "plugins/index.html": '  <section class="buy"',
}
STYLE = """<style>
.trust-why { margin: 2.2rem 0; }
.trust-why .tw-grid { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; }
.trust-why .tw-grid > li { margin: 0; padding: 16px; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; font-size: 14.5px; line-height: 1.5; }
.trust-why h3 { margin: 0 0 8px; font-size: 16px; }
.trust-why ul.tw-claims { margin: 0; padding-left: 18px; }
.tw-src { font: 500 11px/1.4 var(--mono); color: var(--dim); }
.tw-tag { font: 600 10.5px/1 var(--mono); letter-spacing: .05em; text-transform: uppercase; padding: 2px 6px; border-radius: 4px; border: 1px solid var(--line); color: var(--dim); white-space: nowrap; }
.tw-tag.coming { color: #ffb547; border-color: #ffb54766; }
.tw-tag.gap { color: #ff8a7a; border-color: #ff8a7a66; }
.verify-lead { margin: 1rem 0 1.4rem; padding: 14px 16px; border: 1px solid var(--line); border-left: 3px solid var(--teal); border-radius: 8px; background: var(--panel); font-size: 14.5px; line-height: 1.5; }
.verify-lead h2 { margin: 0 0 6px; font-size: 16px; }
.verify-lead ul { margin: 0; padding-left: 18px; }
</style>"""


def load():
    facts = json.loads((BUILD / "site_facts.json").read_text())
    approved = {}
    for f in sorted((BUILD / "approved").glob("*.json")):
        approved.update({k: v for k, v in json.loads(f.read_text()).items() if not k.startswith("_")})
    demos = json.loads((BUILD / "demo_manifest.json").read_text())["plugins"]
    return facts, approved, demos


def problems(facts):
    """What makes the facts unfit to publish."""
    out = []
    for c in facts["claims"]:
        if c["status"] in ("shipped", "caveat") and not c["evidence"]:
            out.append(f"claim {c['id']}: {c['status']} with no evidence")
        if c["status"] == "coming" and not c.get("series"):
            out.append(f"claim {c['id']}: coming with no roadmap item")
    for c in facts["claims"] + facts["formats"]:
        for e in c["evidence"]:
            if not e["url"].startswith("https://github.com/bitdepth-audio/"):
                out.append(f"{c['id']}: evidence outside the public repositories: {e['url']}")
    if "roadmap" not in facts:
        out.append("site_facts.json has no roadmap (run site-facts.py with --board)")
    return out


def sources(evidence):
    return " · ".join(f'<a href="{E(e["url"])}">{E(e["label"])}</a>' for e in evidence)


def tag(status, series=None):
    if status == "coming":
        return f' <a class="tw-tag coming" href="/roadmap/#buyer-trust-{series}">Coming</a>'
    if status == "caveat":
        return ' <span class="tw-tag gap">Not yet</span>'
    return ""


def source(url, label="source"):
    """The short link after a claim in a block."""
    return f' <a class="tw-src" href="{E(url)}">{label}</a>'


def claim_li(c, detail):
    if detail:
        src = f'<br><span class="tw-src">Evidence: {sources(c["evidence"])}</span>' if c["evidence"] else ""
    else:
        src = source(c["evidence"][0]["url"]) if c["evidence"] else ""
    return f'<li>{E(c["text"])}{tag(c["status"], c.get("series"))}{src}</li>'


def group_items(facts, approved, key, detail):
    """One group's lines: the claims, plus approved wording for "You own it"."""
    items = []
    if key == "own":
        lic, ref = approved.get("licence"), approved.get("refund")
        if lic:
            src = (f'<br><span class="tw-src">From the <a href="{E(lic["source"])}">Terms of Service</a></span>' if detail
                   else source(lic["source"], "terms"))
            items.append(f'<li>“{E(lic["text"])}” {E(lic.get("also", ""))}{src}</li>')
        if ref:
            src = (f'<br><span class="tw-src">From the <a href="{E(ref["source"])}">refund policy</a></span>' if detail
                   else source(ref["source"], "policy"))
            items.append(f'<li><b>{E(ref["title"])}</b> “{E(ref["text"])}”{src}</li>')
    if key == "vanish":
        items.append(f"<li><b>{E(VANISH)}</b>{'' if detail else source('/trust/#vanish', 'why')}</li>")
    items += [claim_li(c, detail) for c in facts["claims"] if c["group"] == key]
    if key == "setup":
        shipped = [f for f in facts["formats"] if f["status"] == "shipped"]
        coming = [f for f in facts["formats"] if f["status"] == "coming"]
        if detail:
            items += [f'<li>{E(f["name"])}<br><span class="tw-src">Evidence: {sources(f["evidence"])}</span></li>' for f in shipped]
            items += [f'<li>{E(f["name"])}{tag("coming", f["series"])}</li>' for f in coming]
        else:
            items.append("<li>" + "; ".join(E(f["name"]) for f in shipped) + "." + source("/trust/#setup", "sources") + "</li>")
            if coming:
                items.append("<li>" + "; ".join(E(f["name"]) + tag("coming", f["series"]) for f in coming) + "</li>")
    return items


def why_block(facts, approved):
    cards = []
    for key, title in GROUPS:
        items = group_items(facts, approved, key, detail=False)
        cards.append(f'<li><h3>{E(title)}</h3><ul class="tw-claims">{"".join(items)}</ul></li>')
    return (
        "<!-- trust:start -->\n"
        '<section class="trust-why" id="safe" aria-labelledby="safe-h">\n'
        f"{STYLE}\n"
        '  <h2 id="safe-h">Why it\'s safe to buy</h2>\n'
        f'  <ul class="tw-grid">{"".join(cards)}</ul>\n'
        '  <p><a href="/trust/">Every claim with its evidence →</a> · <a href="/changelog/">Changelog</a> · <a href="/roadmap/">Roadmap</a></p>\n'
        "</section>\n"
        "<!-- trust:end -->\n"
    )


def trust_body(facts, approved):
    parts = ['  <p class="answer">What Bitdepth promises, what is still coming, and the source for each claim. '
             "This page is generated from the code and the policies, never written by hand.</p>"]
    for key, title in GROUPS:
        parts.append(f'  <h2 id="{key}">{E(title)}</h2>')
        parts.append('  <ul class="tw-claims">' + "".join(group_items(facts, approved, key, detail=True)) + "</ul>")
    g = facts["generated"]
    parts.append("  <h2>How this page is made</h2>")
    parts.append(
        "  <p>stave's <code>scripts/site-facts.py</code> reads each claim from its source and refuses to call anything "
        "shipped that the code, the docs or an audit doesn't show. Facts from "
        f'<a href="https://github.com/bitdepth-audio/stave/tree/{E(g["stave"])}">stave {E(g["stave"][:8])}</a> and '
        f'<a href="https://github.com/bitdepth-audio/stave-plugins/tree/{E(g["stave_plugins"])}">stave-plugins {E(g["stave_plugins"][:8])}</a>. '
        'See also the <a href="/changelog/">changelog</a> and the <a href="/roadmap/">roadmap</a>.</p>'
    )
    return "\n".join(parts)


def inline(text):
    """A release note's text: `code`, and commit hashes in parentheses as links."""
    out = []
    for i, piece in enumerate(text.split("`")):
        if i % 2:
            out.append(f"<code>{E(piece)}</code>")
        else:
            out.append(re.sub(r"(?<=[(, ])([0-9a-f]{8})(?=[),])",
                              lambda m: f'<a href="https://github.com/bitdepth-audio/stave/commit/{m[1]}">{m[1]}</a>', E(piece)))
    return "".join(out)


def changelog_body(facts):
    parts = ['  <p class="answer">Every change to Bloom and to the stave framework under the plugins, newest first. '
             'Generated from the release notes in <a href="https://github.com/bitdepth-audio/stave/tree/main/releases">stave/releases</a>.</p>']
    for r in facts["changelog"]:
        anchor = r["file"].removesuffix(".md")
        when = f' <span class="tw-src">{E(r["date"])}</span>' if r["date"] else ""
        parts.append(f'  <h2 id="{E(anchor)}">{E(r["title"])}{when}</h2>')
        items = []
        def flush():
            if items:
                parts.append("  <ul>" + "".join(items) + "</ul>")
                items.clear()
        for b in r["blocks"]:
            if b["type"] == "item":
                items.append(f"<li>{inline(b['text'])}</li>")
                continue
            flush()
            if b["type"] == "date":
                parts.append(f"  <h3>{E(b['text'])}</h3>")
            else:
                parts.append(f"  <p>{inline(b['text'])}</p>")
        flush()
        parts.append(f'  <p class="tw-src"><a href="{E(r["url"])}">Source: releases/{E(r["file"])}</a></p>')
    return "\n".join(parts)


def sentence(text):
    """Capitalised, unless it starts with a name like bitdepth.audio."""
    first = text.split(" ", 1)[0]
    return text if "." in first.rstrip(".") else text[:1].upper() + text[1:]


def roadmap_body(facts):
    r = facts["roadmap"]
    parts = [f'  <p class="answer">What is being built so buying from Bitdepth is safe, and where each piece stands. '
             f"Generated from the open work threads of the “{E(r['series'])}” series (snapshot {E(r['snapshot'])}).</p>",
             '  <ul class="tw-claims">']
    for i in r["items"]:
        parts.append(f'    <li id="buyer-trust-{i["n"]}"><b>{i["n"]}/{i["of"]}</b> {E(sentence(i["outcome"]))} '
                     f'<span class="tw-tag{" coming" if i["state"] != "done" else ""}">{E(i["state"])}</span></li>')
    parts.append("  </ul>")
    parts.append('  <p>Shipped work moves to the <a href="/changelog/">changelog</a>, and its claim on the '
                 '<a href="/trust/">trust page</a> turns from “coming” to a claim with its evidence.</p>')
    return "\n".join(parts)


def verify_lead(slug, name, v, gate, demos):
    items = []
    if v.get("conformance"):
        items.append(
            "Before every change lands, it passes stave's plugin suite: host validation through its VST3 entry points, "
            "no allocation while every parameter moves, and the host-behaviour checks "
            f'(<a href="{E(v["conformance"])}">tests/checks.rs</a>, run by <a href="{E(gate["url"])}">the landing gate</a>).')
    if v.get("tests"):
        items.append(f'{v["tests"]} tests of its own (<a href="{E(v["tests_url"])}">{", ".join(E(f) for f in v["test_files"])}</a>).')
    for m in v.get("models", []):
        items.append(f'{E(m["name"])}: “{inline(m["quote"])}” (<a href="{E(m["url"])}">DSP.md {E(m["ledger"])}</a>).')
    d = demos.get(slug)
    if d:
        dry = [x for x in d["demos"] if x["label"] == "DRY"]
        wet = [x["lufs"] for x in d["demos"] if x["label"] != "DRY"]
        peak = max(x["tp_db"] for x in d["demos"])
        level = f'dry {dry[0]["lufs"]:.1f} LUFS, ' if dry else ""
        items.append(f"The dry and wet demos below are loudness-matched: {level}wet {min(wet):.1f} to {max(wet):.1f} LUFS, "
                     f"true peak at most {peak:.1f} dBTP.")
    return (
        "<!-- verify:start -->\n"
        f'<section class="verify-lead" aria-label="How {E(name)} is verified">\n'
        f"{STYLE}\n"
        f"  <h2>How {E(name)} is verified</h2>\n"
        f'  <ul>{"".join(f"<li>{i}</li>" for i in items)}</ul>\n'
        "</section>\n"
        "<!-- verify:end -->\n"
    )


def llms_section(facts, approved):
    lines = ["<!-- trust:start -->", "## Why it's safe to buy", "",
             "Generated from the code and the store's policies; full evidence at https://bitdepth.audio/trust/ "
             "(changelog https://bitdepth.audio/changelog/, roadmap https://bitdepth.audio/roadmap/).", ""]
    lic, ref = approved.get("licence"), approved.get("refund")
    if lic:
        lines.append(f'- Licence: "{lic["text"]}" {lic.get("also", "")} ({lic["source"]})')
    if ref:
        lines.append(f'- Refunds: {ref["title"]} "{ref["text"]}" ({ref["source"]})')
    lines.append(f"- {VANISH}")
    for c in facts["claims"]:
        state = {"coming": " (coming, not shipped yet)", "caveat": " (known gap)"}.get(c["status"], "")
        src = f' ({c["evidence"][0]["url"]})' if c["evidence"] else ""
        lines.append(f"- {c['text']}{state}{src}")
    for f in facts["formats"]:
        lines.append(f"- {f['name']}: {'shipped' if f['status'] == 'shipped' else 'coming, not shipped yet'}")
    lines += ["<!-- trust:end -->"]
    return "\n".join(lines) + "\n"


def page_from_shell(slug, title, desc, crumb, h1, h1em, body, marker="trust", style=STYLE):
    """A one-level page on the site's shell (support/'s head, header and footer), between
    `<!-- MARKER:page -->` markers."""
    shell = (REPO / "support" / "index.html").read_text()
    url = f"{SITE}/{slug}/"
    head = {"title": title, "description": desc, "url": url}
    ld = json.dumps({"@context": "https://schema.org", "@graph": [
        {"@type": "WebPage", "@id": url, "url": url, "name": title, "description": desc,
         "isPartOf": {"@id": f"{SITE}/#website"}, "about": {"@id": f"{SITE}/#bloom"}, "inLanguage": "en"},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Bloom", "item": f"{SITE}/"},
            {"@type": "ListItem", "position": 2, "name": crumb, "item": url}]}]}, indent=1, ensure_ascii=False)
    out = re.sub(r"<title>.*?</title>", f"<title>{E(head['title'])}</title>", shell, count=1)
    for attr in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
        out = re.sub(rf'<meta {attr} content="[^"]*">', f'<meta {attr} content="{E(desc)}">', out, count=1)
    for attr in ('property="og:title"', 'name="twitter:title"'):
        out = re.sub(rf'<meta {attr} content="[^"]*">', f'<meta {attr} content="{E(title)}">', out, count=1)
    out = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', out, count=1)
    out = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}">', out, count=1)
    out = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda _: f'<script type="application/ld+json">\n{ld}\n</script>', out, count=1, flags=re.S)
    main = (f'<!-- {marker}:page -->\n  <p class="crumbs"><a href="../">Bloom</a> / {E(crumb)}</p>\n'
            f"  <h1>{E(h1)} <em>{E(h1em)}</em></h1>\n{style}\n{body}\n<!-- {marker}:page-end -->\n")
    out, n = re.subn(r'  <p class="crumbs">.*?(?=  <section class="buy")', lambda _: main, out, count=1, flags=re.S)
    if n != 1:
        raise SystemExit("support/index.html: no crumbs-to-buy region to build a page from")
    return out


def between(text, start, end):
    m = re.search(re.escape(start) + r".*?" + re.escape(end) + r"\n?", text, re.S)
    return m.group(0) if m else None


def place(text, block, start, end, anchor, where):
    """`text` with `block` between its markers, or in front of `anchor` the first time."""
    old = between(text, start, end)
    if old is not None:
        return text.replace(old, block, 1)
    if anchor not in text:
        raise SystemExit(f"{where}: no {anchor!r} to put the block in front of")
    return text.replace(anchor, block + anchor, 1)


def outputs():
    """Every file this writes, and its new text."""
    facts, approved, demos = load()
    bad = problems(facts)
    if bad:
        raise SystemExit("site_facts.json: " + "; ".join(bad))
    files = {}
    pages = [
        ("trust", "Why it's safe to buy Bitdepth | Bitdepth Audio",
         "Crash recovery, perpetual licences, a 30-day refund, open source code and the true signing status, each with its evidence.",
         "Trust", "Why it's safe", "to buy", trust_body(facts, approved)),
        ("changelog", "Changelog: Bloom and stave | Bitdepth Audio",
         "Every change to Bloom DAW and the stave plugin framework, newest first, generated from the release notes.",
         "Changelog", "Changelog", "Bloom and stave", changelog_body(facts)),
        ("roadmap", "Roadmap: what's coming | Bitdepth Audio",
         "What is being built so buying from Bitdepth is safe (signing, DAW compatibility, project and preset interchange), and where each stands.",
         "Roadmap", "Roadmap", "what's coming", roadmap_body(facts)),
    ]
    for slug, *rest in pages:
        files[f"{slug}/index.html"] = page_from_shell(slug, *rest)
    block = why_block(facts, approved)
    for rel, anchor in BLOCK_PAGES.items():
        files[rel] = place((REPO / rel).read_text(), block, "<!-- trust:start -->", "<!-- trust:end -->", anchor, rel)
    for slug, v in facts["verification"].items():
        rel = f"plugins/{slug}/index.html"
        p = REPO / rel
        if not p.exists():
            continue
        text = p.read_text()
        h1 = re.search(r"  <h1>(.*?) <em>.*?</h1>\n", text)
        if not h1:
            raise SystemExit(f"{rel}: no <h1> to lead with the verification")
        lead = verify_lead(slug, html.unescape(h1.group(1)), v, facts["plugin_gate"], demos)
        old = between(text, "<!-- verify:start -->", "<!-- verify:end -->")
        files[rel] = text.replace(old, lead, 1) if old else text.replace(h1.group(0), h1.group(0) + lead, 1)
    section = llms_section(facts, approved)
    for rel in ("llms.txt", "llms-full.txt"):
        text = (REPO / rel).read_text()
        old = between(text, "<!-- trust:start -->", "<!-- trust:end -->")
        files[rel] = text.replace(old, section, 1) if old else text.rstrip("\n") + "\n\n" + section
    sitemap = (REPO / "sitemap.xml").read_text()
    for slug, *_ in pages:
        loc = f"  <url><loc>{SITE}/{slug}/</loc></url>\n"
        if loc not in sitemap:
            sitemap = sitemap.replace("</urlset>", loc + "</urlset>", 1)
    files["sitemap.xml"] = sitemap
    return files


def regions(text):
    """The parts of a file this script owns."""
    return [m.group(0) for m in re.finditer(r"<!-- (trust|verify):(?:start|page) -->.*?<!-- \1:(?:end|page-end) -->", text, re.S)]


def stale():
    """Files whose generated parts differ from what the data says (for verify_site.py)."""
    out = []
    for rel, text in outputs().items():
        p = REPO / rel
        current = p.read_text() if p.exists() else ""
        if rel == "sitemap.xml":
            continue  # verify_site.py checks the sitemap against the pages on disk
        if regions(current) != regions(text):
            out.append(rel)
    return out


def main():
    if "--check" in sys.argv[1:]:
        bad = stale()
        for rel in bad:
            print(f"stale: {rel} (run _build/trust_pages.py)")
        sys.exit(1 if bad else 0)
    changed = 0
    for rel, text in outputs().items():
        p = REPO / rel
        if not p.exists() or p.read_text() != text:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(text)
            changed += 1
    print(f"Trust pages: {changed} file(s) written")


if __name__ == "__main__":
    main()
