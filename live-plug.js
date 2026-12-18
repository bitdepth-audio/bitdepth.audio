(async function () {
  const host = document.getElementById("live-plug");
  if (!host) return;

  const slug = host.dataset.slug;
  const isSynth = host.dataset.synth === "1";
  const wasmBase = host.dataset.wasm || "../../wasm/bloom_web";
  const workletUrl = host.dataset.worklet || "../../wasm-worklet.js?v=003";
  const procName = host.dataset.proc || "stave-rack-processor";
  const arp = host.dataset.arp === "low"
    ? [50, 57, 60, 64, 53, 57, 60, 64, 48, 55, 60, 62, 55, 59, 62, 67]
    : [62, 69, 72, 76, 65, 69, 72, 76, 60, 67, 72, 74, 67, 71, 74, 79];
  const vel = Number(host.dataset.vel || 100);

  const CLIPS = [
    ["gtr", "Guitar DI", "../../audio/fg-gtr-dry.mp4"],
    ["bass", "Bass DI", "../../audio/fg-bass-dry.mp4"],
    ["drums", "Drums", "../../audio/fg-drums-dry.mp4"],
    ["synth", "Opal + Chime", "../../audio/fg-synth-dry.mp4"],
    ["lead", "Lead DI", "../../audio/fg-lead-dry.mp4"],
  ];

  const bar = host.querySelector(".live-bar");
  const playBtn = bar.querySelector("[data-play]");
  const bypBtn = bar.querySelector("[data-bypass]");
  const presetSel = bar.querySelector("[data-preset]");
  const clipsEl = bar.querySelector(".clips");
  const canvas = host.querySelector("canvas");
  const boot = host.querySelector("[data-boot]");
  const fallback = host.querySelector("[data-fallback]");
  const playLabel = playBtn ? (playBtn.textContent || "▶ Play clip") : "▶ Play clip";

  let mod, plugin;
  try {
    const [wasmBuf, jsMod] = await Promise.all([
      fetch(`${wasmBase}_bg.wasm?v=002`).then((r) => r.arrayBuffer()),
      import(`${wasmBase}.js?v=002`),
    ]);
    mod = await WebAssembly.compile(wasmBuf);
    await jsMod.default({ module_or_path: mod });
    plugin = new jsMod.WebPlugin(slug);
    if (!plugin.has_face()) throw new Error("no face");
  } catch (_) {
    if (boot) boot.classList.add("gone");
    if (fallback) fallback.hidden = false;
    return;
  }

  const fw = plugin.face_width(), fh = plugin.face_height();
  const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const pw = Math.max(1, Math.ceil(fw * scale)), ph = Math.max(1, Math.ceil(fh * scale));
  canvas.width = pw; canvas.height = ph;
  const c2d = canvas.getContext("2d");
  const rgba = new Uint8ClampedArray(pw * ph * 4);
  const imgData = new ImageData(rgba, pw, ph);

  const nParams = plugin.param_count();
  const defaults = new Float32Array(nParams);
  for (let i = 0; i < nParams; i++) defaults[i] = plugin.param_get(i);
  const snap = new Float32Array(defaults);

  let ctx = null, worklet = null, audioPromise = null;
  let srcNode = null, midiTimer = null, lastNote = -1, step = 0;
  let playing = false, bypass = false, activeClip = Number(host.dataset.clip || 0);
  let clipGen = 0;
  const bufferPromises = {};
  const LOOP = 32 * (60 / 92);

  let lastFacePreset = typeof plugin.last_preset === "function" ? plugin.last_preset() : -1;
  let dirty = true;

  function applyPreset(idx, sendToWorklet = true) {
    for (let i = 0; i < nParams; i++) plugin.param_set(i, defaults[i]);
    plugin.set_preset(idx);
    lastFacePreset = typeof plugin.last_preset === "function" ? plugin.last_preset() : idx;
    if (presetSel) presetSel.value = String(idx);
    for (let i = 0; i < nParams; i++) snap[i] = plugin.param_get(i);
    dirty = true;
    if (sendToWorklet && worklet) {
      if (isSynth && lastNote >= 0) {
        worklet.port.postMessage({ type: "midi", slot: 0, status: 0x80, data1: lastNote, data2: 0 });
        lastNote = -1;
      }
      worklet.port.postMessage({ type: "params", slot: 0, values: snap.slice() });
      if (playing && ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    }
  }

  const pc = plugin.preset_count();
  let initPreset = 0;
  for (let i = 0; i < pc; i++) {
    const nm = plugin.preset_name(i) || ("Preset " + (i + 1));
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = nm;
    presetSel.appendChild(opt);
    if (i === 0 && /^init$/i.test(nm.trim()) && pc > 1) initPreset = 1;
  }
  if (pc > 0) {
    applyPreset(initPreset, false);
  }
  presetSel.style.visibility = pc ? "visible" : "hidden";
  if (!pc) presetSel.style.display = "none";

  function pushChanged() {
    if (typeof plugin.last_preset === "function") {
      const fp = plugin.last_preset();
      if (fp >= 0 && fp !== lastFacePreset) {
        applyPreset(fp, true);
        return;
      }
    }
    for (let i = 0; i < nParams; i++) {
      const v = plugin.param_get(i);
      if (Math.abs(v - snap[i]) > 1e-5) {
        snap[i] = v;
        dirty = true;
        if (worklet) worklet.port.postMessage({ type: "param", slot: 0, idx: i, value: v });
      }
    }
  }

  function ensureAudio() {
    if (audioPromise) return audioPromise;
    audioPromise = (async () => {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        await ctx.audioWorklet.addModule(workletUrl);
        worklet = new AudioWorkletNode(ctx, procName, {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [2],
        });
        let readyResolve;
        const readyPromise = new Promise((res) => { readyResolve = res; });
        worklet.port.onmessage = (ev) => {
          const m = ev.data;
          if (!m) return;
          if (m.type === "ready") {
            readyResolve();
          } else if (m.type === "taps" && typeof plugin.set_tap === "function") {
            for (const [nm, val] of m.taps) plugin.set_tap(nm, val);
            dirty = true;
          } else if (m.type === "error") {
            console.error("AudioWorklet:", m.message);
          }
        };
        worklet.port.postMessage({ type: "init", module: mod, slugs: [slug] });
        await readyPromise;
        worklet.connect(ctx.destination);
        worklet.port.postMessage({ type: "params", slot: 0, values: snap.slice() });
        if (bypass) worklet.port.postMessage({ type: "bypass", slot: 0, bypass: true });
      } catch (err) {
        audioPromise = null;
        if (ctx) { try { ctx.close(); } catch (_) {} ctx = null; }
        worklet = null;
        throw err;
      }
    })();
    return audioPromise;
  }

  function stopSource() {
    if (srcNode) {
      try { srcNode.stop(); } catch (_) {}
      try { srcNode.disconnect(); } catch (_) {}
      srcNode = null;
    }
  }

  function stopSynth() {
    if (midiTimer) { clearInterval(midiTimer); midiTimer = null; }
    if (worklet && lastNote >= 0) {
      worklet.port.postMessage({ type: "midi", slot: 0, status: 0x80, data1: lastNote, data2: 0 });
      lastNote = -1;
    }
  }

  function getDecodedBuffer(url) {
    if (!bufferPromises[url]) {
      bufferPromises[url] = fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.arrayBuffer();
        })
        .then((ab) => ctx.decodeAudioData(ab))
        .catch((err) => {
          delete bufferPromises[url];
          throw err;
        });
    }
    return bufferPromises[url];
  }

  async function startClip(idx) {
    const gen = ++clipGen;
    activeClip = idx;
    clipsEl.querySelectorAll(".clipbtn").forEach((b, i) => b.classList.toggle("on", i === idx));
    if (!playing) return;
    await ensureAudio();
    if (gen !== clipGen || !playing) return;
    if (ctx.state === "suspended") {
      await ctx.resume();
      if (gen !== clipGen || !playing) return;
    }
    if (isSynth) {
      stopSynth();
      const tick = () => {
        if (!playing || !worklet) return;
        if (lastNote >= 0) worklet.port.postMessage({ type: "midi", slot: 0, status: 0x80, data1: lastNote, data2: 0 });
        const n = arp[step++ % arp.length];
        lastNote = n;
        worklet.port.postMessage({ type: "midi", slot: 0, status: 0x90, data1: n, data2: vel });
      };
      tick();
      midiTimer = setInterval(tick, 326);
      return;
    }
    const [, , url] = CLIPS[idx] || CLIPS[0];
    const b = await getDecodedBuffer(url);
    if (gen !== clipGen || !playing) return;
    stopSource();
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.loop = true;
    const lead = Math.max(0, b.duration - LOOP);
    s.loopStart = lead;
    s.loopEnd = lead + LOOP;
    s.connect(worklet);
    s.start(ctx.currentTime + 0.02, lead);
    srcNode = s;
  }

  clipsEl.querySelectorAll(".clipbtn").forEach((b, idx) => {
    b.addEventListener("click", () => { startClip(idx).catch((err) => console.error(err)); });
  });

  playBtn.addEventListener("click", async () => {
    playing = !playing;
    playBtn.classList.toggle("on", playing);
    playBtn.textContent = playing ? "■ Stop" : playLabel;
    dirty = true;
    if (playing) {
      try {
        await startClip(activeClip);
      } catch (err) {
        console.error(err);
        playing = false;
        playBtn.classList.remove("on");
        playBtn.textContent = playLabel;
      }
    } else {
      clipGen++;
      stopSynth();
      stopSource();
    }
  });

  bypBtn.addEventListener("click", () => {
    bypass = !bypass;
    bypBtn.classList.toggle("on", bypass);
    bypBtn.textContent = bypass ? "Dry (Bypass)" : "Wet";
    if (worklet) worklet.port.postMessage({ type: "bypass", slot: 0, bypass });
  });

  presetSel.addEventListener("change", () => {
    applyPreset(Number(presetSel.value), true);
  });

  function coords(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * (fw / r.width), (e.clientY - r.top) * (fh / r.height)];
  }

  let dragging = false;
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    const [x, y] = coords(e);
    plugin.pointer_down(x, y, e.shiftKey, e.detail || 1);
    dirty = true;
    pushChanged();
  });
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = coords(e);
    if (dragging) {
      plugin.pointer_drag(x, y, e.shiftKey);
      dirty = true;
      pushChanged();
    } else if (plugin.pointer_move(x, y)) {
      dirty = true;
    }
  });
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    plugin.pointer_up();
    dirty = true;
    pushChanged();
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("lostpointercapture", endDrag);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const [x, y] = coords(e);
    plugin.wheel(x, y, -e.deltaY * 0.05, e.shiftKey);
    dirty = true;
    pushChanged();
  }, { passive: false });

  let shown = false, lastDraw = 0;
  function draw(now) {
    const minGap = shown ? (playing ? 50 : 180) : 0;
    if (dirty || now - lastDraw >= minGap) {
      lastDraw = now;
      dirty = false;
      if (plugin.render_face(scale, now / 1000, rgba)) {
        c2d.putImageData(imgData, 0, 0);
        if (!shown) {
          shown = true;
          canvas.classList.add("ready");
          if (boot) boot.classList.add("gone");
        }
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
