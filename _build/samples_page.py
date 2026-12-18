# Free samples page: 18 vetted full-wet plugin showcases (Dry <-> Wet waveforms),
# 10 unique 24-bit signature sound-design renders, and 10 curated Session Pack highlights.
import html as _html
import json as _sj
import pathlib as _pl
import sys as _sys

if "REPO" not in globals():
    REPO = _pl.Path(__file__).resolve().parent.parent
    SITE = "https://bitdepth.audio"
    BUY = "https://shop.bitdepth.audio/products/bloom"
    E = _html.escape

    # Load helper functions from build_pages.py without executing pages_content.py
    _bp_src = (_pl.Path(__file__).with_name("build_pages.py")).read_text()
    _bp_head = _bp_src.split('if WHICH == "404":')[0]
    _sys.argv = ["build_pages.py", str(REPO), "samples"]
    _ns = {"sys": _sys, "pathlib": _pl, "json": _sj, "html": _html, "REPO": REPO, "WHICH": "samples"}
    exec(_bp_head, _ns)
    page = _ns["page"]
    faq_ld = _ns["faq_ld"]
    qa_html = _ns["qa_html"]

    def write(slug, text):
        d = REPO / slug
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(text)

_SIG_REL = "https://github.com/bitdepth-audio/bitdepth.audio/releases/download/samples-signature-v1/Bitdepth-Signature-FX-Pack.zip"
_SES_REL = "https://github.com/bitdepth-audio/bitdepth.audio/releases/download/samples-session-vol1/Bitdepth-Session-Pack-All.zip"
_BUY_HL = "https://shop.bitdepth.audio/products/halflife"

_dm = _sj.loads((REPO / "_build" / "demo_manifest.json").read_text())
_pm = _sj.loads((REPO / "_build" / "plugin_media.json").read_text())

# 18 curated full-wet showcases (5 new plugins + 13 signature FX/amps)
_SHOWCASE_DEFS = [
    ("fracture", "Fracture · Glitch Choir", "0-In Synth", "Formant & stutter vowel synth."),
    ("engram", "Engram · Memory Cloud", "Spiderwebs Harp", "Attention-memory reverb that recalls earlier chords."),
    ("revenant", "Revenant · Neural Ghost", "Spiderwebs Music Box", "96-neuron reservoir network learning & answering live."),
    ("worldline", "Worldline · Reverse Warp", "Spiderwebs Music Box", "Step-drawn temporal playhead warping time."),
    ("streak", "Streak · Spectral Sweep", "Spiderwebs Drums", "Pixel-sorted drum grains laid into tonal streaks."),
    ("strata", "Strata · Germanium Bloom", "Guitar Riff", "Circuit-modeled fuzz across 5 clipping states."),
    ("splinter", "Splinter · Rim & Shell Kit", "0-In Kit", "23 off-head acoustic articulations (no kick/snare centers)."),
    ("alnico", "Alnico · Waveguide Guitar", "0-In Guitar", "Digital waveguide strings into L-R-C magnetic pickup."),
    ("lodestone", "Lodestone · Magnetic Shatter", "Guitar Riff", "Ball-on-spring wave tearing across magnetic wells."),
    ("ribbon", "Ribbon · Tape Dub Siren", "Spiderwebs Music Box", "Multi-head tape loop with 12AX7 + spring tank."),
    ("heirloom", "Heirloom · Dying Deck", "Spiderwebs Drums", "Reverse machines played off worn vinyl & oxide."),
    ("anvil", "Anvil · Collapse Head", "Drop-C Chugs", "High-gain amp head with picking-triggered Collapse loop."),
    ("halo", "Halo · Clean Bloom", "Guitar Chords", "High-headroom clean amp with split power reserves."),
    ("vault", "Vault · Frozen Choir", "Spiderwebs Harp", "Dense physical chamber and sculpted plate."),
    ("eddy", "Eddy · Shimmer Hall", "Spiderwebs Music Box", "Swirling BBD delay and wide stereo shimmer."),
    ("shiver", "Shiver · Glass Pulse", "Spiderwebs Pad", "Tube-bias and harmonic tremolo movement."),
    ("saga", "Saga · Undertow Reverse", "Spiderwebs Pad", "Series reverse delays and reverbs on a clock."),
    ("undertow", "Undertow · Octave Sub", "Picked Bass", "Zero-latency phase-locked sub divided from input."),
]

