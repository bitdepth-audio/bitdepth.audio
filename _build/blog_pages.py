#!/usr/bin/env python3
"""Generate /blog/ index, /blog/feed.xml (RSS 2.0), 4 interactive DSP & production articles
with live WebAssembly plugin embeds and Dry/Wet waveform players, and refresh sitemap.xml.
"""
import html
import json
import pathlib
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://bitdepth.audio"
SHOP = "https://shop.bitdepth.audio"
E = html.escape

# Load page() helper from build_pages.py without executing 404/pages_content
_bp_src = (REPO / "_build" / "build_pages.py").read_text()
_bp_head = _bp_src.split('if WHICH == "404":')[0]
sys.argv = ["build_pages.py", str(REPO), "blog"]
_ns = {"sys": sys, "pathlib": pathlib, "json": json, "html": html, "REPO": REPO, "WHICH": "blog"}
exec(_bp_head, _ns)
page = _ns["page"]

LIVE_PLUG_STYLE = """<style>
.live-plug { margin: 1.4rem 0 1.8rem; border: 1px solid #222b3e; border-radius: 10px; overflow: hidden; background: #0e1320; box-shadow: 0 24px 60px rgba(0,0,0,.5); }
.live-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; padding: 9px 11px; background: #161d2d; border-bottom: 1px solid #222b3e; font: 500 11.5px/1 "JetBrains Mono", monospace; }
.live-bar button, .live-bar select { background: #0e1320; color: #e3e8f2; border: 1px solid #2a3448; border-radius: 6px; padding: 6px 8px; font: inherit; cursor: pointer; white-space: nowrap; }
.live-bar select { appearance: none; -webkit-appearance: none; height: 28px; line-height: 1.2; min-width: 132px; max-width: 210px; padding: 0 28px 0 10px; text-overflow: ellipsis; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 4.25L6 7.75L9.5 4.25' fill='none' stroke='%23e3e8f2' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 9px center; background-size: 12px 12px; }
.live-bar select:hover { border-color: #37e3cf; }
.live-bar button.on { background: #37e3cf; border-color: #37e3cf; color: #04110f; font-weight: 700; }
.live-bar button.byp.on { background: #ffb547; border-color: #ffb547; color: #120c00; }
.live-bar .clips { display: flex; flex-wrap: wrap; gap: 5px; }
.live-bar .clipbtn.on { background: #163038; border-color: #37e3cf; color: #37e3cf; }
.live-bar .grow { flex: 1; }
.live-stage { padding: 14px; background: #070a12; }
.live-frame { position: relative; width: 100%; margin: 0 auto; border-radius: 6px; overflow: hidden; background: #0b101b; }
.live-frame canvas { display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; opacity: 0; transition: opacity .28s ease; }
.live-frame canvas.ready { opacity: 1; }
.live-frame canvas:active { cursor: grabbing; }
.live-frame img[data-fallback] { display: block; width: 100%; height: 100%; object-fit: contain; }
.live-frame img[data-fallback][hidden] { display: none; }
.live-boot { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 10px; font: 500 12px/1.4 "JetBrains Mono", monospace; color: #8c96ad; background: radial-gradient(circle at 50% 45%, #121929 0%, #0b101b 70%); pointer-events: none; transition: opacity .28s ease; }
.live-boot.gone { opacity: 0; visibility: hidden; display: none; }
.live-boot .spin { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #263149; border-top-color: #37e3cf; animation: lspin .8s linear infinite; }
@keyframes lspin { to { transform: rotate(360deg); } }
</style>
<script type="module" src="../../live-plug.js?v=004"></script>"""

