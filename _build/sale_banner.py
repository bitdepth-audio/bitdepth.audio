#!/usr/bin/env python3
"""Put the HOLIDAY25 sale banner at the top of every public page, or take it off.

One shared snippet, inserted right after <body> between marker comments, so re-running
replaces it and `--remove` deletes it everywhere. The banner is `hidden` in the markup and
an inline script shows it only while Date.now() is before the end of the sale: with JS off,
or after the end, nobody sees it. It runs before anything below it is parsed, so it never
shifts the layout. No cookies, no storage, nothing from a third party.

    python3 _build/sale_banner.py           # insert or refresh
    python3 _build/sale_banner.py --remove  # after the sale
"""
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
END_ISO = "2027-01-02T06:59:00Z"  # Thu 2027-01-01 23:59 America/Denver
START = "<!-- sale-banner:start -->"
STOP = "<!-- sale-banner:end -->"
GUARD = f'Date.now()<Date.parse("{END_ISO}")'
LINK = (
    "https://shop.bitdepth.audio/discount/HOLIDAY25?redirect=%2Fcollections%2Fall"
    "&amp;utm_source=bitdepth.audio&amp;utm_medium=banner&amp;utm_campaign=holiday25"
)
SNIPPET = f"""{START}
<div id="sale-banner" hidden style="background:#f4b740;color:#120c00;text-align:center;font:600 14px/1.4 Inter,system-ui,-apple-system,sans-serif;padding:9px max(14px, env(safe-area-inset-left, 0px))"><a href="{LINK}" style="color:inherit;text-decoration:none">Holiday sale: 25% off everything. Code <strong>HOLIDAY25</strong>, ends Jan 1. <span style="text-decoration:underline;white-space:nowrap">Shop the sale →</span></a></div>
<script>if({GUARD})document.getElementById("sale-banner").hidden=false;</script>
{STOP}
"""
BLOCK = re.compile(re.escape(START) + r".*?" + re.escape(STOP) + r"\n?", re.S)
# Pages that don't get the banner: the account page, the Frostlight game and its sub-pages
# (players there are often children; the sale shows in the game's Market, behind its
# grown-up step), and anything that isn't a page people read (redirects, the OBS overlay,
# search-console proofs).
EXCLUDE_DIRS = ("dashboard", "holiday")
EXCLUDE_FILES = ("holiday/broadcast-overlay.html", "googlef6eaf3604c16050c.html")


def pages():
    """Every page, and whether it gets the banner."""
    for p in sorted(REPO.rglob("*.html")):
        rel = p.relative_to(REPO)
        if any(part.startswith((".", "_")) for part in rel.parts):
            continue
        r = rel.as_posix()
        yield p, not (r in EXCLUDE_FILES or any(r.startswith(d + "/") for d in EXCLUDE_DIRS))


def is_redirect(txt: str) -> bool:
    return 'http-equiv="refresh"' in txt


def main():
    remove = "--remove" in sys.argv[1:]
    changed = 0
    for p, public in pages():
        txt = p.read_text()
        new = BLOCK.sub("", txt)
        if public and not remove and not is_redirect(new):
            new, n = re.subn(r"(<body\b[^>]*>\n?)", lambda m: m.group(1) + SNIPPET, new, count=1)
            if n != 1:
                sys.exit(f"{p.relative_to(REPO)}: no <body> to put the sale banner after")
        if new != txt:
            p.write_text(new)
            changed += 1
    print(f"Sale banner {'removed from' if remove else 'refreshed on'} {changed} page(s)")


if __name__ == "__main__":
    main()