_cards = []
for _slug, _title, _badge, _desc in _SHOWCASE_DEFS:
    _pd = _dm["plugins"][_slug]
    _accent = _pm.get(_slug, {}).get("accent", "#37e3cf")
    _is_fx = _pd["kind"] == "fx"
    _dry_demo = next((d for d in _pd["demos"] if d["label"] == "DRY"), None)
    _wet_demo = next((d for d in _pd["demos"] if d["label"] != "DRY"), _pd["demos"][0])
    _wet_wf = ",".join(str(x) for x in _wet_demo["waveform"])
    _dry_wf = ",".join(str(x) for x in _dry_demo["waveform"]) if _dry_demo else _wet_wf
    _bars = "".join(f'<i style="--h:{h}%"></i>' for h in _wet_demo["waveform"])
    _mode_bar = '<div class="ab-mode"><span class="mode-pill wet" data-mode-pill>FULL WET</span><span class="mode-hint">Switch DRY ↔ WET while playing</span></div>' if _is_fx else '<div class="ab-mode"><span class="mode-pill wet">INSTRUMENT</span></div>'
    _ab_btn = '<div class="ab-seg" role="group" aria-label="Dry / Wet toggle"><button type="button" class="seg-dry" data-set-dry="1" aria-pressed="false">DRY</button><button type="button" class="seg-wet on" data-set-dry="0" aria-pressed="true">FULL WET</button></div>' if _is_fx else ""
    _dry_attr = f' data-dry="../audio/demos/{E(_dry_demo["file"])}" data-dry-wf="{_dry_wf}"' if _dry_demo else ""
    _cards.append(f"""    <article class="ab-card" style="--accent:{_accent}" data-wet="../audio/demos/{E(_wet_demo["file"])}" data-wet-wf="{_wet_wf}"{_dry_attr}>
      <a class="ab-thumb" href="../plugins/{_slug}/"><span class="ab-badge">{E(_badge)}</span><img src="../img/plugins/{_slug}-card.webp" alt="{E(_title)}" loading="lazy"></a>
      <div class="ab-head"><b>{E(_title)}</b><a class="ab-plug" href="../plugins/{_slug}/">Open PDP →</a></div>
      <p class="ab-desc">{E(_desc)}</p>
      {_mode_bar}
      <div class="wf-bars" aria-hidden="true">{_bars}</div>
      <div class="wet-actions">
        <button type="button" data-wplay aria-pressed="false">▶ Play</button>
        {_ab_btn}
        <a class="dl" href="../audio/demos/{E(_wet_demo["file"])}" download>Save</a>
      </div>
    </article>""")

