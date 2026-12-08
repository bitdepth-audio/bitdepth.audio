# Free samples page: full-wet Fault Glass plugin showcase + Bitdepth Session Pack.
import json as _sj

_REL = "https://github.com/bitdepth-audio/bitdepth.audio/releases/download/samples-session-vol1/"
_m = _sj.loads((REPO / "samples" / "manifest.json").read_text())
_total = sum(len(v["items"]) for v in _m.values())

_WET_SHOWCASE = [
    ("Guitar · Bloom Clean", "halo", "Halo", "../audio/fg-gtr-halo.mp4", "../audio/fg-gtr-dry.mp4", "High-headroom clean amp that blooms as notes sustain."),
    ("Guitar · Shatter Drive", "anvil", "Anvil", "../audio/fg-gtr-anvil.mp4", "../audio/fg-gtr-dry.mp4", "Dual-triode distortion pushing transients into harmonic grit."),
    ("Guitar · Memory Cloud", "engram", "Engram", "../audio/fg-gtr-engram.mp4", "../audio/fg-gtr-dry.mp4", "Attention-memory reverb recalling chords and answering back."),
    ("Guitar · Time Fracture", "worldline", "Worldline", "../audio/fg-gtr-worldline.mp4", "../audio/fg-gtr-dry.mp4", "Micro-looping pitch & time grain shifter."),
    ("Bass · Sub Harmonics", "ballast", "Ballast", "../audio/fg-bass-ballast.mp4", "../audio/fg-bass-dry.mp4", "Psychoacoustic 2nd–5th harmonics so bass translates on small speakers."),
    ("Bass · Low-End Anchor", "undertow", "Undertow", "../audio/fg-bass-undertow.mp4", "../audio/fg-bass-dry.mp4", "Locked-in sub weight and midrange bite."),
    ("Bass · Fuzz Saturation", "anvil", "Anvil", "../audio/fg-bass-anvil.mp4", "../audio/fg-bass-dry.mp4", "Driven bass DI with thick odd-order saturation."),
    ("Drums · Kinetic Punch", "dynamo", "Dynamo", "../audio/fg-drums-dynamo.mp4", "../audio/fg-drums-dry.mp4", "Transient-shaping drum energy and room slam."),
    ("Drums · Tape Decay", "heirloom", "Heirloom", "../audio/fg-drums-heirloom.mp4", "../audio/fg-drums-dry.mp4", "Aged oxide flutter, dropouts, and warm mechanical wear."),
    ("Drums · Stone Chamber", "vault", "Vault", "../audio/fg-drums-vault.mp4", "../audio/fg-drums-dry.mp4", "Dense physical room reverb sculpting snare and kit depth."),
    ("Lead · Liquid Phase", "eddy", "Eddy", "../audio/fg-lead-eddy.mp4", "../audio/fg-lead-dry.mp4", "Swirling fluid modulation and stereo movement."),
    ("Lead · Memory Tail", "engram", "Engram", "../audio/fg-lead-engram.mp4", "../audio/fg-lead-dry.mp4", "Melodic lead echoed through Engram's harmonic memory."),
    ("Lead · Magnetic Delay", "ribbon", "Ribbon", "../audio/fg-lead-ribbon.mp4", "../audio/fg-lead-dry.mp4", "BBD & tape-style echoes with organic wow and saturation."),
    ("Synth · Neural Ghost", "revenant", "Revenant", "../audio/fg-synth-revenant.mp4", "../audio/fg-synth-dry.mp4", "96-neuron reservoir network predicting and dreaming over Opal + Chime."),
    ("Synth · Harmonic Swarm", "saga", "Saga", "../audio/fg-synth-saga.mp4", "../audio/fg-synth-dry.mp4", "Lush multi-voice shimmer and resonant motion."),
    ("Synth · Pitch Sparkle", "shiver", "Shiver", "../audio/fg-synth-shiver.mp4", "../audio/fg-synth-dry.mp4", "Crystalline pitch-shifted reflections and air."),
]

_wet_cards = "\n".join(
    f'''    <article class="wet-card" data-wet="{w}" data-dry="{d}">
      <div class="wet-head"><b>{E(title)}</b><a class="wet-plug" href="../plugins/{slug}/">{E(pname)}</a></div>
      <p class="wet-desc">{E(desc)}</p>
      <div class="wet-actions">
        <button type="button" data-wplay>▶ Play</button>
        <button type="button" class="ab" data-wab>Wet</button>
        <a class="dl" href="{w}" download>Save</a>
      </div>
    </article>'''
    for title, slug, pname, w, d, desc in _WET_SHOWCASE
)