AB_SCRIPT = """<script>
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


def live_plug_embed(slug: str, name: str, w: int, h: int, clip_idx: int, sp: dict) -> str:
    clips = ["Guitar DI", "Bass DI", "Drums", "Opal + Chime", "Lead DI"]
    cbtns = "".join(
        f'<button type="button" class="clipbtn{" on" if i == clip_idx else ""}" aria-pressed="{"true" if i == clip_idx else "false"}">{c}</button>'
        for i, c in enumerate(clips)
    )
    return (
        f'  <div class="live-plug" id="live-plug" data-slug="{slug}" data-clip="{clip_idx}" data-synth="0" '
        f'data-name="{E(name)}" data-price="{sp["price"]}" data-handle="{slug}" data-variant="{sp["variant_id"]}">'
        f'<div class="live-bar"><button type="button" data-play aria-pressed="false">▶ Play live WASM</button>'
        f'<div class="clips">{cbtns}</div><span class="grow"></span>'
        f'<select data-preset aria-label="Preset" style="visibility:hidden"></select>'
        f'<button type="button" class="byp" data-bypass aria-pressed="false">Wet</button></div>'
        f'<div class="live-stage"><div class="live-frame" style="aspect-ratio: {w} / {h}">'
        f'<canvas role="img" aria-label="{E(name)} interactive plugin interface"></canvas><div class="live-boot" role="status" aria-live="polite" data-boot><span class="spin" aria-hidden="true"></span>'
        f'<span>Loading {E(name)} in WebAssembly…</span></div>'
        f'<img data-fallback hidden src="../../img/plugins/{slug}.webp" width="{w}" height="{h}" alt="The {E(name)} plugin interface">'
        f'</div></div></div>\n{LIVE_PLUG_STYLE}'
    )


def rebuild_sitemap():
    disk_urls = []
    for p in sorted(REPO.rglob("index.html")):
        r = p.relative_to(REPO)
        if any(part.startswith(".") or part.startswith("_") for part in r.parts):
            continue
        if 'name="robots" content="noindex' in p.read_text(errors="ignore"):
            continue
        loc = f"{SITE}/" if str(r) == "index.html" else f"{SITE}/{r.parent}/"
        disk_urls.append(loc)
    disk_urls = sorted(set(disk_urls))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in disk_urls:
        lines.append(f"  <url><loc>{E(u)}</loc></url>")
    lines.append("</urlset>\n")
    (REPO / "sitemap.xml").write_text("\n".join(lines))
    print(f"Updated sitemap.xml with {len(disk_urls)} public URLs")


def main():
    shopify = json.loads((REPO / "_build" / "shopify_catalog.json").read_text())
    dm = json.loads((REPO / "_build" / "demo_manifest.json").read_text())
    pm = json.loads((REPO / "_build" / "plugin_media.json").read_text())

    bloom_vid = shopify["core"]["bloom"]["variant_id"]
    comp_vid = shopify["core"]["complete-studio"]["variant_id"]
    hl_vid = shopify["core"]["halflife"]["variant_id"]
    neural_vid = shopify["bundles"]["living-space-neural-fx"]["variant_id"]
    amp_vid = shopify["bundles"]["heavy-physical-rig"]["variant_id"]
    time_vid = shopify["bundles"]["time-tape-decay-suite"]["variant_id"]

    # Helper for Revenant Dry/Wet card
    rev_pd = dm["plugins"]["revenant"]
    rev_dry = next(d for d in rev_pd["demos"] if d["label"] == "DRY")
    rev_wet = next(d for d in rev_pd["demos"] if d["label"] != "DRY")
    rev_bars = "".join(f'<i style="--h:{h}%"></i>' for h in rev_wet["waveform"])
    rev_card = f"""  <article class="ab-card" style="--accent:#7aa3c8;margin:18px 0" data-wet="../../audio/demos/{E(rev_wet['file'])}" data-wet-wf="{','.join(map(str, rev_wet['waveform']))}" data-dry="../../audio/demos/{E(rev_dry['file'])}" data-dry-wf="{','.join(map(str, rev_dry['waveform']))}">
    <div class="ab-head"><b>Revenant · 96-Neuron Reservoir (Dry ↔ Full Wet)</b><a class="ab-plug" href="../../plugins/revenant/">Open PDP →</a></div>
    <div class="ab-mode"><span class="mode-pill wet" data-mode-pill>FULL WET</span><span class="mode-hint">Toggle DRY ↔ FULL WET mid-phrase</span></div>
    <div class="wf-bars" aria-hidden="true">{rev_bars}</div>
    <div class="wet-actions">
      <button type="button" data-wplay>▶ Play</button>
      <div class="ab-seg" role="group" aria-label="Dry / Wet toggle"><button type="button" class="seg-dry" data-set-dry="1" aria-pressed="false">DRY</button><button type="button" class="seg-wet on" data-set-dry="0" aria-pressed="true">FULL WET</button></div>
    </div>
  </article>"""

    # Helper for Halflife Dry/Wet card
    hl_demo = dm["halflife_demos"][0]
    hl_bars = "".join(f'<i style="--h:{h}%"></i>' for h in hl_demo["wet_wf"])
    hl_card = f"""  <article class="ab-card" style="--accent:#ffb547;margin:18px 0" data-wet="../../{E(hl_demo['wet'])}" data-wet-wf="{','.join(map(str, hl_demo['wet_wf']))}" data-dry="../../{E(hl_demo['dry'])}" data-dry-wf="{','.join(map(str, hl_demo['dry_wf']))}">
    <div class="ab-head"><b>{E(hl_demo['label'])}</b><a class="ab-plug" href="../../halflife/">Halflife →</a></div>
    <div class="ab-mode"><span class="mode-pill wet" data-mode-pill>FULL WET</span><span class="mode-hint">Toggle DRY ↔ 100× Stretched &amp; Decayed</span></div>
    <div class="wf-bars" aria-hidden="true">{hl_bars}</div>
    <div class="wet-actions">
      <button type="button" data-wplay>▶ Play</button>
      <div class="ab-seg" role="group" aria-label="Dry / Wet toggle"><button type="button" class="seg-dry" data-set-dry="1" aria-pressed="false">DRY</button><button type="button" class="seg-wet on" data-set-dry="0" aria-pressed="true">FULL WET</button></div>
    </div>
  </article>"""

    engram_w = pm["engram"]["w"]
    engram_h = pm["engram"]["h"]
    anvil_w = pm["anvil"]["w"]
    anvil_h = pm["anvil"]["h"]

    posts = [
        {
            "slug": "audio-thread-never-waits",
            "date": "2026-12-18",
            "kicker": "Systems & Engine Architecture · 6 min read",
            "title": "Why a DAW's Audio Thread Can Never Wait: Lock-Free Rust at 32 Samples",
            "desc": "At 32 samples and 44.1 kHz, your audio callback has 725 microseconds. Here is how Bloom DAW runs 200 tracks in Rust without locks, allocations, or dropouts.",
            "h1": "Why the Audio Thread Never Waits",
            "h1em": "lock-free real-time Rust at a 32-sample buffer",
            "crumb": "Audio Thread Architecture",
            "image": f"{SITE}/img/bloom-preview.png",
            "body": f"""  <p class="meta">Published December 18, 2026 · Systems &amp; DSP Engineering · By Ryan Bahan</p>
  <p class="answer">At a 32-sample hardware buffer and 44.1 kHz, the operating system hands your DAW <strong>725 microseconds</strong> to compute every track, synth, neural amp model, send, and master limiter. Miss that deadline once and the speaker cone clicks.</p>
  <h2>The 725-microsecond rule</h2>
  <p>Most application software optimizes for <em>average</em> throughput. If a garbage collector pauses for 4 milliseconds or a mutex contends on a logging queue, nobody notices in a web server or UI thread. On a CoreAudio, WASAPI, or ALSA real-time callback, average throughput means nothing: only your <strong>worst-case tail latency</strong> exists.</p>
  <p>When we started building <a href="../../bloom/">Bloom DAW</a> and the 31 plugins in the <a href="https://github.com/bitdepth-audio/stave">Stave Rust framework</a>, we enforced four non-negotiable invariants on the audio thread:</p>
  <ul class="feats">
    <li><span class="fn">01</span><strong>Zero heap allocations.</strong> No <code>Box::new</code>, no <code>Vec::push</code>, no string formatting. System allocators acquire internal locks that can block behind a background thread.</li>
    <li><span class="fn">02</span><strong>Zero mutexes or rwlocks.</strong> Even an uncontended <code>Mutex::try_lock</code> invites priority inversion if a UI thread holds the lock while preempted by the scheduler.</li>
    <li><span class="fn">03</span><strong>Zero syscalls or file I/O.</strong> Disk streaming, sample decoding, IR loading, and NAM weight swaps happen on worker threads and cross over via lock-free SPSC ring buffers.</li>
    <li><span class="fn">04</span><strong>Silent plugins sleep automatically.</strong> When a track's input and tail energy drop below the noise floor (-120 dBFS) for its decay window, the graph suspends that node's DSP callback until new MIDI or audio arrives.</li>
  </ul>
  <h2>How UI, MCP, and DSP talk without touching a lock</h2>
  <p>Every parameter in a Bitdepth plugin lives in pre-allocated atomic storage paired with a one-pole smoother on the audio thread. Graph edits—adding an instance of <a href="../../plugins/anvil/">Anvil</a>, routing a hardware send, or letting Claude arrange 16 bars headless over <a href="../../mcp/"><code>bloom-mcp</code></a>—compile a new immutable execution schedule off-thread and swap a single pointer at the top of the next 32-sample quantum. The old graph topology returns over a garbage-collection ring buffer to be dropped safely on a non-realtime worker.</p>
  <pre><code>// Simplified real-time quantum boundary: swap schedule, zero locks, zero allocs
