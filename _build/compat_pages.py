#!/usr/bin/env python3
"""Writes /compatibility/ from the recorded host passes (Buyer trust 1/7).

- /compatibility/, a whole page on the site's shell: every plugin × host × OS,
  each format's cell linked to the result that decided it;
- a "Compatibility" link on every plugin page, under "How it's verified", and
  on /bloom/.

Input: `_build/compat.json`, a snapshot of stave's compat/ (the host-pass
pipeline's results, nothing typed by hand) at the commit that last changed
it. Take a new one from a stave checkout with `--sync ../stave`. A host and
OS with no recorded cell says "untested" with the reason, never a pass.

What this writes sits between `<!-- compat:… -->` markers; a second run
changes nothing. `--check` writes nothing and lists what is stale, and
verify_site.py fails the build on it.

    python3 _build/compat_pages.py [--sync STAVE] [--check]
"""
import html
import json
import pathlib
import re
import subprocess
import sys

from trust_pages import REPO, BUILD, SITE, between, page_from_shell, place

E = html.escape
STAVE_REPO = "https://github.com/bitdepth-audio/stave"
SNAPSHOT = BUILD / "compat.json"

HOSTS = {"reaper": "REAPER", "bloom": "Bloom", "live": "Ableton Live", "logic": "Logic Pro",
         "bitwig": "Bitwig Studio", "fl-studio": "FL Studio"}
ALWAYS = ["reaper", "bloom"]  # the hosts the matrix must cover, shown even before a cell is recorded
OSES = {"linux": "Linux", "macos": "macOS", "windows": "Windows"}
FORMATS = {"linux": ["clap", "vst3"], "macos": ["clap", "vst3", "au"], "windows": ["clap", "vst3"]}
FORMAT_NAMES = {"clap": "CLAP", "vst3": "VST3", "au": "AU"}
UNTESTED = {"macos": "not played on macOS yet", "windows": "no machine in the pipeline runs Windows yet"}
STEPS = {
    "scan": "the host finds it in its plugin scan",
    "instantiate": "it loads on a track",
    "editor": "its window opens and closes",
    "automate": "a parameter follows the host's automation",
    "state": "the project saves and reopens with the same settings",
    "bounce": "the host's offline bounce nulls against stave's own render (−90 dBFS)",
    "unload": "it comes off the track cleanly",
}
STYLE = """<style>
.compat-wrap { overflow-x: auto; margin: 1.2rem 0; }
.compat { border-collapse: collapse; font-size: 13.5px; min-width: 100%; }
.compat th, .compat td { border: 1px solid var(--line); padding: 6px 8px; text-align: left; white-space: nowrap; }
.compat thead th { background: var(--panel); font: 600 11.5px/1.3 var(--mono); }
.compat tbody th { font-weight: 600; }
.cp { font: 600 11px/1 var(--mono); padding: 2px 5px; border-radius: 4px; border: 1px solid var(--line); text-decoration: none; margin-right: 3px; }
.cp.pass { color: var(--teal); border-color: color-mix(in srgb, var(--teal) 40%, transparent); }
.cp.fail { color: #ff8a7a; border-color: #ff8a7a66; }
.cp.untested { color: var(--dim); }
</style>"""


def git(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args], text=True).strip()


def sync(stave):
    """`_build/compat.json` from a stave checkout's compat/."""
    stave = pathlib.Path(stave)
    matrix = json.loads((stave / "compat" / "matrix.json").read_text())
    cells = []
    for c in matrix["cells"]:
        result = f"results/{c['host']}/{c['os']}/{c['format']}/{c['plugin']}.json"
        cell = dict(c, file=result)
        if c["result"] == "fail":
            steps = json.loads((stave / "compat" / result).read_text())["steps"]
            cell["message"] = next(s["message"] for s in steps if s["result"] == "fail")
        elif c["result"] == "untested":
            cell["message"] = json.loads((stave / "compat" / result).read_text()).get("reason", "")
        cells.append(cell)
    commit = git(stave, "log", "-1", "--format=%H", "--", "compat")
    snap = {"stave": commit, "date": git(stave, "log", "-1", "--format=%cs", commit),
            "steps": matrix["steps"], "cells": cells}
    SNAPSHOT.write_text(json.dumps(snap, indent=1, ensure_ascii=False) + "\n")
    print(f"compat.json: {len(cells)} cells from stave {commit[:8]}")


def load():
    snap = json.loads(SNAPSHOT.read_text())
    bad = [f"{c['plugin']} {c['host']} {c['os']} {c['format']}: {c['result']} with no run"
           for c in snap["cells"] if not c.get("run")]
    bad += [f"{c['plugin']} {c['host']} {c['os']} {c['format']}: unknown result {c['result']!r}"
            for c in snap["cells"] if c["result"] not in ("pass", "fail", "untested")]
    if bad:
        raise SystemExit("compat.json: " + "; ".join(bad))
    return snap