_WET_JS = """<script>
(function () {
  const audio = new Audio();
  audio.loop = true;
  let activeCard = null, isDry = false;
  function resetAll() {
    document.querySelectorAll(".wet-card").forEach((c) => {
      c.querySelector("[data-wplay]").classList.remove("on");
      c.querySelector("[data-wplay]").textContent = "▶ Play";
    });
  }
  document.querySelectorAll(".wet-card").forEach((card) => {
    const playBtn = card.querySelector("[data-wplay]");
    const abBtn = card.querySelector("[data-wab]");
    playBtn.addEventListener("click", () => {
      const same = activeCard === card && !audio.paused;
      resetAll();
      if (same) { audio.pause(); activeCard = null; return; }
      activeCard = card;
      audio.src = isDry ? card.dataset.dry : card.dataset.wet;
      audio.currentTime = 0;
      audio.play().catch(() => {});
      playBtn.classList.add("on");
      playBtn.textContent = "■ Stop";
    });
    abBtn.addEventListener("click", () => {
      isDry = !isDry;
      document.querySelectorAll("[data-wab]").forEach((b) => {
        b.classList.toggle("dry", isDry);
        b.textContent = isDry ? "Dry" : "Wet";
      });
      if (activeCard === card && !audio.paused) {
        const t = audio.currentTime;
        audio.src = isDry ? card.dataset.dry : card.dataset.wet;
        audio.currentTime = t;
        audio.play().catch(() => {});
      }
    });
  });
})();
</script>"""

_sections = []
_audio_ld = []
for _p, _g in _m.items():
    _items = _g["items"]
    _name = _g["name"]
    _rows = "\n".join(
        f'      <li><span>{E(it["name"])}</span> <audio controls preload="none" src="preview/{it["slug"]}.mp3"></audio></li>'
        for it in _items)
    _sections.append(f"""  <h2 id="{_p}">{E(_name)}: {len(_items)} sounds</h2>
  <p>Through {E(_g["chain"])}. <a href="{_REL}Bitdepth-Session-Pack-{_p}.zip">Download (WAV, zip)</a>.</p>
  <ul class="samples">
{_rows}
  </ul>""")
    _audio_ld += [{"@type": "AudioObject", "name": f"Bitdepth {it['name']} ({_g['chain']})",
                   "contentUrl": f"{SITE}/samples/preview/{it['slug']}.mp3", "encodingFormat": "audio/mpeg",
                   "license": f"{SITE}/samples/#license"} for it in _items]

_faq = [
    ("Are these samples free for commercial use?",
     "Yes. Use them in any music you make, commercial or not, with no credit required. The only rule: don't resell or redistribute the samples themselves as samples."),
    ("What format are the samples?",
     "24-bit, 48 kHz stereo WAV files in the Session Pack plus full-wet Fault Glass stems, named with the plugin chain that made each sound."),
    ("How were they made?",
     "Recorded and rendered inside Bloom DAW through Bitdepth plugins: Halo, Anvil, Ballast, Undertow, Dynamo, Heirloom, Vault, Eddy, Engram, Worldline, Ribbon, Revenant, Saga, Shiver, Chime, Opal, Smear and Meridian."),
    ("Where do I share what I make with them?",
     "Post it in r/bitdepth_audio or the Bitdepth Discord. We'd love to hear it."),
]
_body = f"""  <p class="answer">Full-wet plugin showcase stems from <em>Fault Glass</em> plus {_total} royalty-free 24-bit WAVs from a real session in Bloom. Toggle <b>Wet ↔ Dry</b> on any card to hear the plugin processing in real time, or download the full pack.</p>
  <p style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:16px 0 24px">
    <a class="btn" href="{_REL}Bitdepth-Session-Pack-All.zip">Download all {_total} session WAVs <span>61 MB</span></a>
    <a class="ghost" href="../bloom/try/">Hear the full mix in Bloom →</a>
  </p>
  <h2>Full-wet plugin showcase (16 stems · Wet / Dry A/B)</h2>
  <div class="wet-grid">
{_wet_cards}
  </div>
{_WET_JS}
  <h2>Session Pack ({_total} sounds · 24-bit / 48 kHz WAV)</h2>
{chr(10).join(_sections)}
  <h2 id="license">License</h2>
  <p>Free to use in any music, commercial or not, with no credit required. Please don't resell or redistribute the samples themselves as samples or in a sample pack.</p>
{qa_html(_faq)}"""

write("samples", page(
    slug="samples", crumb="Free samples",
    title=f"Free samples: Full-wet plugin stems & {_total} royalty-free WAVs | Bitdepth Audio",
    desc=f"Audition 16 full-wet Bitdepth plugin stems with instant Wet/Dry A/B plus {_total} royalty-free 24-bit WAVs from Bloom DAW.",
    og_title="Bitdepth Free Sound Pack: Full-Wet Stems & Session Clips",
    h1="Free samples", h1em="full-wet stems & session WAVs", body=_body,
    ld=[faq_ld(_faq), {"@type": "ItemList", "name": "Bitdepth Free Sound Pack", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "item": a} for i, a in enumerate(_audio_ld)]}]))
