#!/usr/bin/env python3
"""Update homepage (index.html) and core SEO pages (nam/, how-it-works/, _build/).
Reads _build/demo_manifest.json and _build/plugin_media.json.
"""
import html
import json
import pathlib
import re

REPO = pathlib.Path(__file__).resolve().parent.parent
E = html.escape
BUY_BLOOM = "https://shop.bitdepth.audio/products/bloom"
BUY_HALFLIFE = "https://shop.bitdepth.audio/products/halflife"

HOME_CSS_EXTRA = """
/* Dry/Wet waveform cards, Halflife visual, & multi-offer grid */
.ab-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; margin: 18px 0 12px; }
.ab-card { --accent: var(--teal); background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; transition: border-color .15s; }
.ab-card:hover { border-color: color-mix(in srgb, var(--accent) 55%, var(--line)); }
.ab-card.playing { border-color: var(--accent); box-shadow: 0 0 28px color-mix(in srgb, var(--accent) 18%, transparent); }
.ab-thumb { position: relative; display: grid; place-items: center; aspect-ratio: 16/9; border-radius: 8px; overflow: hidden;
  background: radial-gradient(70% 90% at 50% 45%, color-mix(in srgb, var(--accent) 28%, transparent), transparent 76%), #05070d; }
.ab-thumb img { width: calc(100% - 16px); height: calc(100% - 16px); object-fit: contain; filter: drop-shadow(0 8px 18px rgba(0,0,0,.65)); }
.ab-badge { position: absolute; top: 8px; left: 8px; font: 600 10px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--fg); background: rgba(7,10,18,.84); border: 1px solid var(--line); border-radius: 999px; padding: 4px 8px; }
.ab-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.ab-head b { font: 700 16px/1.2 var(--display); font-stretch: 112%; color: var(--fg); }
.ab-plug { font: 600 11px/1 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--teal); text-decoration: none; border: 1px solid color-mix(in srgb, var(--teal) 35%, var(--line)); padding: 4px 8px; border-radius: 999px; white-space: nowrap; }
.ab-plug:hover { background: color-mix(in srgb, var(--teal) 14%, transparent); }
.ab-desc { font-size: 13px; line-height: 1.45; color: var(--dim); margin: 0; }
.wf-bars { display: flex; align-items: flex-end; gap: 2px; height: 34px; padding: 6px 8px; border-radius: 8px; background: #070a12; border: 1px solid var(--line); overflow: hidden; }
.wf-bars i { flex: 1; display: block; min-width: 2px; height: var(--h, 30%); border-radius: 2px; background: color-mix(in srgb, var(--accent) 75%, #fff); opacity: .78; transition: height .18s ease, background .18s ease, opacity .18s ease; }
.wf-bars.is-dry i { background: var(--amber); opacity: .72; }
.wf-bars.is-active i.now { background: #fff; opacity: 1; }
.ab-mode { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.mode-pill { font: 700 10.5px/1 var(--mono); letter-spacing: .09em; text-transform: uppercase; padding: 5px 9px; border-radius: 999px; display: inline-flex; align-items: center; gap: 6px; }
.mode-pill.wet { background: color-mix(in srgb, var(--accent, var(--teal)) 22%, #070a12); border: 1px solid color-mix(in srgb, var(--accent, var(--teal)) 70%, transparent); color: var(--accent, var(--teal)); }
.mode-pill.dry { background: var(--amber); border: 1px solid var(--amber); color: #120c00; }
.mode-hint { font: 500 11px/1.2 var(--mono); color: var(--dim); }
.ab-seg { display: inline-flex; border: 1px solid #2a3448; border-radius: 7px; overflow: hidden; background: #070a12; }
.ab-seg button { border: 0; border-radius: 0; background: transparent; color: var(--dim); padding: 7px 11px; font: 600 11.5px/1 var(--mono); letter-spacing: .06em; cursor: pointer; }
.ab-seg button + button { border-left: 1px solid #2a3448; }
.ab-seg .seg-dry.on { background: var(--amber); color: #120c00; font-weight: 700; }
.ab-seg .seg-wet.on { background: var(--accent, var(--teal)); color: #04110f; font-weight: 700; }
.wet-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: auto; }
.wet-actions button { font: 500 11.5px/1 var(--mono); letter-spacing: .05em; padding: 7px 10px; border-radius: 6px; border: 1px solid #2a3448; background: var(--raise); color: var(--fg); cursor: pointer; }
.wet-actions button:hover { border-color: var(--teal); }
.wet-actions button.on { background: var(--teal); border-color: var(--teal); color: #04110f; font-weight: 700; }
.wet-actions button.ab.dry { background: var(--amber); border-color: var(--amber); color: #120c00; font-weight: 700; }
.wet-actions a.dl { margin-left: auto; font: 500 11px/1 var(--mono); color: var(--dim); text-decoration: none; padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; }
.wet-actions a.dl:hover { color: var(--teal); border-color: var(--teal); }
.hl-split { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 22px; align-items: center; margin-top: 14px; }
.hl-shot { border-radius: 12px; border: 1px solid var(--line); background: #05070d; padding: 12px; display: block; }
.hl-shot img { width: 100%; height: auto; display: block; border-radius: 8px; }
.hl-demos { display: grid; gap: 10px; margin: 14px 0 16px; }
.offers-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.offer-card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 10px; }
.offer-card.primary { border-color: color-mix(in srgb, var(--teal) 55%, var(--line)); background: linear-gradient(155deg, color-mix(in srgb, var(--teal) 9%, var(--panel)), var(--panel)); }
.offer-tag { font: 600 10.5px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--teal); }
.offer-card h3 { margin: 0; font: 700 20px/1.2 var(--display); font-stretch: 112%; color: var(--fg); }
.offer-price { font: 800 26px/1 var(--display); font-stretch: 112%; color: var(--amber); font-variant-numeric: tabular-nums; }
.offer-card p { margin: 0; font-size: 14px; line-height: 1.45; color: var(--dim); }
.offer-card .offer-cta { margin-top: auto; display: flex; flex-wrap: wrap; gap: 8px; padding-top: 6px; }
@media (max-width: 820px) { .hl-split { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .wf-bars i { transition: none; } }
"""

