import "./worklet-polyfill.js";
import { initSync, WebRack } from "./wasm-splinter/splinter_web.js?v=002";

class StaveRackProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.rack = null;
    this.inL = new Float32Array(128);
    this.inR = new Float32Array(128);
    this.outL = new Float32Array(128);
    this.outR = new Float32Array(128);
    this._tapTick = 0;

    this._slugs = [];
    this._lastValues = null;
    this._bypass = false;
    this._recoverCooldown = 0;

    this.port.onmessage = (e) => {
      const msg = e.data;
      try {
        if (msg.type === "init") {
          initSync({ module: msg.module });
          this.rack = new WebRack();
          this.rack.prepare(sampleRate, 128);
          this._slugs = Array.isArray(msg.slugs) ? msg.slugs.slice() : [];
          this._lastValues = null;
          if (this._slugs.length) this._loadChain(this._slugs, msg.params || []);
          this.port.postMessage({ type: "ready", slots: this.rack.slot_count() });
        } else if (msg.type === "chain" && this.rack) {
          this._slugs = Array.isArray(msg.slugs) ? msg.slugs.slice() : [];
          this._lastValues = null;
          this._loadChain(this._slugs, msg.params || []);
        } else if (msg.type === "params" && this.rack && msg.values) {
          const vals = msg.values;
          this._lastValues = Float32Array.from(vals);
          for (let i = 0; i < vals.length; i++) {
            this.rack.slot_param_set(msg.slot, i, vals[i]);
          }
        } else if (msg.type === "param" && this.rack) {
          this.rack.slot_param_set(msg.slot, msg.idx, msg.value);
          if (this._lastValues && msg.slot === 0 && msg.idx >= 0 && msg.idx < this._lastValues.length) {
            this._lastValues[msg.idx] = msg.value;
          }
        } else if (msg.type === "preset" && this.rack) {
          this.rack.slot_set_preset(msg.slot, msg.preset);
        } else if (msg.type === "bypass" && this.rack) {
          this._bypass = !!msg.bypass;
          this.rack.set_bypass(msg.slot, this._bypass);
        } else if (msg.type === "midi" && this.rack) {
          this.rack.slot_midi(msg.slot, msg.status, msg.data1, msg.data2);
        }
      } catch (err) {
        this.port.postMessage({ type: "error", message: String(err && err.stack ? err.stack : err) });
      }
    };
  }

  _recover(err) {
    if (this._recoverCooldown > 0 || !this.rack || !this._slugs.length) return;
    this._recoverCooldown = 375;
    this.port.postMessage({ type: "error", message: "PROCESS_RECOVER: " + String(err && err.stack ? err.stack : err) });
    try {
      this._loadChain(this._slugs, []);
      if (this._lastValues) {
        for (let i = 0; i < this._lastValues.length; i++) {
          this.rack.slot_param_set(0, i, this._lastValues[i]);
        }
      }
      if (this._bypass) this.rack.set_bypass(0, true);
    } catch (recErr) {
      this.port.postMessage({ type: "error", message: "RECOVER_FAIL: " + String(recErr) });
    }
  }

  _loadChain(slugs, params) {
    this.rack.clear();
    for (let i = 0; i < slugs.length; i++) {
      try {
        this.rack.push(slugs[i]);
        const p = params[i];
        if (p) {
          for (const [idx, val] of p) this.rack.slot_param_set(i, idx, val);
        }
      } catch (err) {
        this.port.postMessage({
          type: "error",
          message: "Failed to load plugin '" + slugs[i] + "': " + String(err),
        });
      }
    }
  }

  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (!output || !output.length) return true;

    const frames = output[0].length;
    if (this.inL.length < frames) {
      this.inL = new Float32Array(frames);
      this.inR = new Float32Array(frames);
      this.outL = new Float32Array(frames);
      this.outR = new Float32Array(frames);
    }

    const inL = input && input[0] ? input[0] : this.inL.fill(0);
    const inR = input && input[1] ? input[1] : inL;

    if (!this.rack || this.rack.slot_count() === 0) {
      output[0].set(inL);
      if (output[1]) output[1].set(inR);
      return true;
    }

    this.inL.set(inL);
    this.inR.set(inR);
    if (this._recoverCooldown > 0) this._recoverCooldown--;
    try {
      this.rack.process(
        this.inL.subarray(0, frames),
        this.inR.subarray(0, frames),
        this.outL.subarray(0, frames),
        this.outR.subarray(0, frames)
      );
      let hadNonFinite = false;
      for (let i = 0; i < frames; i++) {
        let l = this.outL[i];
        let r = this.outR[i];
        if (!Number.isFinite(l)) { l = 0; hadNonFinite = true; }
        else if (l > 8) l = 8;
        else if (l < -8) l = -8;
        if (!Number.isFinite(r)) { r = 0; hadNonFinite = true; }
        else if (r > 8) r = 8;
        else if (r < -8) r = -8;
        this.outL[i] = l;
        this.outR[i] = r;
      }
      output[0].set(this.outL.subarray(0, frames));
      if (output[1]) output[1].set(this.outR.subarray(0, frames));
      if (hadNonFinite) {
        this._recover("Non-finite output sample detected");
      } else if ((++this._tapTick & 7) === 0 && typeof this.rack.slot_tap_count === "function") {
        const tc = this.rack.slot_tap_count(0);
        if (tc > 0) {
          const taps = [];
          for (let i = 0; i < tc; i++) {
            const nm = this.rack.slot_tap_name(0, i);
            if (nm) taps.push([nm, this.rack.slot_tap_value(0, i)]);
          }
          if (taps.length) this.port.postMessage({ type: "taps", taps });
        }
      }
    } catch (err) {
      output[0].fill(0);
      if (output[1]) output[1].fill(0);
      this._recover(err);
    }
    return true;
  }
}

registerProcessor("stave-splinter-processor", StaveRackProcessor);