if let Some(next_plan) = self.plan_rx.pop() {{
    let retired = core::mem::replace(&amp;mut self.active_plan, next_plan);
    let _ = self.retire_tx.push(retired); // dropped on background thread
}}
self.active_plan.process_quantum(frames, &amp;self.param_arena);</code></pre>
  <h2>What that buys in practice</h2>
  <p>Benchmarked on Apple Silicon at a <strong>32-sample buffer</strong>, Bloom records 100 live tracks while playing back 100 more with zero xruns. And because the exact same no-alloc Rust DSP crates compile to <code>wasm32-unknown-unknown</code> inside an <code>AudioWorkletProcessor</code>, you can audition the real DAW and all 31 plugins directly in your browser before installing a byte.</p>
  <div class="pdp-buy" style="margin-top:28px">
    <div class="pdp-buy-info">
      <span class="pdp-badge">Try Free in Browser · Or Unlock Native Desktop</span>
      <h3 class="pdp-title">Run Bloom Live or Get All 31 VST3/CLAP Plugins</h3>
      <p class="pdp-sub">Test the real WebAssembly engine right now, or grab Bloom DAW + all 31 cross-platform VST3/CLAP plugins for $19 Founder Tier ($39 Complete Studio with Halflife).</p>
    </div>
    <div class="pdp-actions">
      <a class="ghost" href="../../bloom/try/">Launch Browser DAW ($0)</a>
      <a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">Bloom + 31 Plugins · $19</a>
    </div>
  </div>""",
        },
        {
            "slug": "attention-reverb-and-reservoir-fx",
            "date": "2026-12-18",
            "kicker": "Neural DSP & Spatial Design · 7 min read · Interactive WASM",
            "title": "Softmax Attention & 96-Neuron Reservoirs on the Audio Thread: Inside Engram & Revenant",
            "desc": "How Engram uses softmax attention to recall earlier chords inside a reverb tank, and how Revenant trains a 96-neuron reservoir live. Play Engram in WASM.",
            "h1": "Attention Reverb & Reservoir FX",
            "h1em": "real-time neural memory inside Engram and Revenant",
            "crumb": "Attention Reverb & Reservoir FX",
            "image": f"{SITE}/img/plugins/engram.webp",
            "body": f"""  <p class="meta">Published December 18, 2026 · Neural DSP Anatomy · Live WebAssembly Instrument Below</p>
  <p class="answer">Most "AI audio" tools run massive offline cloud models that spit out finished MP3 slop. We wanted the opposite: tiny, deterministic neural structures running inside your real-time VST3/CLAP insert at zero latency—reacting only to the notes <em>you</em> play.</p>
  <h2>Play Engram live right here (WebAssembly)</h2>
  <p>Click <strong>▶ Play live WASM</strong> below, switch between <em>Guitar DI</em> and <em>Opal + Chime</em>, and drag the <code>RECALL</code>, <code>FOCUS</code>, and <code>SPACE</code> controls on the hardware face:</p>
{live_plug_embed("engram", "Engram", engram_w, engram_h, 3, shopify["plugins"]["engram"])}
  <h2>How Engram remembers what you played</h2>
  <p>An ordinary algorithmic reverb—like <a href="../../plugins/vault/">Vault</a>—feeds your input into delay lines mixed by a unitary Hadamard or Householder matrix. Once energy decays out of the loop, the room forgets it ever happened.</p>
  <p><a href="../../plugins/engram/">Engram</a> pairs a 16-node spatial room with a fixed-size circular associative memory bank. Every few milliseconds, a lightweight spectral-chroma descriptor extracts a 12-pitch-class key vector <code>k_t</code> alongside a grain window <code>v_t</code> of your incoming signal. When you play a new phrase, the current chroma query <code>q</code> scores every stored memory slot via scaled dot-product softmax attention:</p>
  <pre><code>// Fixed-capacity associative recall: zero heap allocations on the audio thread