def hosts(snap):
    seen = {c["host"] for c in snap["cells"]}
    return ALWAYS + sorted(seen - set(ALWAYS))


def index(snap):
    return {(c["plugin"], c["host"], c["os"], c["format"]): c for c in snap["cells"]}


def plugin_names():
    """slug: (name, page) for every plugin with a page on the site."""
    out = {}
    for p in sorted((REPO / "plugins").glob("*/index.html")):
        h1 = re.search(r"  <h1>(.*?) <em>", p.read_text())
        out[p.parent.name] = html.unescape(h1.group(1)) if h1 else p.parent.name
    return out


def result_url(snap, cell):
    return f"{STAVE_REPO}/blob/{snap['stave']}/compat/{cell['file']}"


def chip(snap, cell, fmt):
    name = FORMAT_NAMES[fmt]
    if cell is None:
        return f'<span class="cp untested" title="untested">{name} –</span>'
    if cell["result"] == "pass":
        return f'<a class="cp pass" href="{E(result_url(snap, cell))}" title="passed all seven steps">{name} ✓</a>'
    if cell["result"] == "fail":
        return (f'<a class="cp fail" href="{E(result_url(snap, cell))}" '
                f'title="failed at {E(cell["failed_step"])}: {E(cell["message"])}">{name} ✗ {E(cell["failed_step"])}</a>')
    return f'<a class="cp untested" href="{E(result_url(snap, cell))}" title="{E(cell["message"])}">{name} –</a>'


def table(snap, names):
    cells = index(snap)
    hs = hosts(snap)
    plugins = sorted({c["plugin"] for c in snap["cells"]})
    head1 = "".join(f'<th colspan="{len(OSES)}">{E(HOSTS.get(h, h))}</th>' for h in hs)
    head2 = "".join(f"<th>{o}</th>" for _ in hs for o in OSES.values())
    rows = []
    for p in plugins:
        label = (f'<a href="/plugins/{E(p)}/">{E(names[p])}</a>' if p in names else E(p.replace("-", " ").title()))
        tds = []
        for h in hs:
            for os in OSES:
                found = [cells.get((p, h, os, f)) for f in FORMATS[os]]
                if not any(found):
                    tds.append(f'<td><span class="cp untested" title="{E(UNTESTED.get(os, "not played yet"))}">untested</span></td>')
                else:
                    tds.append("<td>" + "".join(chip(snap, c, f) for c, f in zip(found, FORMATS[os])) + "</td>")
        rows.append(f'    <tr id="{E(p)}"><th>{label}</th>{"".join(tds)}</tr>')
    return ('  <div class="compat-wrap"><table class="compat">\n'
            f'    <thead><tr><th rowspan="2">Plugin</th>{head1}</tr><tr>{head2}</tr></thead>\n'
            "    <tbody>\n" + "\n".join(rows) + "\n    </tbody>\n  </table></div>")


def tally(cells):
    passed = sum(c["result"] == "pass" for c in cells)
    return f"{passed} of {len(cells)} pass"


def failures(cells):
    """(step, message): the cells that failed with it, in order."""
    out = {}
    for c in cells:
        if c["result"] != "pass":
            out.setdefault((c.get("failed_step") or "untested", c["message"]), []).append(c)
    return out


def host_notes(snap, h, names):
    parts = [f'  <h2 id="{E(h)}">{E(HOSTS.get(h, h))}</h2>', "  <ul>"]
    for os, osname in OSES.items():
        cells = [c for c in snap["cells"] if c["host"] == h and c["os"] == os]
        if not cells:
            parts.append(f"    <li><b>{osname}</b>: untested, {E(UNTESTED.get(os, 'not played yet'))}.</li>")
            continue
        versions = sorted({f"{c['host_version']} on {c['os_version']}" for c in cells})
        dates = sorted({c["date"] for c in cells})
        when = dates[-1] if len(dates) == 1 else f"{dates[0]} to {dates[-1]}"
        line = f"    <li><b>{osname}</b> ({E(', '.join(versions))}, recorded {E(when)}): {tally(cells)}."
        fails = failures(cells)
        if fails:
            line += "<ul>"
            for (step, msg), fc in fails.items():
                who = ", ".join(f"{E(names.get(c['plugin'], c['plugin']))} {FORMAT_NAMES[c['format']]}" for c in fc)
                if len(fc) == len(cells):
                    who = "every cell"
                line += f"<li>At <code>{E(step)}</code>, {who}: {E(msg)}</li>"
            line += "</ul>"
        parts.append(line + "</li>")
    parts.append("  </ul>")
    return "\n".join(parts)