HOME_STRIP_ITEMS = [
    ("halo", "Amp", "Halo", "High-headroom clean amp that blooms."),
    ("anvil", "Amp", "Anvil", "High-gain amp with Drop & Collapse."),
    ("alnico", "0-In Guitar", "Alnico", "Waveguide electric guitar & bass DI."),
    ("engram", "Reverb", "Engram", "Attention-memory reverb that answers."),
    ("revenant", "Neural FX", "Revenant", "96-neuron reservoir that learns live."),
    ("fracture", "Synth", "Fracture", "8-voice vowel & stutter glitch synth."),
    ("worldline", "Time Warp", "Worldline", "Step-drawn temporal playhead warp."),
    ("splinter", "Percussion", "Splinter", "23 off-head rim, shell & bell hits."),
    ("strata", "Fuzz", "Strata", "Circuit-modeled fuzz across 5 states."),
    ("streak", "Spectral", "Streak", "Pixel-sorted audio grain streaks."),
    ("replica", "NAM + IR", "Replica", "Neural Amp Modeler + cab IR loader."),
    ("ballast", "Bass", "Ballast", "Psychoacoustic sub harmonics."),
]

HOME_AB_PICKS = [
    ("engram", "Engram · Attention Reverb", "Spiderwebs Harp", "Recalls earlier harp runs into a 16-node room."),
    ("revenant", "Revenant · Neural Ghost", "Spiderwebs Music Box", "Reservoir network that learns & answers live."),
    ("anvil", "Anvil · Collapse Head", "Drop-C Chugs", "High-gain amp with picking-triggered Collapse loop."),
    ("worldline", "Worldline · Reverse Warp", "Spiderwebs Music Box", "Step-drawn playhead bending time & pitch."),
    ("streak", "Streak · Spectral Sweep", "Spiderwebs Drums", "Pixel-sorted drum grains laid into tonal streaks."),
    ("fracture", "Fracture · Glitch Choir", "0-In Synth", "Formant vowel synth with stutter gate & shimmer."),
]