score[i] = dot(query_chroma, bank_keys[i]) * inv_temp; // FOCUS sets temperature
weights  = softmax_fixed(score);                       // sharp recall vs dreamy wash
injection = sum_i(weights[i] * read_grain(bank_audio[i]));</code></pre>
  <p>Turn <code>FOCUS</code> up (low softmax temperature) and playing an A-minor dyad pulls back the exact high-harmonic shimmer from the A-minor chord you played eight bars ago, injecting it into the reverb tank's early reflections. Turn <code>FOCUS</code> down and the attention distribution flattens into a warm harmonic cloud.</p>
  <h2>Revenant: a 96-neuron reservoir that dreams when you stop</h2>
  <p>Where Engram uses attention over explicit memory slots, <a href="../../plugins/revenant/">Revenant</a> embeds a <strong>96-neuron Echo State Network (reservoir computer)</strong> with fixed sparse recurrent weights near the edge of chaos (spectral radius ≈ 0.98) and fast online readout weights updated sample-by-sample while you play.</p>
{rev_card}
{AB_SCRIPT}
  <p>While signal is present, Revenant minimizes prediction error against your envelope and harmonic trajectory. The moment you mute your strings, the readout feeds back into the reservoir loop—causing the network to autonomously hallucinate ("dream") continuations of the timbre and rhythm it just learned.</p>
  <div class="pdp-buy" style="margin-top:28px">
    <div class="pdp-buy-info">
      <span class="pdp-badge">VST3 &amp; CLAP · macOS · Windows · Linux · Zero DRM</span>
      <h3 class="pdp-title">Living Space &amp; Neural FX Bundle — $29 <s>$85</s></h3>
      <p class="pdp-sub">Get Engram, Revenant, Aeolian (12-string sympathetic harp), Smear, and Vault for $29 — or unlock all 31 Bitdepth plugins + Bloom DAW for $19 Founder Tier.</p>
    </div>
    <div class="pdp-actions">
      <a class="ghost" href="{SHOP}/cart/{neural_vid}:1?payment=shop_pay">Neural Space Rack · $29</a>
      <a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">All 31 Plugins + Bloom · $19</a>
    </div>
  </div>""",
        },
        {
            "slug": "dual-path-high-gain-and-physical-cabs",
            "date": "2026-12-18",
            "kicker": "Guitar DSP & Mix Engineering · 6 min read · Interactive WASM",
            "title": "Why High-Gain Guitar Mixes Turn to Mud: Dual-Path Saturation in Anvil & Physical Cabinets in Tolex",
            "desc": "Why drop-tuned guitars smear under high gain, how Anvil crossfades dual saturation paths, and why Tolex models speaker physics instead of static IRs.",
            "h1": "High-Gain Clarity Without Thin Low End",
            "h1em": "dual-path saturation in Anvil & physical cabinets in Tolex",
            "crumb": "High-Gain & Physical Cabs",
            "image": f"{SITE}/img/plugins/anvil.webp",
            "body": f"""  <p class="meta">Published December 18, 2026 · Guitar &amp; Mix Engineering · Live WebAssembly Amp Below</p>
  <p class="answer">Every modern metal and heavy rock mixer knows the paradox: if you cut 120 Hz before a tube amp with a Tube Screamer, the pick attack gets tight—but single-note chugs lose their chest-punch. Leave the lows in, and intermodulation turns Drop-C chords into mush.</p>
  <h2>Test Anvil's FOCUS &amp; DROP controls live (WebAssembly)</h2>
  <p>Hit <strong>▶ Play live WASM</strong> on <em>Guitar DI</em> below and sweep <code>FOCUS</code> from <code>0</code> (single classic tube path) to <code>1</code> (dual-path tight saturation), then engage <code>DROP</code> or <code>COLLAPSE</code>:</p>
{live_plug_embed("anvil", "Anvil", anvil_w, anvil_h, 0, shopify["plugins"]["anvil"])}
  <h2>The physics of low-tuned mud: intermodulation distortion</h2>
  <p>When two frequencies <code>f1</code> and <code>f2</code> hit a nonlinear triode stage together, waveshaping doesn't just add harmonics (<code>2f1</code>, <code>3f1</code>)—it generates sum and difference tones (<code>f2 - f1</code>, <code>2f1 - f2</code>). When a low Drop-A fundamental (55 Hz) modulates the Gain stage alongside a 2.5 kHz pick transient, the 55 Hz excursion drags the operating bias point up and down, amplitude-modulating your high frequencies at 55 times per second. That is the furry, indistinct smear engineers spend hours trying to notch out.</p>
  <p><a href="../../plugins/anvil/">Anvil</a> solves this at the circuit topology level:</p>
  <ul class="feats">
    <li><span class="fn">01</span><strong>Dual Complete Rigs (<code>FOCUS</code>).</strong> Path A models an honest cascaded high-gain tube head where lows and highs saturate together. Path B separates low-frequency weight from upper-mid bite before nonlinear clipping and recombines them phase-coherently at the power-amp transformer.</li>
    <li><span class="fn">02</span><strong>Zero-Latency Intermodulation Sub (<code>SUB</code>).</strong> Instead of a pitch tracker that glitches on fast palm-muted 16ths and dissonant minor seconds, Anvil derives the octave below a power chord directly from the fifth's quadratic difference product (<code>3f/2 - f = f/2</code>)—always in tune, zero samples of latency.</li>
    <li><span class="fn">03</span><strong>Physical Speaker Nonlinearity (<a href="../../plugins/tolex/">Tolex</a>).</strong> Static convolution IRs are 100% linear: a quiet pick tap and a 100-watt palm mute produce the exact same frequency curve. Tolex models voice-coil excursion, cone breakup, sealed vs. open-back air compliance, and off-axis mic placement dynamically.</li>
  </ul>
  <p>No guitar within reach? Put <a href="../../plugins/alnico/">Alnico</a>—our zero-sample two-polarization waveguide guitar &amp; bass DI—directly in front of Anvil and Tolex to write Drop-C riffs from any MIDI keyboard.</p>
  <div class="pdp-buy" style="margin-top:28px">
    <div class="pdp-buy-info">
      <span class="pdp-badge">Heavy &amp; Physical Guitar Rig · VST3 &amp; CLAP</span>
      <h3 class="pdp-title">6-Plugin Guitar &amp; Amp Rig ($29) or Full Studio ($19)</h3>
      <p class="pdp-sub">Get Anvil, Halo, Tolex, Strata (5-state ADAA fuzz), Replica (NAM + IR loader), and Alnico together in the Heavy &amp; Physical Rig ($29), standalone ($19.99), or with Bloom + all 31 plugins ($19).</p>
    </div>
    <div class="pdp-actions">
      <a class="ghost" href="{SHOP}/cart/{amp_vid}:1?payment=shop_pay">Guitar Rig (6 Plugins) · $29</a>
      <a class="btn" href="{SHOP}/cart/{bloom_vid}:1?payment=shop_pay">Bloom + All 31 Plugins · $19</a>
    </div>
  </div>""",
        },
        {
            "slug": "paulstretch-and-seven-tape-decays",
            "date": "2026-12-18",
            "kicker": "Sound Design & Tape Physics · 5 min read · Audio A/B",
            "title": "100× Time-Stretching Without Digital Glass: Paulstretch & Seven Tape Decay Circuits in Halflife",
            "desc": "Why raw paulstretch sounds sterile at 60x–100x, and how Halflife pairs phase-randomized spectral stretching with 7 progressive tape-wear circuits on Mac.",
            "h1": "100× Stretch & Progressive Tape Decay",
            "h1em": "turning 5-second stems into 8-minute oxide drones in Halflife",
            "crumb": "100× Paulstretch & Tape Decay",
            "image": f"{SITE}/img/halflife.webp",
            "body": f"""  <p class="meta">Published December 18, 2026 · Sound Design &amp; Ambient Production · Free 24-bit WAV Pack Included</p>
  <p class="answer">Stretch a 5-second brass stab 60× in a standard DAW elastique or granular algorithm and you hear metallic phase-locking or machine-gun grain boundaries. Stretch it with Paul Nasca's <em>paulstretch</em> algorithm and it becomes glass—smooth, infinite, and sometimes <em>too</em> digital.</p>
  <h2>Hear Dry Source vs. 100× Stretched &amp; Tape-Worn</h2>
{hl_card}
{AB_SCRIPT}
  <h2>Why raw paulstretch sounds like frozen glass</h2>
  <p>Paulstretch works by taking large overlapping FFT windows (often 0.25s to 2s wide), keeping every bin's exact spectral magnitude, and replacing the phase array with uniform random phases in <code>[0, 2π)</code> before inverse-FFT overlap-adding. Because inter-bin phase relationships are destroyed on every hop, sharp transients dissolve into stationary, beating harmonic clouds.</p>
  <p>The catch? Real acoustic spaces and physical media never stay spectrally static over ten minutes. A frozen FFT magnitude spectrum sits still in the upper mids, creating ear fatigue ("digital glass") underneath vocals or dialogue.</p>
  <h2>Progressive wear: start clean, end falling apart</h2>
  <p>We built <a href="../../halflife/">Halflife</a> ($9.99 standalone Mac app) around one core idea: <strong>time-stretching and physical medium decay belong in the same render pass</strong>. Halflife gives you independent <code>START</code> and <code>END</code> wear controls feeding seven switchable analog degradation circuits:</p>
  <ul>
    <li><strong>Saturate &amp; Dull:</strong> Soft magnetic hysteresis compression paired with progressive head-gap azimuth high-frequency roll-off as the render ages.</li>
    <li><strong>Wow &amp; Flutter:</strong> Slow asymmetric capstan drift plus high-rate scrape flutter that breaks up stationary FFT partials into organic chorus movement.</li>
    <li><strong>Hiss, Hum &amp; Dropouts:</strong> Bias noise floor, 60 Hz transformer harmonics, and stochastic oxide flaking that momentarily carves asymmetric notches across the stereo field.</li>
  </ul>
  <p>Want free raw material right now? Download all 12 public-domain archival renders in <a href="../../halflife/#destroyed"><strong>Halflife – Destroyed</strong> (free 124 MB 24-bit WAV pack)</a>, or grab Halflife standalone below.</p>
  <div class="pdp-buy" style="margin-top:28px">
    <div class="pdp-buy-info">
      <span class="pdp-badge">Apple-Notarized macOS App · Or Complete Studio Suite</span>
      <h3 class="pdp-title">Get Halflife ($9.99) or Complete Studio ($39)</h3>
      <p class="pdp-sub">Buy Halflife standalone ($9.99), bundle it with 6 physical tape/delay VST3/CLAP plugins in Time, Tape &amp; Decay Suite ($29), or get Bitdepth Complete Studio ($39).</p>
    </div>
    <div class="pdp-actions">
      <a class="btn" href="{SHOP}/cart/{hl_vid}:1?payment=shop_pay">Buy Halflife · $9.99</a>
      <a class="ghost" href="{SHOP}/cart/{time_vid}:1?payment=shop_pay">Tape &amp; Decay Suite · $29</a>
      <a class="ghost" href="{SHOP}/cart/{comp_vid}:1?payment=shop_pay">Complete Studio · $39</a>
    </div>
  </div>""",
        },
    ]

    blog_dir = REPO / "blog"
    blog_dir.mkdir(parents=True, exist_ok=True)

    # Write individual post pages
    cards_html = []
    rss_items = []
    for post in posts:
        pslug = post["slug"]
        full_slug = f"blog/{pslug}"
        purl = f"{SITE}/{full_slug}/"
        pdir = blog_dir / pslug
        pdir.mkdir(parents=True, exist_ok=True)

        ld_article = {
            "@type": "BlogPosting",
            "@id": f"{purl}#article",
            "headline": post["title"],
            "description": post["desc"],
            "datePublished": post["date"],
            "dateModified": post["date"],
            "image": post["image"],
            "author": {"@type": "Person", "name": "Ryan Bahan", "url": SITE},
            "publisher": {"@type": "Organization", "name": "Bitdepth Audio", "url": SITE},
            "mainEntityOfPage": purl,
        }
        next_links = "".join(
            f'<li><a href="../{other["slug"]}/"><strong>{E(other["h1"])}</strong></a> — {E(other["desc"])}</li>'
            for other in posts if other["slug"] != pslug
        )
        full_body = (
            post["body"]
            + f'\n  <h2>More from the Bitdepth DSP Blog</h2>\n  <ul>{next_links}</ul>\n'
            + '  <p><a href="../">← All DSP &amp; Production Articles</a></p>'
        )
        out = page(
            slug=full_slug,
            title=f"{post['title']} | Bitdepth Audio",
            desc=post["desc"],
            h1=post["h1"],
            h1em=post["h1em"],
            crumb=post["crumb"],
            body=full_body,
            ld=[ld_article],
            root="../../",
            parents=[("Blog", "blog")],
        )
        # Swap og:image / twitter:image to post-specific image
        out = out.replace(f"{SITE}/img/og.png", post["image"])
        (pdir / "index.html").write_text(out)

        cards_html.append(f"""    <a class="blog-card" href="{pslug}/">
      <div class="blog-meta">{E(post['date'])} · {E(post['kicker'])}</div>
      <h2>{E(post['title'])}</h2>
      <p>{E(post['desc'])}</p>
    </a>""")

        rss_items.append(f"""    <item>
      <title>{E(post['title'])}</title>
      <link>{purl}</link>
      <guid>{purl}</guid>
      <pubDate>Fri, 18 Dec 2026 12:00:00 GMT</pubDate>
      <description>{E(post['desc'])}</description>
    </item>""")

    # Write /blog/index.html
    index_desc = "Deep-dive DSP engineering, real-time Rust audio architecture, neural reverb, physical amp modeling, and sound-design guides from Bitdepth Audio."
    index_body = f"""  <p class="answer">Real-time Rust DSP notes, circuit &amp; neural architectures, and mix engineering guides — with live playable WebAssembly instruments inside the articles. <a href="feed.xml">RSS Feed</a>.</p>
  <div class="blog-grid">
{chr(10).join(cards_html)}
  </div>"""

    index_ld = {
        "@type": "Blog",
        "@id": f"{SITE}/blog/#blog",
        "name": "Bitdepth Audio DSP & Producer Blog",
        "description": index_desc,
        "url": f"{SITE}/blog/",
        "publisher": {"@type": "Organization", "name": "Bitdepth Audio", "url": SITE},
    }
    blog_index_html = page(
        slug="blog",
        title="DSP Engineering & Producer Blog | Bitdepth Audio",
        desc=index_desc,
        h1="Engineering & DSP Blog",
        h1em="lock-free Rust, physical modeling & neural audio",
        crumb="Blog",
        body=index_body,
        ld=[index_ld],
        root="../",
    )
    blog_index_html = blog_index_html.replace(
        "</head>",
        f'<link rel="alternate" type="application/rss+xml" title="Bitdepth Audio DSP Blog" href="{SITE}/blog/feed.xml">\n</head>',
        1,
    )
    (blog_dir / "index.html").write_text(blog_index_html)

    # Write /blog/feed.xml
    rss_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Bitdepth Audio — DSP &amp; Producer Blog</title>
    <link>{SITE}/blog/</link>
    <description>{E(index_desc)}</description>
    <language>en-us</language>
    <atom:link href="{SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
{chr(10).join(rss_items)}
  </channel>
</rss>
"""
    (blog_dir / "feed.xml").write_text(rss_xml)
    print(f"Wrote /blog/ index, feed.xml, and {len(posts)} interactive articles")
    rebuild_sitemap()


if __name__ == "__main__":
    main()