_AB_JS = """<script>
(function () {
  const audio = new Audio();
  audio.loop = true;
  let activeCard = null;
  function setBars(card, wfStr, isDry) {
    const wf = card.querySelector(".wf-bars");
    if (!wf || !wfStr) return;
    wf.classList.toggle("is-dry", !!isDry);
    const vals = wfStr.split(",");
    wf.querySelectorAll("i").forEach((el, i) => el.style.setProperty("--h", (vals[i] || 18) + "%"));
  }
  function stopActive() {
    if (!activeCard) return;
    activeCard.classList.remove("playing");
    const pb = activeCard.querySelector("[data-wplay]");
    if (pb) { pb.classList.remove("on"); pb.setAttribute("aria-pressed", "false"); pb.textContent = "▶ Play"; }
    const wf = activeCard.querySelector(".wf-bars");
    if (wf) { wf.classList.remove("is-active"); wf.querySelectorAll("i").forEach((el) => el.classList.remove("now")); }
    activeCard = null;
  }
  document.querySelectorAll(".ab-card").forEach((card) => {
    const playBtn = card.querySelector("[data-wplay]");
    const dryBtn = card.querySelector('[data-set-dry="1"]');
    const wetBtn = card.querySelector('[data-set-dry="0"]');
    const pill = card.querySelector("[data-mode-pill]");
    let isDry = false;
    function setMode(dry) {
      isDry = !!dry;
      if (dryBtn) { dryBtn.classList.toggle("on", isDry); dryBtn.setAttribute("aria-pressed", String(isDry)); }
      if (wetBtn) { wetBtn.classList.toggle("on", !isDry); wetBtn.setAttribute("aria-pressed", String(!isDry)); }
      if (pill) {
        pill.classList.toggle("dry", isDry);
        pill.classList.toggle("wet", !isDry);
        pill.textContent = isDry ? "DRY · Source" : "FULL WET";
      }
      setBars(card, (isDry && card.dataset.dryWf) ? card.dataset.dryWf : card.dataset.wetWf, isDry);
      if (activeCard === card && !audio.paused) {
        const t = audio.currentTime;
        audio.src = (isDry && card.dataset.dry) ? card.dataset.dry : card.dataset.wet;
        const apply = () => { try { if (isFinite(audio.duration)) audio.currentTime = t % audio.duration; } catch (_) {} };
        if (audio.readyState >= 1) apply();
        else audio.addEventListener("loadedmetadata", apply, { once: true });
        audio.play().catch(() => {});
      }
    }
    playBtn.addEventListener("click", () => {
      const same = activeCard === card && !audio.paused;
      stopActive();
      if (same) { audio.pause(); return; }
      activeCard = card;
      const src = (isDry && card.dataset.dry) ? card.dataset.dry : card.dataset.wet;
      audio.src = src;
      audio.currentTime = 0;
      setBars(card, (isDry && card.dataset.dryWf) ? card.dataset.dryWf : card.dataset.wetWf, isDry);
      audio.play().catch(() => {});
      card.classList.add("playing");
      card.querySelector(".wf-bars")?.classList.add("is-active");
      playBtn.classList.add("on");
      playBtn.setAttribute("aria-pressed", "true");
      playBtn.textContent = "■ Stop";
    });
    if (dryBtn) dryBtn.addEventListener("click", () => setMode(true));
    if (wetBtn) wetBtn.addEventListener("click", () => setMode(false));
  });
  audio.addEventListener("timeupdate", () => {
    if (!activeCard || !audio.duration) return;
    const bars = activeCard.querySelectorAll(".wf-bars i");
    const idx = Math.min(bars.length - 1, Math.floor((audio.currentTime / audio.duration) * bars.length));
    bars.forEach((el, i) => el.classList.toggle("now", i === idx));
  });
})();
</script>"""

_sig_items = _dm["signature_pack"]
_ses_items = _dm["session_highlights"]
_total_free = len(_sig_items) + len(_ses_items)

_sig_rows = "\n".join(
    f'      <li><span><strong>{E(it["name"])}</strong> — {E(it["chain"])}</span> <audio controls preload="none" src="preview/{it["slug"]}.mp3"></audio></li>'
    for it in _sig_items
)
_ses_rows = "\n".join(
    f'      <li><span><strong>{E(it["name"])}</strong> — {E(it["chain"])}</span> <audio controls preload="none" src="preview/{it["slug"]}.mp3"></audio></li>'
    for it in _ses_items
)

_audio_ld = [
    {"@type": "AudioObject", "name": it["name"], "description": it["chain"],
     "contentUrl": f"{SITE}/samples/preview/{it['slug']}.mp3", "encodingFormat": "audio/mpeg",
     "license": f"{SITE}/samples/#license"}
    for it in (_sig_items + _ses_items)
]

_faq = [
    ("Are these samples royalty-free?",
     "Yes. Use them in any commercial or personal track with no credit required. Do not resell or redistribute the raw samples as a sample pack."),
    ("What makes the Signature FX Pack different?",
     "Every render is 24-bit / 48 kHz WAV straight from Bitdepth's non-standard engines (attention reverb, reservoir neural FX, vowel glitch, spectral pixel sorting, magnetic-well fuzz) and loudness-matched to -14 LUFS."),
    ("How do the Dry / Full Wet previews work?",
     "All FX pairs use the same loudness-matched source stem and switch at the exact playback position so you hear the real processing without volume bias."),
]

