"""Prepare plugin visuals and demos for the site.

    python3 _build/prep_media.py FACES_DIR LISTEN_DIR

FACES_DIR holds <slug>.png renders of each plugin's face at 2x (the faceshots
tool renders them headlessly from stave-plugins); LISTEN_DIR is stave-plugins'
build/listen (<slug>-<preset>.wav from each plugin's listen bench, synthesized
material only). Writes img/plugins/<slug>.webp (+ -card.webp), audio/plugins/
<slug>-<preset>.m4a under public/, and updates each plugin's media and demos in
src/data/plugins.json, which the Astro plugin pages read.
"""
import colorsys, json, pathlib, subprocess, sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
FACES, LISTEN = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
IMG, AUD = ROOT / "public" / "img" / "plugins", ROOT / "public" / "audio" / "plugins"
IMG.mkdir(parents=True, exist_ok=True)
AUD.mkdir(parents=True, exist_ok=True)
# Demos per plugin: only benches built from synthesized material, a few presets each.
DEMOS = {"lucid": 4, "lodestone": 4, "undertow": 4, "worldline": 5, "aeolian": 4, "engram": 4,
         "heirloom": 4, "revenant": 4, "ribbon": 4, "saga": 4}
# Each face's accent, picked by eye from its panel (accent() is the fallback for a new plugin).
ACCENTS = {"aeolian": "#3fb8a8", "anvil": "#37e3cf", "ballast": "#c8564e", "chime": "#e8cf9a", "contour": "#5b86ff",
           "dynamo": "#a3b48c", "eddy": "#e0a632", "engram": "#8b7bff", "forge": "#c98b5a", "halo": "#f0d79a",
           "heirloom": "#f08a4b", "lodestone": "#37e3cf", "lucid": "#37e3cf", "meridian": "#7d8bff",
           "multiband-comp": "#37e3cf", "opal": "#9a7bd8", "replica": "#37e3cf", "revenant": "#7aa3c8",
           "ribbon": "#d0524f", "saga": "#c49a8a", "shiver": "#37e3cf", "smear": "#c25aa8", "tolex": "#d8b35a",
           "undertow": "#37e3cf", "vault": "#9b6bd6", "worldline": "#f0a640"}
MAX_W = 2080  # 1040 css px at 2x


def accent(im):
    """The face's dominant panel colour, lifted so it can glow on the dark ground."""
    small = im.convert("RGB").resize((96, 96))
    counts = {}
    for c in small.get_flattened_data() if hasattr(small, "get_flattened_data") else small.getdata():
        q = tuple(v // 16 * 16 + 8 for v in c)
        h, l, s_ = colorsys.rgb_to_hls(*(v / 255 for v in q))
        if 0.12 < l < 0.92:
            counts[q] = counts.get(q, 0) + 1
    if not counts:
        return "#37e3cf"
    c = max(counts, key=counts.get)
    h, l, s_ = colorsys.rgb_to_hls(*(v / 255 for v in c))
    if s_ < 0.2:  # a grey or black face: the brand's teal
        return "#37e3cf"
    r, g, b = colorsys.hls_to_rgb(h, min(max(l, 0.55), 0.68), min(max(s_, 0.5), 0.85))
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))


def key(text):
    return "".join(ch for ch in text.lower() if ch.isalnum())


def preset_names(slug):
    """The factory presets' display names, keyed the way the bench names its files."""
    import re
    src = LISTEN.parent.parent / "plugins" / slug / "src" / "presets.rs"
    if not src.exists():
        return {}
    return {key(n): n for n in re.findall(r'"([^"\\]{2,40})"', src.read_text())}


media = {}
for png in sorted(FACES.glob("*.png")):
    slug = png.stem
    im = Image.open(png).convert("RGBA")
    if im.width > MAX_W:
        im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
    im.save(IMG / f"{slug}.webp", "WEBP", quality=88, method=6)
    card = im.copy()
    card.thumbnail((640, 400), Image.LANCZOS)
    card.save(IMG / f"{slug}-card.webp", "WEBP", quality=86, method=6)
    media[slug] = {"w": im.width // 2, "h": im.height // 2, "cw": card.width // 2, "ch": card.height // 2,
                   "accent": ACCENTS.get(slug) or accent(im)}

for slug, n in DEMOS.items():
    if slug not in media:
        continue
    wavs = sorted(LISTEN.glob(f"{slug}-*.wav"))
    names = preset_names(slug)
    wavs = [w for w in wavs if not w.stem.endswith("-init")]
    dry = [w for w in wavs if w.stem == f"{slug}-dry"]
    rest = [w for w in wavs if w.stem != f"{slug}-dry"][:n]
    if not rest:
        continue
    demos = []
    for w in rest + dry:
        out = AUD / f"{w.stem}.m4a"
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "160000", str(w), str(out)], check=True)
        stem = w.stem[len(slug) + 1:]
        label = "DRY" if w in dry else names.get(key(stem)) or stem.replace("_", " ").title()
        demos.append({"file": out.name, "label": label})
    # Dry first, so the comparison starts from the source.
    media[slug]["demos"] = demos[-1:] + demos[:-1] if dry else demos

data_file = ROOT / "src" / "data" / "plugins.json"
plugins = json.loads(data_file.read_text())
for p in plugins:
    m = media.get(p["slug"])
    if not m:
        continue
    p["media"] = {"accent": m["accent"], "w": m["w"], "h": m["h"], "cardW": m["cw"], "cardH": m["ch"]}
    if m.get("demos"):
        p["hear"] = {"kind": "presets", "items": [{"label": d["label"], "src": f"/audio/plugins/{d['file']}"} for d in m["demos"]]}
data_file.write_text(json.dumps(plugins, indent=2, ensure_ascii=False) + "\n")
print(f"{len(media)} faces, {sum(1 for m in media.values() if 'demos' in m)} with demos")
