#!/usr/bin/env python3
"""Write holiday/catalog.json, the Frostlight Market's snapshot of the Bitdepth shop.

Prices and variant IDs come from _build/shopify_catalog.json (the software, and in its
"holiday" section the remix kit, voluntary support and the $10 gift card) and the EXTRAS
table below (the other gift card amounts, the Frostlight items).
The game prefers the live products feed and falls back to this file; items with
"live": true never show from the snapshot alone (holiday/README.md, Frostlight Market).
holiday/shop.test.mjs fails when this file and shopify_catalog.json disagree.
"""
import csv
import html
import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OUT = REPO / "holiday" / "catalog.json"

STUDIO = {
    "bloom": ("Bloom + all 31 plugins", "Bloom, a music-making app for Mac, Windows and Linux, with all 31 Bitdepth plugins. An early access download."),
    "complete-studio": ("Complete Studio", "Bloom, Halflife and all 31 Bitdepth plugins in one download."),
    "halflife": ("Halflife", "A Mac app that stretches any sound up to 100 times longer, with tape decay."),
}
RACKS = {
    "heavy-physical-rig": "Heavy & Physical Guitar Rig",
    "time-tape-decay-suite": "Time, Tape & Decay Suite",
    "living-space-neural-fx": "Living Space & Neural FX",
    "zero-latency-mastering-chain": "Zero-Latency Mastering Chain",
    "surreal-instrument-collection": "Surreal Instrument Collection",
}
KEEP = "Yours to keep"
ONLY_YOU = "Only you"
# Copy for the holiday products. Variant IDs not in shopify_catalog.json's "holiday" section
# (the $25 and $50 gift cards) are from the live feed (2026-12-22).
EXTRAS = [
    {"id": "bitdepth-audio-gift-card", "handle": "bitdepth-audio-gift-card", "name": "Bitdepth gift card", "type": "gift", "kind": "gift-card",
     "gets": "A gift card for the Bitdepth shop, sent by email, to spend on anything at shop.bitdepth.audio.",
     "lasts": "Until it is spent", "seen": "Whoever you give the code to", "sale": False,
     "options": [{"id": "72094164353046", "title": "$10", "price": "10.00"}, {"id": "72094164385814", "title": "$25", "price": "25.00"},
                 {"id": "72094164418582", "title": "$50", "price": "50.00"}]},
    {"id": "72094693097494", "handle": "new-life-frostlight-remix-kit", "name": "New Life remix kit", "type": "frostlight", "kind": "music",
     "gets": "Four 30-second WAV stems of New Life at 144 BPM, a reference mix and a guide, for personal remixing.",
     "lasts": KEEP, "seen": ONLY_YOU, "sale": False, "options": [{"id": "72094693097494", "price": "0.99"}]},
    {"id": "72094248435734", "handle": "frostlight-community-support", "name": "Support the village", "type": "frostlight", "kind": "support",
     "gets": "A voluntary thank-you to Bitdepth Audio. You get nothing extra, everything stays free, and it is not a charitable donation.",
     "lasts": "Once", "seen": ONLY_YOU, "sale": False, "options": [{"id": "72094248435734", "price": "0.99"}]},
]
# The Frostlight game items (holiday/shopify-frostlight-products.csv). They show only once the
# live feed lists them. "market": False keeps an item off the Market's stalls while its effect
# is not what the copy promises in the festival game (index.html): the lake is already open
# there, and shared weather only shows on pass.html.
FROSTLIGHT = {
    "frostlight-weather": ("Weather Change", "One change of sky: blizzard, starry night, aurora storm or golden hour, with your name in it.",
                           "10 minutes", "Everyone in the village at the time", {"market": False}),
    "frostlight-expansion": ("Frozen Lake", "The Frozen Lake district on your device, and one more step on the community meter.",
                             "For good, on this device", ONLY_YOU, {"market": False}),
    "frostlight-voice": ("Voice Pass", "7 days of 1:1 voice calls with adults who accept your call. Adults only.",
                         "7 days", "Only the people you call", {"market": False, "adult": True}),
    # Village items (holiday/items.js, items.mjs). Their effect is in the festival game, so they
    # go on the stalls once the feed lists them.
    "frostlight-name-a-star": ("Name a Star", "One star in the Frostlight sky with the name you choose on it.",
                               "30 days from when you name it", "Everyone in the village", {}),
    "frostlight-song-request": ("Song Request", "Your pick of the festival's four sounds plays on the Party stage for one 30-second round, "
                                "the next free one, with your name on the stage board.",
                                "One 30-second round", "Everyone at the Party stage", {}),
    "frostlight-gifts-for-everyone": ("Gifts for Everyone", "Everyone in the village in the next 2 minutes gets the Gift Wrap sweater "
                                      "for their character, with a note saying it is from you. Cosmetic only.",
                                      "24 hours for each player", "Everyone in the village", {}),
    "frostlight-patterns": ("Sweater & Sled Patterns", "Three sweater patterns and three sled colours for your character. "
                            "Cosmetic only: no speed or other advantage.",
                            "For good, on this device", "You, on your screen", {}),
    "frostlight-lantern": ("Lantern on the Lake", "A glowing lantern on the Frozen Lake with the name you choose on it.",
                           "All season, until January 6, 2027", "Everyone who visits the lake", {}),
}