_body = f"""  <p class="answer">18 loudness-matched <b>Full Wet ↔ Dry</b> plugin showcases plus {_total_free} vetted, unique 24-bit WAV renders. Zero filler, zero credit required.</p>
  <p style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:16px 0 28px">
    <a class="btn" href="{_SIG_REL}">Download {len(_sig_items)} Signature WAVs <span>24-bit · Free</span></a>
    <a class="ghost" href="{_SES_REL}">Download Session WAVs</a>
    <a class="ghost" href="https://shop.bitdepth.audio/cart/72079486320662:1?payment=shop_pay">Bloom + 31 Plugins · $19</a>
    <a class="ghost" href="https://shop.bitdepth.audio/products/complete-studio">Complete Studio · $39</a>
  </p>
  <h2>Full-Wet Plugin Showcase (18 Stems · Instant Dry ↔ Wet)</h2>
  <div class="ab-grid">
{chr(10).join(_cards)}
  </div>
{_AB_JS}
  <h2 id="signature">{len(_sig_items)} Signature Sound-Design &amp; Spiderwebs WAVs (24-bit / 48 kHz)</h2>
  <p>Unique standalone textures, glitch choirs, magnetic breaks, neural tails, and isolated Spiderwebs stems — <a href="{_SIG_REL}">download all {len(_sig_items)} WAVs (zip)</a>.</p>
  <ul class="samples">
{_sig_rows}
  </ul>
  <h2 id="session">10 Vetted Bloom Session Highlights</h2>
  <p>Curated, deduplicated stems from a full mix in Bloom — <a href="{_SES_REL}">download the full session pack (zip)</a> or <a href="../bloom/try/">open the session in your browser</a>.</p>
  <ul class="samples">
{_ses_rows}
  </ul>
  <h2 id="license">License</h2>
  <p>100% royalty-free for commercial and non-commercial music. Don't resell or redistribute as standalone samples.</p>
{qa_html(_faq)}
  <div class="offers-grid">
    <article class="offer-card primary">
      <span class="offer-tag">Best Value · Founder Tier</span>
      <h3>Bloom DAW + All 31 Plugins</h3>
      <div class="offer-price">$19 <s>$79</s></div>
      <p>Every plugin you just auditioned (VST3 &amp; CLAP) plus Bloom DAW on macOS, Windows &amp; Linux, through v1.</p>
      <div class="offer-cta"><a class="btn" href="https://shop.bitdepth.audio/cart/72079486320662:1?payment=shop_pay">1-Click Shop Pay · $19</a><a class="ghost" href="{BUY}">Details</a></div>
    </article>
    <article class="offer-card studio">
      <span class="offer-tag">All-Access v1 Suite</span>
      <h3>Bitdepth Complete Studio</h3>
      <div class="offer-price">$39 <s>$149</s></div>
      <p>Bloom DAW + Halflife (Mac) + All 31 VST3/CLAP plugins + 4 upcoming v1 instruments &amp; FX.</p>
      <div class="offer-cta"><a class="btn" href="https://shop.bitdepth.audio/cart/72091844411414:1?payment=shop_pay">Complete Studio · $39</a></div>
    </article>
    <article class="offer-card">
      <span class="offer-tag">Curated Racks &amp; Standalone</span>
      <h3>Studio Bundles &amp; Halflife</h3>
      <div class="offer-price">$9.99–$29</div>
      <p>Halflife ($9.99), standalone VST3/CLAP plugins ($14.99–$19.99), or 5 curated genre racks ($29).</p>
      <div class="offer-cta"><a class="ghost" href="https://shop.bitdepth.audio/collections/bundles">Bundles · $29</a><a class="ghost" href="{_BUY_HL}">Halflife · $9.99</a></div>
    </article>
  </div>"""

write("samples", page(
    slug="samples", crumb="Free samples",
    title=f"Free Unique Samples & Full-Wet Plugin Demos (24-bit WAV) | Bitdepth Audio",
    desc=f"Audition 18 loudness-matched Full Wet vs Dry VST3 showcases and download {_total_free} unique royalty-free 24-bit WAV renders.",
    og_title="Bitdepth Free Samples: Full-Wet FX Stems & 24-bit WAVs",
    h1="Free samples", h1em="curated 24-bit WAVs & Dry/Wet proof", body=_body,
    ld=[faq_ld(_faq), {"@type": "ItemList", "name": "Bitdepth Curated Free Sound Pack", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "item": a} for i, a in enumerate(_audio_ld)]}]))
print("Wrote samples/index.html cleanly")