def make_ab_card(slug, title, badge, desc, pdata, accent):
    is_fx = pdata["kind"] == "fx"
    dry_demo = next((d for d in pdata["demos"] if d["label"] == "DRY"), None)
    wet_demo = next((d for d in pdata["demos"] if d["label"] != "DRY"), pdata["demos"][0])
    wet_wf = ",".join(str(x) for x in wet_demo["waveform"])
    dry_wf = ",".join(str(x) for x in dry_demo["waveform"]) if dry_demo else wet_wf
    bars = "".join(f'<i style="--h:{h}%"></i>' for h in wet_demo["waveform"])
    mode_bar = '<div class="ab-mode"><span class="mode-pill wet" data-mode-pill>FULL WET</span><span class="mode-hint">Switch DRY ↔ WET while playing</span></div>' if is_fx else '<div class="ab-mode"><span class="mode-pill wet">INSTRUMENT</span></div>'
    ab_btn = '<div class="ab-seg" role="group" aria-label="Dry / Wet toggle"><button type="button" class="seg-dry" data-set-dry="1" aria-pressed="false">DRY</button><button type="button" class="seg-wet on" data-set-dry="0" aria-pressed="true">FULL WET</button></div>' if is_fx else ""
    dry_attr = f' data-dry="audio/demos/{E(dry_demo["file"])}" data-dry-wf="{dry_wf}"' if dry_demo else ""
    return f"""    <article class="ab-card" style="--accent:{accent}" data-wet="audio/demos/{E(wet_demo["file"])}" data-wet-wf="{wet_wf}"{dry_attr}>
      <a class="ab-thumb" href="plugins/{slug}/"><span class="ab-badge">{E(badge)}</span><img src="img/plugins/{slug}-card.webp" alt="{E(title)}" loading="lazy"></a>
      <div class="ab-head"><b>{E(title)}</b><a class="ab-plug" href="plugins/{slug}/">Open →</a></div>
      <p class="ab-desc">{E(desc)}</p>
      {mode_bar}
      <div class="wf-bars" aria-hidden="true">{bars}</div>
      <div class="wet-actions">
        <button type="button" data-wplay>▶ Play</button>
        {ab_btn}
        <a class="dl" href="audio/demos/{E(wet_demo["file"])}" download>Save</a>
      </div>
    </article>"""


def update_index(dm, pm):
    idx_path = REPO / "index.html"
    txt = idx_path.read_text()

    # 1. SEO meta descriptions (~148 chars)
    home_desc = "Bloom DAW + 31 VST3/CLAP plugins, Neural Amp Modeler, hardware capture & Claude MCP. Apple Silicon macOS + Windows & Linux. $0.99 early access."
    txt = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(home_desc)}">', txt, count=1)
    txt = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(home_desc)}">', txt, count=1)
    txt = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{E(home_desc)}">', txt, count=1)

    # 2. Inject/refresh extra CSS in <style>
    if "/* Dry/Wet waveform cards, Halflife visual, & multi-offer grid */" in txt:
        txt = re.sub(
            r'/\* Dry/Wet waveform cards, Halflife visual, & multi-offer grid \*/.*?(?=/\* Company footer \*/)',
            HOME_CSS_EXTRA.lstrip() + "\n",
            txt,
            count=1,
            flags=re.S,
        )
    else:
        txt = txt.replace("/* Company footer */", HOME_CSS_EXTRA + "\n/* Company footer */", 1)

    # 3. Hero CTAs: Buy Bloom + 31 Plugins + Try in Browser + Free Samples
    new_hero_actions = f"""      <div class="hero-actions" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
        <a class="btn" href="{BUY_BLOOM}">Buy Bloom + 31 Plugins · $0.99</a>
        <a class="ghost" href="bloom/try/">Try Live in Browser →</a>
        <a class="ghost" href="samples/">Free Samples</a>
      </div>"""
    txt = re.sub(
        r'      <div class="hero-actions">.*?</div>',
        new_hero_actions,
        txt,
        count=1,
        flags=re.S,
    )

    # 4. Expand 6-plugin strip to 12 visual renders
    strip_items = "\n".join(
        f'    <a class="pitem" href="plugins/{slug}/"><img src="img/plugins/{slug}-card.webp" alt="{E(name)}" loading="lazy"><span>{E(kind)}</span><b>{E(name)}</b><small>{E(desc)}</small></a>'
        for slug, kind, name, desc in HOME_STRIP_ITEMS
    )
    txt = re.sub(
        r'  <div class="pstrip">.*?  </div>',
        f'  <div class="pstrip">\n{strip_items}\n  </div>',
        txt,
        count=1,
        flags=re.S,
    )

    # 5. Build 6-card Dry/Wet showcase + Halflife visual/audio + 3-card offers
    ab_cards = "\n".join(
        make_ab_card(slug, title, badge, desc, dm["plugins"][slug], pm.get(slug, {}).get("accent", "#37e3cf"))
        for slug, title, badge, desc in HOME_AB_PICKS
    )

    hl_cards = []
    for h in dm.get("halflife_demos", [])[:2]:
        wet_wf = ",".join(str(x) for x in h["wet_wf"])
        dry_wf = ",".join(str(x) for x in h["dry_wf"])
        bars = "".join(f'<i style="--h:{val}%"></i>' for val in h["wet_wf"])
        hl_cards.append(f"""      <article class="ab-card" style="--accent:#ffb547" data-wet="{E(h['wet'])}" data-wet-wf="{wet_wf}" data-dry="{E(h['dry'])}" data-dry-wf="{dry_wf}">
        <div class="ab-head"><b>{E(h['label'])}</b><a class="ab-plug" href="halflife/">Halflife</a></div>
        <div class="ab-mode"><span class="mode-pill wet" data-mode-pill>FULL WET</span><span class="mode-hint">Switch DRY ↔ WET while playing</span></div>
        <div class="wf-bars" aria-hidden="true">{bars}</div>
        <div class="wet-actions">
          <button type="button" data-wplay>▶ Play</button>
          <div class="ab-seg" role="group" aria-label="Dry / Wet toggle"><button type="button" class="seg-dry" data-set-dry="1" aria-pressed="false">DRY</button><button type="button" class="seg-wet on" data-set-dry="0" aria-pressed="true">FULL WET</button></div>
        </div>
      </article>""")

    ab_js = """<script>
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
    if (pb) { pb.classList.remove("on"); pb.textContent = "▶ Play"; }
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

    middle_block = f"""<section class="products" id="hear-fx" aria-labelledby="hear-fx-h">
  <div class="products-h">
    <h2 id="hear-fx-h">Hear Full-Wet FX. <em style="font-style:normal;color:var(--teal)">Instant Dry ↔ Wet proof.</em></h2>
    <a href="samples/">All 18 showcases &amp; free 24-bit WAVs →</a>
  </div>
  <div class="ab-grid">
{ab_cards}
  </div>