def page_body(snap, names):
    steps = "".join(f"<li><code>{s}</code>: {E(STEPS[s])}</li>" for s in snap["steps"])
    parts = [
        '  <p class="answer">Every Bitdepth plugin, played in the DAWs buyers use by a pipeline, never by hand. '
        "A cell is a pass only when the plugin passed every step in that host; each one links the result that decided it, "
        "with its log. Where nothing has been recorded, it says untested.</p>",
        f"  <p>All hosts: {tally(snap['cells'])}. A failure names its step; hover it for the reason.</p>",
        table(snap, names),
        "  <h2>What each host is asked to do</h2>",
        f"  <ol>{steps}</ol>",
    ]
    parts += [host_notes(snap, h, names) for h in hosts(snap)]
    parts.append("  <h2>How this page is made</h2>")
    parts.append(
        "  <p>stave's host-pass pipeline plays each plugin and writes the results to "
        f'<a href="{STAVE_REPO}/tree/{E(snap["stave"])}/compat">compat/</a>, where a check refuses any result no run recorded. '
        f'This page is generated from it at <a href="{STAVE_REPO}/commit/{E(snap["stave"])}">stave {E(snap["stave"][:8])}</a> '
        f'({E(snap["date"])}). See also the <a href="/trust/">trust page</a>.</p>')
    return "\n".join(parts)


def link(cls, href, text):
    """A one-line link to the table, between markers: the numbers live on /compatibility/ only."""
    return ("<!-- compat:start -->\n"
            f'<p class="{cls}"><a href="{href}">{text}</a></p>\n'
            "<!-- compat:end -->\n")


def plugin_line(slug):
    return link("compat-line", f"/compatibility/#{E(slug)}", "Compatibility: how it did in each DAW, recorded →")


def bloom_line():
    return link("compat-line", "/compatibility/#bloom", "Compatibility: every Bitdepth plugin in Bloom and other DAWs, recorded →")


def outputs():
    """Every file this writes, and its new text."""
    snap = load()
    names = plugin_names()
    files = {"compatibility/index.html": page_from_shell(
        "compatibility", "DAW compatibility, recorded | Bitdepth Audio",
        "Every Bitdepth plugin played in REAPER and Bloom by a pipeline: scan, editor, automation, save and reopen, a nulled bounce. Each result linked.",
        "Compatibility", "Compatibility", "recorded, not claimed", page_body(snap, names),
        marker="compat", style=STYLE)}
    for slug in names:
        rel = f"plugins/{slug}/index.html"
        text = (REPO / rel).read_text()
        line = plugin_line(slug)
        old = between(text, "<!-- compat:start -->", "<!-- compat:end -->")
        if old is None and "<!-- verify:end -->\n" not in text:
            raise SystemExit(f"{rel}: no verification lead to put the compatibility line under (run trust_pages.py)")
        files[rel] = (text.replace(old, line, 1) if old is not None
                      else text.replace("<!-- verify:end -->\n", "<!-- verify:end -->\n" + line, 1))
    rel = "bloom/index.html"
    files[rel] = place((REPO / rel).read_text(), bloom_line(),
                       "<!-- compat:start -->", "<!-- compat:end -->", '  <section class="buy"', rel)
    sitemap = (REPO / "sitemap.xml").read_text()
    loc = f"  <url><loc>{SITE}/compatibility/</loc></url>\n"
    if loc not in sitemap:
        sitemap = sitemap.replace("</urlset>", loc + "</urlset>", 1)
    files["sitemap.xml"] = sitemap
    return files


def regions(text):
    """The parts of a file this script owns."""
    return re.findall(r"<!-- compat:(?:start|page) -->.*?<!-- compat:(?:end|page-end) -->", text, re.S)


def stale():
    """Files whose generated parts differ from what the data says (for verify_site.py)."""
    out = []
    for rel, text in outputs().items():
        if rel == "sitemap.xml":
            continue  # verify_site.py checks the sitemap against the pages on disk
        p = REPO / rel
        if regions(p.read_text() if p.exists() else "") != regions(text):
            out.append(rel)
    return out


def main():
    args = sys.argv[1:]
    if "--sync" in args:
        sync(args[args.index("--sync") + 1])
    if "--check" in args:
        bad = stale()
        for rel in bad:
            print(f"stale: {rel} (run _build/compat_pages.py)")
        sys.exit(1 if bad else 0)
    changed = 0
    for rel, text in outputs().items():
        p = REPO / rel
        if not p.exists() or p.read_text() != text:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(text)
            changed += 1
    print(f"Compatibility pages: {changed} file(s) written")


if __name__ == "__main__":
    main()
