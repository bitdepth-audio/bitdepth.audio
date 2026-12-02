# /how-it-works/: the narrated explainer videos with full transcripts and VideoObject data.
# Exec'd from pages_content.py. Data: how_it_works.json (transcripts are the narration scripts).
_hw = json.loads(pathlib.Path(__file__).with_name("how_it_works.json").read_text())
_hw_ld, _hw_body = [], ['  <p class="answer">How the instruments and the engine inside Bloom work, in plain words. '
                        'Narrated video versions are being re-recorded and will appear here and on the <a href="https://www.youtube.com/@bitdepth_audio">Bitdepth Audio YouTube channel</a>.</p>']
for _v in _hw:
    _more = f' More about <a href="../plugins/{_v["plugin"]}/">{_v["plugin"].capitalize()}</a>.' if _v["plugin"] else ""
    if not _v.get("vid"):  # no published video: the script reads as an article
        _hw_body.append(f'  <h2 id="{_v["key"]}">{E(_v["title"])}</h2>\n  <p>{E(_v["desc"])}{_more}</p>\n'
                        + "\n".join(f"  <p>{E(p)}</p>" for p in _v["paras"]))
        continue
    _url = f"https://www.youtube.com/watch?v={_v['vid']}"
    _hw_ld.append({"@type": "VideoObject", "name": _v["title"], "description": _v["desc"],
                   "thumbnailUrl": f"https://i.ytimg.com/vi/{_v['vid']}/hqdefault.jpg", "uploadDate": "2026-12-02",
                   "duration": _v["dur"], "embedUrl": f"https://www.youtube.com/embed/{_v['vid']}", "contentUrl": _url,
                   "transcript": " ".join(_v["paras"])})
    _more = f' More about <a href="../plugins/{_v["plugin"]}/">{_v["plugin"].capitalize()}</a>.' if _v["plugin"] else ""
    _hw_body.append(
        f'  <h2 id="{_v["key"]}">{E(_v["title"])}</h2>\n  <p>{E(_v["desc"])}{_more}</p>\n'
        f'  <iframe style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px" src="https://www.youtube-nocookie.com/embed/{_v["vid"]}" '
        f'title="{E(_v["title"])}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>\n'
        f'  <details><summary>Transcript</summary>\n' + "\n".join(f"    <p>{E(p)}</p>" for p in _v["paras"]) + "\n  </details>")
_hw_body.append('  <p>Hear the instruments: <a href="../samples/">free samples from a real session</a>, or read the <a href="../plugins/">plugin pages</a>.</p>')
write("how-it-works", page(
    slug="how-it-works", crumb="How it works",
    title="How Bloom works: attention reverb, reservoir computing and real-time audio",
    og_title="How Bloom works",
    desc="How Engram's attention-memory reverb recalls what you played, how Revenant's reservoir computer learns your playing, and why a DAW's audio thread can never wait.",
    h1="How it works", h1em="in plain words", body="\n".join(_hw_body), ld=_hw_ld))