</section>

<section class="watch" id="watch" aria-labelledby="watch-h">
  <h2 id="watch-h">Explore <em>the instruments.</em></h2>
  <div class="shorts">
    <figure class="short"><iframe src="https://www.youtube-nocookie.com/embed/xQ3DK68CS7U" title="I'm building a DAW. Alone." loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>
    <figure class="short"><iframe src="https://www.youtube-nocookie.com/embed/QfP8MCUKhRU" title="Engram: a reverb that remembers what you played" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>
    <figure class="short"><iframe src="https://www.youtube-nocookie.com/embed/zrRJU-4WaDU" title="Revenant: an effect with a brain" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>
    <figure class="short"><iframe src="https://www.youtube-nocookie.com/embed/bAH7uLOnVtQ" title="Halo: a clean amp that blooms" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>
  </div>
</section>

<section class="watch" id="halflife" aria-labelledby="halflife-h">
  <h2 id="halflife-h">New: Halflife. <em>Paulstretch and tape decay.</em></h2>
  <div class="hl-split">
    <a class="hl-shot" href="halflife/"><img src="img/halflife.webp" width="1040" height="650" alt="Halflife Mac app: paulstretch and seven tape decay effects" loading="lazy"></a>
    <div>
      <p style="margin-top:0">Stretch any sound up to 100× per pass with seven switchable tape decay effects.</p>
      <div class="hl-demos">
{chr(10).join(hl_cards)}
      </div>
      <div class="buyrow">
        <a class="btn" href="{BUY_HALFLIFE}">Buy Halflife <span>$9.99</span></a>
        <a class="ghost" href="halflife/">All 12 renders + free WAVs</a>
      </div>
    </div>
  </div>
</section>

