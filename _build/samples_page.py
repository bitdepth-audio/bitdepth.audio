# Free samples page: the Bitdepth Free Sound Pack, rendered through the plugins. Downloads are
# GitHub release assets (bitdepth-audio/bitdepth.audio, tag samples-vol1); the site keeps only
# MP3 previews in samples/preview. Executed by pages_content.py with its helpers in scope.
import json as _sj

_REL = "https://github.com/bitdepth-audio/bitdepth.audio/releases/download/samples-vol1/"
_m = _sj.loads((REPO / "samples" / "manifest.json").read_text())
_total = sum(len(v) for v in _m.values())
_lines = {p["slug"]: p["line"] for p in P.values()} if "P" in globals() else {}

_sections = []
_audio_ld = []
for _p, _items in _m.items():
    _name = _p.capitalize()
    _rows = "\n".join(
        f'      <li><span>{E(it["name"])}</span> <audio controls preload="none" src="preview/{it["slug"]}.mp3"></audio></li>'
        for it in _items)
    _sections.append(f"""  <h2 id="{_p}"><a href="../plugins/{_p}/">{_name}</a>: {len(_items)} sounds</h2>
  <p>{E(_lines.get(_p, ""))} <a href="{_REL}Bitdepth-Free-Pack-Vol1-{_name}.zip">Download the {_name} sounds (WAV, zip)</a>.</p>
  <ul class="samples">
{_rows}
  </ul>""")
    _audio_ld += [{"@type": "AudioObject", "name": f"Bitdepth {_name}: {it['name']}",
                   "contentUrl": f"{SITE}/samples/preview/{it['slug']}.mp3", "encodingFormat": "audio/mpeg",
                   "license": f"{SITE}/samples/#license"} for it in _items]

_faq = [
    ("Are these samples free for commercial use?",
     "Yes. Use them in any music you make, commercial or not, with no credit required. The only rule: don't resell or redistribute the samples themselves as samples."),
    ("What format are the samples?",
     "24-bit, 48 kHz stereo WAV files, about 10 to 20 seconds each, sorted into one folder per plugin."),
    ("How were they made?",
     "Each sound was rendered through a Bitdepth plugin: Aeolian, Engram, Heirloom, Lodestone, Lucid, Revenant, Ribbon, Saga, Undertow and Worldline. The plugins are included with Bloom, a DAW that runs on Mac today (Windows and Linux are coming), and also run as VST3 and CLAP in other DAWs."),
    ("Where do I share what I make with them?",
     "Post it in r/bitdepth_audio or the Bitdepth Discord. We'd love to hear it."),
]
_body = f"""  <p class="answer">{_total} free, royalty-free sounds: textures, tones and soundscapes, each rendered through a Bitdepth plugin. 24-bit / 48 kHz WAV. Use them in anything you make, commercial or not.</p>
  <p><a class="btn" href="{_REL}Bitdepth-Free-Pack-Vol1-All.zip">Download all {_total} sounds <span>WAV, 240 MB</span></a></p>
{chr(10).join(_sections)}
  <h2 id="license">License</h2>
  <p>Free to use in any music, commercial or not, with no credit required. Please don't resell or redistribute the samples themselves as samples or in a sample pack.</p>
{qa_html(_faq)}
  <p>The plugins that made these sounds are open source (MIT). If they're useful to you, <a href="https://github.com/bitdepth-audio/stave-plugins">star them on GitHub</a>; it helps other people find them.</p>
  <p>Share what you make in <a href="https://www.reddit.com/r/bitdepth_audio/">r/bitdepth_audio</a> or on <a href="https://discord.com/invite/Pzs5bxfKk">Discord</a>.</p>"""

write("samples", page(
    slug="samples", crumb="Free samples",
    title=f"Free samples: {_total} royalty-free WAV textures | Bitdepth",
    desc=f"{_total} free, royalty-free 24-bit WAV textures, tones and soundscapes rendered through Bitdepth plugins. Download per plugin or all at once.",
    og_title="Bitdepth Free Sound Pack, Vol. 1",
    h1="Free samples", h1em=f"{_total} royalty-free sounds", body=_body,
    ld=[faq_ld(_faq), {"@type": "ItemList", "name": "Bitdepth Free Sound Pack, Vol. 1", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "item": a} for i, a in enumerate(_audio_ld)]}]))