def one(handle, entry, name, kind, type_, gets, lasts=KEEP, seen=ONLY_YOU, **extra):
    price = entry["price"]
    return {"id": entry["variant_id"], "handle": handle, "name": name, "type": type_, "kind": kind, "price": price,
            "description": gets, "gets": gets, "lasts": lasts, "seen": seen,
            "options": [{"id": entry["variant_id"], "price": price}], **extra}


def build():
    shop = json.loads((REPO / "_build" / "shopify_catalog.json").read_text())
    master = json.loads((REPO / "_build" / "catalog_master.json").read_text())
    names = {p["handle"]: p["name"] for p in master["plugins"]}
    items = []
    for handle in ("bloom", "complete-studio", "halflife"):
        name, gets = STUDIO[handle]
        items.append(one(handle, shop["core"][handle], name, "studio", "core", gets))
    for bundle in master["bundles"]:
        handle = bundle["handle"]
        members = [names[h] for h in bundle["plugins"]]
        gets = f"{len(members)} plugins: {', '.join(members[:-1])} and {members[-1]}."
        items.append(one(handle, shop["bundles"][handle], RACKS[handle], "rack", "bundles", gets))
    for plugin in master["plugins"]:
        handle = plugin["handle"]
        gets = html.unescape(plugin["subtitle"]).rstrip(".") + ". A VST3/CLAP plugin for Bloom and other music apps."
        items.append(one(handle, shop["plugins"][handle], plugin["name"], "plugin", "plugins", gets))
    holiday = {e["variant_id"]: e["price"] for e in shop.get("holiday", {}).values()}
    for extra in EXTRAS:
        options = [{**o, "price": holiday.get(o["id"], o["price"])} for o in extra["options"]]
        items.append({**extra, "options": options, "price": options[0]["price"], "description": extra["gets"]})
    with open(REPO / "holiday" / "shopify-frostlight-products.csv", newline="") as f:
        prices = {row["Handle"]: row["Variant Price"] for row in csv.DictReader(f)}
    for handle, (name, gets, lasts, seen, flags) in FROSTLIGHT.items():
        items.append({"id": handle, "handle": handle, "name": name, "type": "frostlight", "kind": "game", "price": prices[handle],
                      "description": gets, "gets": gets, "lasts": lasts, "seen": seen, "sale": False, "live": True,
                      "options": [{"price": prices[handle]}], **flags})
    return items


if __name__ == "__main__":
    OUT.write_text(json.dumps(build(), indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {OUT.relative_to(REPO)}")