<section class="why" id="why" aria-labelledby="why-h">
  <div class="offers-grid">
    <article class="offer-card primary">
      <span class="offer-tag">Early access · Everything included</span>
      <h3>Bloom DAW + All 31 Plugins</h3>
      <div class="offer-price">$0.99</div>
      <p>Full DAW + all 31 VST3/CLAP plugins (macOS, Windows &amp; Linux), NAM &amp; capture, and updates through v1.</p>
      <div class="offer-cta"><a class="btn" href="{BUY_BLOOM}">Buy Bloom · $0.99</a></div>
    </article>
    <article class="offer-card">
      <span class="offer-tag">Standalone Mac App</span>
      <h3>Halflife</h3>
      <div class="offer-price">$9.99</div>
      <p>Extreme 100× paulstretch + seven tape effects for ambient beds, pads, and sound design.</p>
      <div class="offer-cta"><a class="btn" href="{BUY_HALFLIFE}">Buy Halflife · $9.99</a></div>
    </article>
    <article class="offer-card">
      <span class="offer-tag">Free · No Signup</span>
      <h3>Try Live &amp; Free WAVs</h3>
      <div class="offer-price">$0</div>
      <p>Run Bloom in WebAssembly or download {len(dm.get("signature_pack", [])) + len(dm.get("session_highlights", []))} vetted, royalty-free 24-bit WAVs.</p>
      <div class="offer-cta"><a class="ghost" href="bloom/try/">Try DAW</a><a class="ghost" href="samples/">Free WAVs</a></div>
    </article>
  </div>
</section>
{ab_js}"""

    txt = re.sub(
        r'(?:<section class="products" id="hear-fx".*?</section>\s*)*<section class="watch" id="watch".*?</section>\s*<section class="watch" id="halflife".*?</section>\s*<section class="why" id="why".*?</section>(?:\s*<script>\s*\(function \(\) \{.*?</script>)?',
        middle_block,
        txt,
        count=1,
        flags=re.S,
    )

    idx_path.write_text(txt)
    print("Updated index.html cleanly")


def update_core_seo():
    # Tighten nam/ and how-it-works/ meta descriptions and sync _build sources
    nam_desc = "Play Neural Amp Modeler (.nam) files and cab IRs natively in Bloom on Mac, or load Replica as VST3/CLAP. Drag-and-drop workflow and model browser."
    hw_desc = "Narrated video explainers with transcripts: Engram's attention reverb, Revenant's reservoir network, and why a DAW audio thread never waits."

    for slug, new_d in [("nam", nam_desc), ("how-it-works", hw_desc)]:
        p = REPO / slug / "index.html"
        t = p.read_text()
        t = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=4", t)
        t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(new_d)}">', t, count=1)
        t = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(new_d)}">', t, count=1)
        t = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{E(new_d)}">', t, count=1)
        t = re.sub(r'("description":\s*")[^"]*(")', rf'\g<1>{E(new_d)}\g<2>', t, count=1)
        p.write_text(t)

    # Sync _build/pages_content.py and _build/how_it_works.py
    pc = REPO / "_build" / "pages_content.py"
    pct = pc.read_text()
    pct = re.sub(
        r'desc="Bloom is a DAW with first-class Neural Amp Modeler support,[^"]*"',
        f'desc="{nam_desc}"',
        pct,
    )
    pc.write_text(pct)

    hw = REPO / "_build" / "how_it_works.py"
    hwt = hw.read_text()
    hwt = re.sub(
        r'desc="Narrated explainers with transcripts:[^"]*"',
        f'desc="{hw_desc}"',
        hwt,
    )
    hw.write_text(hwt)

    # Update site.css?v=4 and multi-offer .buy block in _build/build_pages.py
    bp = REPO / "_build" / "build_pages.py"
    bpt = bp.read_text()
    bpt = re.sub(r'site\.css(?:\?v=\d+)?', "site.css?v=4", bpt)
    bpt = bpt.replace(
        '<a class="btn" href="{BUY}">Buy early access <span>from $0.99</span></a>',
        '<a class="btn" href="{BUY}">Buy Bloom + 31 Plugins · $0.99</a> <a class="ghost" href="https://shop.bitdepth.audio/products/halflife">Halflife · $9.99</a> <a class="ghost" href="{root}samples/">Free Samples</a>',
    )
    bp.write_text(bpt)
    print("Updated nam/, how-it-works/, and _build/ SEO + multi-offer templates")


if __name__ == "__main__":
    dm = json.loads((REPO / "_build" / "demo_manifest.json").read_text())
    pm = json.loads((REPO / "_build" / "plugin_media.json").read_text())
    update_index(dm, pm)
    update_core_seo()
