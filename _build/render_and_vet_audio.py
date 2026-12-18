#!/usr/bin/env python3
"""Render, loudness-match, and strictly vet audio demos for all 31 Bitdepth plugins,
curated Dry/Wet showcase cards, unique 24-bit signature samples, and Halflife previews.

Separates calibrated plugin INPUT gain staging (-21..-18 LUFS so amps/FX never clip
internally) from matched A/B PLAYBACK normalization (-14.0 LUFS / -1.2 dBTP).

Usage (requires access to ~/Library/Audio/Plug-Ins/VST3 and ../stave-plugins/build/listen):
    python3 _build/render_and_vet_audio.py
"""
import json
import math
import os
import pathlib
import re
import shutil
import struct
import subprocess

REPO = pathlib.Path(__file__).resolve().parent.parent
VST_DIR = pathlib.Path(os.environ.get("BITDEPTH_VST3_DIR", str(pathlib.Path.home() / "Library/Audio/Plug-Ins/VST3")))
_bench_fallback = shutil.which("stave-bench") or str(REPO.parent / "stave" / "target" / "release" / "stave-bench")
BENCH = pathlib.Path(os.environ.get("STAVE_BENCH", _bench_fallback))
LISTEN_DIR = pathlib.Path(os.environ.get("STAVE_LISTEN_DIR", str(REPO.parent / "stave-plugins" / "build" / "listen")))
SCRATCH = pathlib.Path(os.environ.get("BITDEPTH_WORK_DIR", str(REPO / "_build" / ".work")))
SPIDER_STEMS = pathlib.Path(os.environ.get("SPIDERWEBS_STEMS_DIR", str(SCRATCH / "spiderwebs_stems")))
SPIDER_MASTER = pathlib.Path(os.environ.get("SPIDERWEBS_MASTER", str(pathlib.Path.home() / "Music/Bitdepth/Spiderwebs/Spiderwebs v4 (Master).wav")))

DRY_IN_DIR = SCRATCH / "dry_in"
DRY_PLAY_DIR = SCRATCH / "dry_play"
RAW_DIR = SCRATCH / "raw_renders"
NORM_DIR = SCRATCH / "norm_wavs"
SIG_DIR = SCRATCH / "signature_wavs"
OUT_DEMOS = REPO / "audio" / "demos"
OUT_PREVIEWS = REPO / "samples" / "preview"

for d in (SCRATCH, DRY_IN_DIR, DRY_PLAY_DIR, RAW_DIR, NORM_DIR, SIG_DIR, OUT_DEMOS, OUT_PREVIEWS):
    d.mkdir(parents=True, exist_ok=True)

TARGET_LUFS = -14.0
TARGET_TP = -1.2
SAMPLE_RATE = 48000
BARS = 48

# ---------------------------------------------------------------------------
# Musical MIDI phrases for 0-input instruments (8.5 seconds)
# ---------------------------------------------------------------------------
MIDI_POLY_CHORDS = (
    "48@0.05:2.20:0.82,55@0.08:2.20:0.78,62@0.11:2.20:0.76,64@0.14:2.20:0.84,67@0.17:2.20:0.80,"
    "45@2.35:4.40:0.82,52@2.38:4.40:0.78,59@2.41:4.40:0.76,60@2.44:4.40:0.84,67@2.47:4.40:0.80,"
    "41@4.55:6.55:0.84,48@4.58:6.55:0.78,57@4.61:6.55:0.80,64@4.64:6.55:0.85,69@4.67:6.55:0.78,"
    "43@6.70:8.40:0.85,50@6.73:8.40:0.78,59@6.76:8.40:0.82,62@6.79:8.40:0.84,71@6.82:8.40:0.80"
)
MIDI_ARP_BASS_MELODY = (
    "36@0.05:1.95:0.90,60@0.05:0.55:0.82,67@0.35:0.85:0.78,72@0.65:1.25:0.85,71@0.95:1.55:0.80,67@1.25:1.95:0.76,"
    "33@2.05:3.95:0.90,57@2.05:2.55:0.84,64@2.35:2.85:0.78,69@2.65:3.25:0.86,67@2.95:3.55:0.80,64@3.25:3.95:0.75,"
    "41@4.05:5.95:0.90,53@4.05:4.55:0.84,60@4.35:4.85:0.78,65@4.65:5.25:0.86,64@4.95:5.55:0.82,60@5.25:5.95:0.78,"
    "43@6.05:8.30:0.92,55@6.05:6.65:0.85,62@6.35:6.95:0.80,67@6.65:7.35:0.88,71@6.95:8.30:0.85"
)
MIDI_SPLINTER_GROOVE = (
    "36@0.05:0.30:0.92,42@0.05:0.20:0.75,37@0.30:0.50:0.82,42@0.55:0.70:0.65,38@0.80:1.08:0.95,"
    "51@1.05:1.40:0.78,36@1.30:1.55:0.88,37@1.55:1.75:0.72,40@1.80:2.08:0.90,"
    "36@2.05:2.30:0.92,42@2.05:2.20:0.78,53@2.30:2.65:0.85,45@2.55:2.83:0.82,38@2.80:3.08:0.95,"
    "46@3.05:3.45:0.80,37@3.30:3.50:0.75,48@3.55:3.80:0.85,47@3.80:4.05:0.82,"
    "36@4.05:4.30:0.94,42@4.05:4.20:0.78,37@4.30:4.50:0.85,54@4.55:4.75:0.76,38@4.80:5.08:0.96,"
    "49@5.05:5.60:0.84,36@5.30:5.55:0.88,43@5.55:5.83:0.82,40@5.80:6.08:0.92,"
    "36@6.05:6.30:0.92,53@6.30:6.65:0.84,37@6.55:6.75:0.78,38@6.80:7.08:0.95,"
    "50@7.05:7.30:0.84,47@7.25:7.50:0.82,45@7.45:7.70:0.82,43@7.65:7.95:0.85,51@7.85:8.35:0.86"
)
MIDI_DYNAMO_GROOVE = (
    "36@0.05:0.65:0.90,48@0.30:0.90:0.82,55@0.55:1.25:0.85,60@0.85:1.65:0.88,"
    "36@1.30:1.90:0.88,51@1.55:2.15:0.84,58@1.80:2.60:0.82,63@2.10:3.00:0.90,"
    "41@2.65:3.45:0.90,53@2.90:3.50:0.84,60@3.15:3.95:0.86,65@3.45:4.45:0.88,"
    "38@4.20:5.00:0.90,50@4.45:5.05:0.82,57@4.70:5.50:0.86,62@4.95:6.05:0.90,"
    "36@5.75:6.75:0.92,48@6.00:6.80:0.85,60@6.25:7.45:0.90,67@6.55:7.95:0.86"
)


# ---------------------------------------------------------------------------
# Helpers: WAV I/O, vetting, loudness normalization, waveform extraction
# ---------------------------------------------------------------------------
def read_wav_float(path: pathlib.Path):
    """Read 16/24/32-bit PCM or 32-bit IEEE float WAV into (sr, ch, samples_interleaved)."""
    with open(path, "rb") as f:
        data = f.read()
    if data[:4] != b"RIFF" or data[8:12] != b"WAVE":
        raise ValueError(f"Not a WAV file: {path}")
    pos = 12
    fmt = None
    fmt_chunk = None
    pcm = None
    while pos + 8 <= len(data):
        cid = data[pos : pos + 4]
        csz = struct.unpack("<I", data[pos + 4 : pos + 8])[0]
        chunk = data[pos + 8 : pos + 8 + csz]
        if cid == b"fmt ":
            fmt_chunk = chunk
            fmt = struct.unpack("<HHIIHH", chunk[:16])
        elif cid == b"data":
            pcm = chunk
        pos += 8 + csz + (csz & 1)
    if fmt is None or pcm is None:
        raise ValueError(f"Missing fmt/data in {path}")
    audio_fmt, ch, sr, _, _, bps = fmt
    if audio_fmt == 0xFFFE and fmt_chunk is not None and len(fmt_chunk) >= 26:
        audio_fmt = struct.unpack("<H", fmt_chunk[24:26])[0]
    if audio_fmt == 3 and bps == 32:
        n = len(pcm) // 4
        samples = list(struct.unpack(f"<{n}f", pcm[: n * 4]))
    elif audio_fmt == 1 and bps == 16:
        n = len(pcm) // 2
        samples = [v / 32768.0 for v in struct.unpack(f"<{n}h", pcm[: n * 2])]
    elif audio_fmt == 1 and bps == 24:
        samples = [
            int.from_bytes(pcm[i : i + 3], "little", signed=True) / 8388608.0
            for i in range(0, len(pcm) - 2, 3)
        ]
    elif audio_fmt == 1 and bps == 32:
        n = len(pcm) // 4
        samples = [v / 2147483648.0 for v in struct.unpack(f"<{n}i", pcm[: n * 4])]
    else:
        raise ValueError(f"Unsupported WAV format {audio_fmt}/{bps} in {path}")
    return sr, ch, samples


def wav_metrics(path: pathlib.Path, check_dc: bool = True):
    sr, ch, samples = read_wav_float(path)
    if not samples:
        return {"ok": False, "reason": "empty"}
    if any(math.isnan(x) or math.isinf(x) for x in samples):
        return {"ok": False, "reason": "nan/inf"}
    n_frames = len(samples) // ch
    dc = sum(samples) / len(samples)
    peak = max(abs(x) for x in samples)
    rms = math.sqrt(sum(x * x for x in samples) / len(samples))
    active = sum(
        1 for i in range(0, len(samples), ch) if max(abs(samples[i + c]) for c in range(ch)) > 0.0018
    )
    active_ratio = active / max(1, n_frames)
    rms_db = 20 * math.log10(max(rms, 1e-9))
    peak_db = 20 * math.log10(max(peak, 1e-9))
    dc_ok = (abs(dc) < 0.015) if check_dc else True
    return {
        "ok": dc_ok and rms_db > -48.0 and active_ratio > 0.10,
        "dc": round(dc, 5),
        "rms_db": round(rms_db, 2),
        "peak_db": round(peak_db, 2),
        "active_ratio": round(active_ratio, 3),
        "duration_s": round(n_frames / sr, 2),
    }


def extract_waveform(path: pathlib.Path, bars: int = BARS):
    sr, ch, samples = read_wav_float(path)
    n_frames = len(samples) // ch
    step = max(1, n_frames // bars)
    vals = []
    for b in range(bars):
        s0 = b * step * ch
        s1 = min(len(samples), (b + 1) * step * ch)
        chunk = samples[s0:s1]
        if not chunk:
            vals.append(0.0)
            continue
        rms = math.sqrt(sum(x * x for x in chunk) / len(chunk))
        pk = max(abs(x) for x in chunk)
        vals.append(0.55 * rms + 0.45 * pk)
    mx = max(vals) if vals else 1.0
    if mx <= 1e-7:
        return [8] * bars
    return [max(8, min(100, round((v / mx) ** 0.72 * 96))) for v in vals]


def compare_wavs(dry_wav: pathlib.Path, wet_wav: pathlib.Path):
    _, _, s1 = read_wav_float(dry_wav)
    _, _, s2 = read_wav_float(wet_wav)
    n = min(len(s1), len(s2))
    if n == 0:
        return {"diff_db": -120.0, "corr": 1.0}
    s1, s2 = s1[:n], s2[:n]
    r1 = math.sqrt(sum(x * x for x in s1) / n) or 1e-9
    r2 = math.sqrt(sum(x * x for x in s2) / n) or 1e-9
    diff_sq = sum(((b / r2) - (a / r1)) ** 2 for a, b in zip(s1, s2))
    dot = sum((a / r1) * (b / r2) for a, b in zip(s1, s2))
    diff_rms = math.sqrt(diff_sq / n)
    return {"diff_db": round(20 * math.log10(max(diff_rms, 1e-9)), 2), "corr": round(dot / n, 4)}


def loudnorm_two_pass(
    src: pathlib.Path,
    dst_wav24: pathlib.Path,
    fade_ms: int = 15,
    target_lufs: float = TARGET_LUFS,
    target_tp: float = TARGET_TP,
):
    """2-pass EBU R128 loudness normalization to 24-bit 48kHz WAV with clean fades."""
    meta_p = dst_wav24.with_suffix(".json")
    if dst_wav24.exists() and meta_p.exists() and dst_wav24.stat().st_mtime >= src.stat().st_mtime:
        return json.loads(meta_p.read_text())
    dur_probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(src)],
        capture_output=True, text=True, check=True,
    )
    dur = float(dur_probe.stdout.strip())
    fade_s = fade_ms / 1000.0
    fade_out_st = max(0.0, dur - fade_s)
    pre_gain = ""
    if src.suffix.lower() == ".wav":
        m_raw = wav_metrics(src, check_dc=False)
        if m_raw.get("rms_db", -20) > -14.0 or m_raw.get("peak_db", -6) > -1.0:
            shift = min(-6.0, -18.0 - m_raw.get("rms_db", -14.0))
            pre_gain = f"volume={shift:.1f}dB,"
    af_base = f"{pre_gain}highpass=f=22,afade=t=in:st=0:d={fade_s:.3f},afade=t=out:st={fade_out_st:.3f}:d={fade_s:.3f}"

    p1 = subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(src), "-ar", str(SAMPLE_RATE), "-ac", "2",
            "-af", f"{af_base},loudnorm=I={target_lufs}:TP={target_tp}:LRA=11:print_format=json",
            "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    )
    m = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    if not m:
        raise RuntimeError(f"loudnorm pass 1 failed for {src}: {p1.stderr[-400:]}")
    stats = json.loads(m[-1])
    ln = (
        f"{af_base},loudnorm=I={target_lufs}:TP={target_tp}:LRA=11:"
        f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}:linear=true:print_format=json"
    )
    p2 = subprocess.run(
        ["ffmpeg", "-y", "-i", str(src), "-ar", str(SAMPLE_RATE), "-ac", "2", "-af", ln, "-c:a", "pcm_s24le", str(dst_wav24)],
        capture_output=True, text=True, check=True,
    )
    m2 = re.findall(r"\{[^{}]*\"output_i\"[^{}]*\}", p2.stderr, re.S)
    out_stats = json.loads(m2[-1]) if m2 else {}
    res = {
        "lufs": float(out_stats.get("output_i", target_lufs)),
        "tp_db": float(out_stats.get("output_tp", target_tp)),
    }
    meta_p.write_text(json.dumps(res))
    return res


def encode_m4a(src_wav: pathlib.Path, dst_m4a: pathlib.Path):
    subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "160000", str(src_wav), str(dst_m4a)], check=True)


def encode_mp3(src_wav: pathlib.Path, dst_mp3: pathlib.Path):
    subprocess.run(["ffmpeg", "-y", "-i", str(src_wav), "-c:a", "libmp3lame", "-b:a", "192k", str(dst_mp3)],
                   capture_output=True, check=True)


def best_window_start(wav_path: pathlib.Path, win_s: float) -> float:
    sr, ch, samples = read_wav_float(wav_path)
    n_frames = len(samples) // ch
    win_frames = int(win_s * sr)
    if n_frames <= win_frames:
        return 0.0
    step = sr // 4
    best_s, best_e = 0, -1.0
    for st in range(0, n_frames - win_frames + 1, step):
        seg = samples[st * ch : (st + win_frames) * ch : 8 * ch]
        e = sum(x * x for x in seg)
        if e > best_e:
            best_e = e
            best_s = st
    return round(best_s / sr, 3)


def vst_path(pascal: str) -> pathlib.Path:
    return VST_DIR / f"Bitdepth{pascal}.vst3"


def describe_plugin(vst: pathlib.Path):
    p = subprocess.run([str(BENCH), str(vst), "--describe"], capture_output=True, text=True, check=True)
    return json.loads(p.stdout)


def bench_render(vst: pathlib.Path, out_wav: pathlib.Path, *, preset=None, sets=(), signal=None, notes=None, seconds=8.5):
    target = f"{vst};preset={preset}" if preset is not None else str(vst)
    cmd = [str(BENCH), target, "--seconds", str(seconds), "--out", str(out_wav)]
    for s in sets:
        cmd += ["--set", s]
    if signal is not None:
        cmd += ["--signal", f"wav:{signal}"]
    if notes is not None:
        cmd += ["--notes", notes]
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(f"stave-bench failed on {vst.name} preset={preset}: {p.stderr}")


# ---------------------------------------------------------------------------
# Step 1: Prepare studio dry stems (calibrated input vs -14 LUFS playback)
# ---------------------------------------------------------------------------
spider_drums_bus = SCRATCH / "spider_drums_bus.wav"
for _st in ("Harp.wav", "MusicBox.wav", "Pads.wav", "Growl.wav", "Kick.wav", "Drums.wav", "Perc.wav", "Mallets.wav", "FX.wav"):
    if not (SPIDER_STEMS / _st).exists():
        raise FileNotFoundError(f"Missing Spiderwebs stem: {SPIDER_STEMS / _st}")
if not SPIDER_MASTER.exists():
    raise FileNotFoundError(f"Missing Spiderwebs master: {SPIDER_MASTER}")

subprocess.run(
    [
        "ffmpeg", "-y",
        "-ss", "70.0", "-t", "10.0", "-i", str(SPIDER_STEMS / "Kick.wav"),
        "-ss", "70.0", "-t", "10.0", "-i", str(SPIDER_STEMS / "Drums.wav"),
        "-ss", "70.0", "-t", "10.0", "-i", str(SPIDER_STEMS / "Perc.wav"),
        "-filter_complex", "amix=inputs=3:normalize=0",
        "-ar", str(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_f32le", str(spider_drums_bus),
    ],
    capture_output=True, check=True,
)

# stem_key -> (source_path, start_s_or_None, duration_s, input_lufs, input_tp)
DRY_SOURCES = {
    "metal-chugs": (LISTEN_DIR / "alnico-guitar-chugs-dropc.wav", None, 6.0, -21.0, -3.0),
    "gtr-riff": (LISTEN_DIR / "alnico-guitar-riff.wav", None, 9.0, -21.0, -3.0),
    "gtr-chords": (LISTEN_DIR / "alnico-guitar-chords.wav", None, 9.0, -20.0, -3.0),
    "bass-pick": (LISTEN_DIR / "alnico-bass-line-pick.wav", None, 8.5, -21.0, -3.0),
    "spider-harp": (SPIDER_STEMS / "Harp.wav", 60.0, 10.0, -19.0, -2.5),
    "spider-musicbox": (SPIDER_STEMS / "MusicBox.wav", 150.0, 10.0, -19.0, -2.5),
    "spider-pads": (SPIDER_STEMS / "Pads.wav", 110.0, 10.0, -19.0, -2.5),
    "spider-drums": (spider_drums_bus, 0.0, 10.0, -18.0, -2.0),
    "spider-growl": (SPIDER_STEMS / "Growl.wav", 50.0, 10.0, -19.0, -2.5),
    "spider-mix": (SPIDER_MASTER, 70.0, 10.0, -18.0, -2.0),
}

dry_in_wavs = {}
dry_play_wavs = {}
dry_waveforms = {}
dry_durations = {}

print("=== Preparing studio dry stems (calibrated input + -14 LUFS A/B playback) ===")
for kind, (src, start_s, win_s, in_lufs, in_tp) in DRY_SOURCES.items():
    if not src.exists():
        raise FileNotFoundError(f"Missing dry source: {src}")
    tmp_trim = SCRATCH / f"tmp_{kind}_trim.wav"
    if start_s is not None:
        subprocess.run(
            ["ffmpeg", "-y", "-ss", str(start_s), "-t", str(win_s), "-i", str(src),
             "-ar", str(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_f32le", str(tmp_trim)],
            capture_output=True, check=True,
        )
    else:
        tmp_full = SCRATCH / f"tmp_{kind}_full.wav"
        subprocess.run(["ffmpeg", "-y", "-i", str(src), "-ar", str(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_f32le", str(tmp_full)],
                       capture_output=True, check=True)
        start_t = best_window_start(tmp_full, win_s)
        subprocess.run(["ffmpeg", "-y", "-ss", str(start_t), "-t", str(win_s), "-i", str(tmp_full), "-c:a", "pcm_f32le", str(tmp_trim)],
                       capture_output=True, check=True)

    in_wav = DRY_IN_DIR / f"dry-{kind}.wav"
    in_stats = loudnorm_two_pass(tmp_trim, in_wav, target_lufs=in_lufs, target_tp=in_tp)

    play_wav = DRY_PLAY_DIR / f"dry-{kind}.wav"
    play_stats = loudnorm_two_pass(tmp_trim, play_wav, target_lufs=TARGET_LUFS, target_tp=TARGET_TP)

    encode_m4a(play_wav, OUT_DEMOS / f"dry-{kind}.m4a")
    dry_in_wavs[kind] = in_wav
    dry_play_wavs[kind] = play_wav
    dry_waveforms[kind] = extract_waveform(play_wav)
    dry_durations[kind] = win_s
    print(f"  dry-{kind:12s} dur={win_s:3.1f}s in_LUFS={in_stats['lufs']:6.2f} play_LUFS={play_stats['lufs']:6.2f}")

# Generate raw uncapped amp head stem for Tolex (DRY = raw amp head, WET = mic'd Tolex cabinet)
raw_amp_tmp = RAW_DIR / "dry-amp-nocab-raw.wav"
bench_render(
    vst_path("Anvil"), raw_amp_tmp,
    preset="RHYTHM", sets=["cab=0", "input=0"],
    signal=dry_in_wavs["gtr-riff"], seconds=9.0,
)
amp_in_wav = DRY_IN_DIR / "dry-amp-nocab.wav"
amp_in_stats = loudnorm_two_pass(raw_amp_tmp, amp_in_wav, target_lufs=-18.0, target_tp=-2.0)
amp_play_wav = DRY_PLAY_DIR / "dry-amp-nocab.wav"
amp_play_stats = loudnorm_two_pass(raw_amp_tmp, amp_play_wav, target_lufs=TARGET_LUFS, target_tp=TARGET_TP)
encode_m4a(amp_play_wav, OUT_DEMOS / "dry-amp-nocab.m4a")
dry_in_wavs["amp-nocab"] = amp_in_wav
dry_play_wavs["amp-nocab"] = amp_play_wav
dry_waveforms["amp-nocab"] = extract_waveform(amp_play_wav)
dry_durations["amp-nocab"] = 9.0
print(f"  dry-amp-nocab   dur=9.0s in_LUFS={amp_in_stats['lufs']:6.2f} play_LUFS={amp_play_stats['lufs']:6.2f}")


# ---------------------------------------------------------------------------
# Step 2: Configure all 31 Bitdepth plugins
# ---------------------------------------------------------------------------
# slug -> (PascalName, kind, source_or_notes, renders, min_diff_db)
# For kind=="wav_set", renders is list of (label, wav_path) from authentic listen benches.
PLUGINS = {
    # Authentic physical-modeled Alnico performances (hammer-ons, palm mutes, strums, picked bass)
    "alnico": ("Alnico", "wav_set", None, [
        ("NECK SINGLE COIL", LISTEN_DIR / "alnico-guitar-riff-neck-single.wav"),
        ("CLEAN CHORDS", LISTEN_DIR / "alnico-guitar-chords.wav"),
        ("DROP-C CHUGS", LISTEN_DIR / "alnico-guitar-chugs-dropc.wav"),
        ("PICKED BASS", LISTEN_DIR / "alnico-bass-line-pick.wav"),
    ], None),

    # 0-input synthesizers & acoustic percussion
    "chime": ("Chime", "instrument", MIDI_POLY_CHORDS, [
        ("BELL CHORUS", None, ["attack=12", "decay=1400", "sustain=0.25", "release=1800", "shape=0", "lfo rate=2.2"]),
        ("SAW DETUNE", None, ["attack=45", "decay=1200", "sustain=0.45", "release=1600", "shape=1", "lfo rate=0.9"]),
    ], None),
    "dynamo": ("Dynamo", "instrument", MIDI_DYNAMO_GROOVE, [
        ("BOWED WIRES", None, ["contact=2", "wheel=4", "chaos=0.35", "grit=0.45", "ring=2.5", "steam=0.85", "width=0.95"]),
        ("STRIKE RATCHET", None, ["contact=1", "wheel=4", "poles=5", "sag=0.55", "memory=0.6", "force=0.85"]),
        ("GRIND SWARM", None, ["contact=0", "wheel=6", "grit=0.75", "chaos=0.65", "couple=0.6", "decay=1600"]),
    ], None),
    "fracture": ("Fracture", "instrument", MIDI_POLY_CHORDS, [
        ("GLITCH CHOIR", "GLITCH CHOIR", []),
        ("CATHEDRAL", "CATHEDRAL", []),
        ("SHATTER", "SHATTER", []),
        ("GLASS VOWEL", "GLASS VOWEL", []),
    ], None),
    "opal": ("Opal", "instrument", MIDI_ARP_BASS_MELODY, [
        ("GLASS BELL", "GLASS BELL", []),
        ("E PIANO", "E PIANO", []),
        ("SYMPATHY BELLS", "SYMPATHY BELLS", []),
        ("FM BASS", "FM BASS", []),
    ], None),
    "splinter": ("Splinter", "instrument", MIDI_SPLINTER_GROOVE, [
        ("CLOSE ROOM", None, ["room=0.35", "size=0.45", "tone=0.15", "variation=0.85"]),
        ("BRIGHT SHELLS", None, ["room=0.65", "size=0.75", "tone=0.45", "variation=0.9"]),
    ], None),

    # Amps, Cabinet, Saturation & FX (calibrated input -> clean VST3 -> -14 LUFS playback)
    "anvil": ("Anvil", "fx", "metal-chugs", [
        ("RHYTHM (DROP-C)", "RHYTHM", ["cab=1", "cab mix=1.0", "input=0"]),
        ("CLASSIC", "CLASSIC", ["cab=1", "cab mix=1.0", "input=0"]),
        ("SLUDGE", "SLUDGE", ["cab=1", "cab mix=1.0", "input=0"]),
        ("COLLAPSE", "COLLAPSE", ["cab=1", "cab mix=1.0", "input=0"]),
    ], -14.0),
    "halo": ("Halo", "fx", "gtr-chords", [
        ("BLOOM", "BLOOM", ["cab=1", "cab mix=1.0", "input=0"]),
        ("GLASS", "GLASS", ["cab=1", "cab mix=1.0", "input=0"]),
        ("OPEN", "OPEN", ["cab=1", "cab mix=1.0", "input=0"]),
    ], -18.0),
    "tolex": ("Tolex", "fx", "amp-nocab", [
        ("BREAKDOWN (4x12 CAB)", "BREAKDOWN", []),
        ("TWEED BLOOM", "TWEED BLOOM", []),
        ("PLEXI SHRED", "PLEXI SHRED", []),
    ], -18.0),
    "forge": ("Forge", "fx", "gtr-riff", [
        ("SCOOPED STACK (FULL WET)", "SCOOPED STACK", ["mix=1.0"]),
        ("GREEN RING (FULL WET)", "GREEN RING", ["mix=1.0"]),
        ("VELVET BUS", "VELVET BUS", ["mix=0.90"]),
    ], -16.0),
    "lodestone": ("Lodestone", "fx", "gtr-riff", [
        ("RINGING SLIPS (FULL WET)", "RINGING SLIPS", ["mix=1.0"]),
        ("IRON FILINGS (FULL WET)", "IRON FILINGS", ["mix=1.0"]),
        ("STAIRCASE", "STAIRCASE", ["mix=1.0"]),
    ], -15.0),
    "strata": ("Strata", "fx", "gtr-riff", [
        ("GERMANIUM BLOOM (FULL WET)", "GERMANIUM BLOOM", ["mix=1.0"]),
        ("DEAD BATTERY (FULL WET)", "DEAD BATTERY", ["mix=1.0"]),
        ("RIOT 18V", "RIOT 18V", ["mix=1.0"]),
    ], -15.0),
    "replica": ("Replica", "fx", "gtr-riff", [
        ("PUSHED", "Pushed", ["input=8", "mix=1.0"]),
        ("AS CAPTURED", "As Captured", ["input=3", "mix=1.0"]),
    ], -28.0),

    "aeolian": ("Aeolian", "fx", "spider-harp", [
        ("AEOLIAN WIND (FULL WET)", "AEOLIAN WIND", ["mix=0.92"]),
        ("GLACIER (FULL WET)", "GLACIER", ["mix=0.95"]),
        ("CELLO BED", "CELLO BED", ["mix=0.85"]),
    ], -18.0),
    "engram": ("Engram", "fx", "spider-harp", [
        ("CALL & RESPONSE (FULL WET)", "CALL & RESPONSE", ["mix=0.92"]),
        ("CLOUD MEMORY (FULL WET)", "CLOUD MEMORY", ["mix=0.95"]),
        ("HALO OF CHORDS", "HALO OF CHORDS", ["mix=0.85"]),
    ], -18.0),
    "saga": ("Saga", "fx", "spider-pads", [
        ("III / UNDERTOW (FULL WET)", "III / UNDERTOW", ["mix=0.95"]),
        ("FACTORY / RED (FULL WET)", "FACTORY / RED", ["mix=0.95"]),
        ("FACTORY / BLUE", "FACTORY / BLUE", ["mix=0.90"]),
    ], -18.0),
    "shiver": ("Shiver", "fx", "spider-pads", [
        ("GLASS PULSE (FULL WET)", "GLASS PULSE", ["mix=0.95"]),
        ("VALVE BREATH (FULL WET)", "VALVE BREATH", ["mix=0.95"]),
        ("SQUARE EIGHTHS", "SQUARE EIGHTHS", ["mix=0.90"]),
    ], -18.0),
    "smear": ("Smear", "fx", "spider-harp", [
        ("RESONATOR BLOOM (FULL WET)", None, ["smear=0.75", "bloom=0.80", "decay=0.85", "shimmer=0.65", "motion=0.6", "mix=0.95"]),
        ("SHIMMER GARDEN (FULL WET)", None, ["seed=0.82", "smear=0.55", "bloom=0.90", "flux=0.7", "shimmer=0.85", "mix=0.92"]),
    ], -18.0),

    "eddy": ("Eddy", "fx", "spider-musicbox", [
        ("SHIMMER HALL (FULL WET)", "SHIMMER HALL", ["wet=0.95"]),
        ("DUB STATION (FULL WET)", "DUB STATION", ["wet=0.92"]),
        ("TAPE LOOP", "TAPE LOOP", ["wet=0.85"]),
    ], -18.0),
    "revenant": ("Revenant", "fx", "spider-musicbox", [
        ("PROPHET (FULL WET)", "PROPHET", ["mix=0.95"]),
        ("DAYDREAM (FULL WET)", "DAYDREAM", ["mix=0.95"]),
        ("HAUNTING", "HAUNTING", ["mix=0.92"]),
    ], -18.0),
    "ribbon": ("Ribbon", "fx", "spider-musicbox", [
        ("DUB SIREN (FULL WET)", "DUB SIREN", ["mix=0.95"]),
        ("ARCHIVE (FULL WET)", "ARCHIVE", ["mix=0.95"]),
        ("GALLOP", "GALLOP", ["mix=0.90"]),
    ], -18.0),
    "worldline": ("Worldline", "fx", "spider-musicbox", [
        ("REVERSE (FULL WET)", "REVERSE", ["mix=0.95"]),
        ("EVENT HORIZON (FULL WET)", "EVENT HORIZON", ["mix=0.95"]),
        ("HALF-TIME", "HALF-TIME", ["mix=0.95"]),
    ], -18.0),
    "meridian": ("Meridian", "fx", "spider-pads", [
        ("HAAS RIGHT (FULL)", "HAAS RIGHT", []),
        ("WIDE PAD", "WIDE PAD", []),
        ("MONO CHECK", "MONO CHECK", []),
    ], -26.0),

    "ballast": ("Ballast", "fx", "spider-growl", [
        ("808 WEIGHT (FULL)", "808 Weight", ["intensity=0.95", "character=0.75"]),
        ("BASS GUITAR", "Bass Guitar", ["intensity=0.85"]),
        ("LAPTOP SPEAKERS", "Laptop Speakers", ["intensity=0.90"]),
    ], -26.0),
    "undertow": ("Undertow", "fx", "bass-pick", [
        ("OCTAVE UNDER (FULL WET)", "OCTAVE UNDER", ["mix=0.95"]),
        ("SUBTERRANEAN (FULL WET)", "SUBTERRANEAN", ["mix=0.95"]),
        ("DROP FLOOR", "DROP FLOOR", ["mix=0.90"]),
    ], -18.0),

    "heirloom": ("Heirloom", "fx", "spider-drums", [
        ("DYING DECK (FULL WET)", "DYING DECK", ["mix=0.95"]),
        ("ATTIC LP (FULL WET)", "ATTIC LP", ["mix=0.95"]),
        ("SEASICK", "SEASICK", ["mix=0.90"]),
    ], -18.0),
    "streak": ("Streak", "fx", "spider-drums", [
        ("DRUM SWEEP (FULL WET)", "DRUM SWEEP", ["mix=0.95"]),
        ("SCATTER (FULL WET)", "SCATTER", ["mix=0.95"]),
        ("NOISE TO TONE", "NOISE TO TONE", ["mix=0.92"]),
    ], -18.0),
    "vault": ("Vault", "fx", "spider-harp", [
        ("FROZEN CHOIR (FULL WET)", "FROZEN CHOIR", ["mix=0.92"]),
        ("STONE CATHEDRAL (FULL WET)", "STONE CATHEDRAL", ["mix=0.92"]),
        ("BRIGHT PLATE", "BRIGHT PLATE", ["mix=0.85"]),
    ], -18.0),

    "contour": ("Contour", "fx", "gtr-chords", [
        ("RESONANCE DELTA", "RESONANCE ONLY", ["depth=0.95", "res mix=1.0", "delta=1"]),
        ("GUITAR DE-HARSH", "GUITAR DE-HARSH", ["depth=0.85", "res mix=1.0"]),
    ], -26.0),
    "lucid": ("Lucid", "fx", "spider-mix", [
        ("FULL CLARITY", "FULL CLARITY", ["mix=1.0"]),
        ("MIX GLUE", "MIX GLUE", ["mix=1.0"]),
        ("DARK & WARM", "DARK & WARM", ["mix=1.0"]),
    ], -26.0),
    "multiband-comp": ("MultibandComp", "fx", "spider-mix", [
        ("DRUM SMASH + TAPE", None, [
            "lo threshold=-30", "lo ratio=6", "lo makeup=4", "lo drive=8", "lo sat type=1",
            "mid threshold=-26", "mid ratio=5", "mid makeup=3", "mid drive=6",
            "hi threshold=-24", "hi ratio=4", "hi makeup=3",
        ]),
        ("PUMPING GLUE", None, [
            "lo threshold=-28", "lo ratio=8", "lo makeup=5", "lo attack=2", "lo release=80",
            "mid threshold=-24", "mid ratio=4", "mid makeup=3",
        ]),
    ], -24.0),
}

# Clean old demos dir so only freshly vetted demos live there
for old in OUT_DEMOS.glob("*.m4a"):
    if not old.name.startswith("dry-"):
        old.unlink()

manifest = {
    "dry_stems": {
        k: {"file": f"dry-{k}.m4a", "waveform": dry_waveforms[k], "duration_s": dry_durations[k]}
        for k in dry_waveforms
    },
    "plugins": {},
}
vet_failures = []

print("\n=== Rendering & vetting all 31 plugins ===")
for slug, (pascal, kind, source, renders, min_diff_db) in sorted(PLUGINS.items()):
    vst = vst_path(pascal)
    if not vst.exists():
        raise FileNotFoundError(f"Missing VST3: {vst}")
    desc = describe_plugin(vst)
    in_ch = desc["layout"]["inputs"]
    entry = {"kind": kind if kind != "wav_set" else "instrument", "inputs": in_ch, "dry_stem": source if kind == "fx" else None, "demos": []}
    if kind == "fx":
        entry["demos"].append({
            "label": "DRY",
            "file": f"dry-{source}.m4a",
            "waveform": dry_waveforms[source],
            "lufs": TARGET_LUFS,
            "tp_db": TARGET_TP,
            "diff_db": None,
        })

    for item in renders:
        if kind == "wav_set":
            label, src_wav = item
            slug_lbl = re.sub(r"[^a-z0-9]+", "_", label.lower()).strip("_")
            raw_wav = src_wav
            norm_wav = NORM_DIR / f"{slug}-{slug_lbl}.wav"
            out_m4a = OUT_DEMOS / f"{slug}-{slug_lbl}.m4a"
        else:
            label, preset, sets = item
            slug_lbl = re.sub(r"[^a-z0-9]+", "_", label.lower()).strip("_")
            raw_wav = RAW_DIR / f"{slug}-{slug_lbl}.wav"
            norm_wav = NORM_DIR / f"{slug}-{slug_lbl}.wav"
            out_m4a = OUT_DEMOS / f"{slug}-{slug_lbl}.m4a"
            dur_s = 8.5 if kind == "instrument" else dry_durations[source]

            if not raw_wav.exists() or raw_wav.stat().st_size < 1000:
                try:
                    if kind == "instrument":
                        bench_render(vst, raw_wav, preset=preset, sets=sets, notes=source, seconds=dur_s)
                    else:
                        bench_render(vst, raw_wav, preset=preset, sets=sets, signal=dry_in_wavs[source], seconds=dur_s)
                except Exception as exc:
                    if sets and preset:
                        print(f"  WARN {slug}/{label} retrying without sets ({exc})")
                        if kind == "instrument":
                            bench_render(vst, raw_wav, preset=preset, notes=source, seconds=dur_s)
                        else:
                            bench_render(vst, raw_wav, preset=preset, signal=dry_in_wavs[source], seconds=dur_s)
                    else:
                        raise

        raw_m = wav_metrics(raw_wav, check_dc=False)
        if not raw_m["ok"]:
            vet_failures.append((slug, label, f"raw failed: {raw_m}"))
            print(f"  FAIL RAW {slug}/{label}: {raw_m}")
            continue

        lstats = loudnorm_two_pass(raw_wav, norm_wav)
        post_m = wav_metrics(norm_wav, check_dc=True)
        lufs_floor = -17.5 if slug in ("splinter", "alnico") else -16.0
        if not (lufs_floor <= lstats["lufs"] <= -12.0) or lstats["tp_db"] > -0.5 or not post_m["ok"]:
            vet_failures.append((slug, label, f"post-norm failed: {lstats} {post_m}"))
            print(f"  FAIL POST {slug}/{label}: {lstats} {post_m}")
            continue

        diff_info = {"diff_db": None, "corr": None}
        if kind == "fx":
            diff_info = compare_wavs(dry_play_wavs[source], norm_wav)
            if diff_info["diff_db"] < min_diff_db:
                print(f"  LOW DELTA {slug}/{label}: diff={diff_info['diff_db']} dB (< {min_diff_db} dB)")
                if diff_info["diff_db"] < -35.0:
                    vet_failures.append((slug, label, f"nearly identical to dry: {diff_info}"))
                    continue

        encode_m4a(norm_wav, out_m4a)
        wf = extract_waveform(norm_wav)
        entry["demos"].append({
            "label": label,
            "file": out_m4a.name,
            "wav_path": str(norm_wav),
            "waveform": wf,
            "lufs": round(lstats["lufs"], 2),
            "tp_db": round(lstats["tp_db"], 2),
            "diff_db": diff_info["diff_db"],
            "raw_rms_db": raw_m["rms_db"],
        })
        print(f"  PASS {slug:15s} | {label:28s} | LUFS={lstats['lufs']:6.2f} TP={lstats['tp_db']:5.2f} diff={str(diff_info['diff_db']):>6s} dB")

    wet_count = sum(1 for d in entry["demos"] if d["label"] != "DRY")
    if wet_count == 0:
        raise RuntimeError(f"Plugin {slug} ended with 0 vetted demos!")
    manifest["plugins"][slug] = entry

if vet_failures:
    print("\nVET FAILURES:", vet_failures)
    raise SystemExit(1)

# ---------------------------------------------------------------------------
# Step 3: Curate 16 unique 24-bit signature WAVs (10 FX + 6 Spiderwebs stems) + session clips + Halflife
# ---------------------------------------------------------------------------
SIGNATURE_PICKS = [
    ("sig-engram-harp-memory", "Engram · Memory Cloud (Spiderwebs Harp)", "Engram attention reverb on Spiderwebs Harp (Full Wet)", "engram", 1),
    ("sig-worldline-musicbox-warp", "Worldline · Reverse Warp (Spiderwebs Music Box)", "Worldline temporal warp on Spiderwebs Music Box (Full Wet)", "worldline", 1),
    ("sig-streak-halftime-sweep", "Streak · Spectral Sweep (Spiderwebs Drums)", "Streak pixel-sorted drum grains on Spiderwebs Drums (Full Wet)", "streak", 1),
    ("sig-revenant-neural-ghost", "Revenant · Neural Ghost", "Revenant reservoir network (Full Wet)", "revenant", 1),
    ("sig-vault-harp-choir", "Vault · Frozen Choir (Spiderwebs Harp)", "Vault physical chamber on Spiderwebs Harp (Full Wet)", "vault", 1),
    ("sig-ribbon-dub-siren", "Ribbon · Tape Dub Siren", "Ribbon multi-head tape loop on Spiderwebs Music Box (Full Wet)", "ribbon", 1),
    ("sig-heirloom-dying-drums", "Heirloom · Dying Deck (Spiderwebs Drums)", "Heirloom worn tape/vinyl on Spiderwebs Drums (Full Wet)", "heirloom", 1),
    ("sig-strata-germanium", "Strata · Germanium Bloom", "Strata circuit-modeled fuzz", "strata", 1),
    ("sig-fracture-glitch-choir", "Fracture · Glitch Choir", "Fracture vowel/stutter synth", "fracture", 0),
    ("sig-dynamo-bowed-wires", "Dynamo · Bowed Rotor & Wires", "Dynamo electro-mechanical instrument", "dynamo", 0),
]

SPIDER_SIGNATURE_STEMS = [
    ("sig-spiderwebs-talking-growl", "Spiderwebs · Talking Mid-Bass Growl (96 BPM · Em)", "Spiderwebs v4 talking mid-bass stem (4 bars · 24-bit)", SPIDER_STEMS / "Growl.wav", 50.0),
    ("sig-spiderwebs-harp-runs", "Spiderwebs · Harp Runs (96 BPM · Em)", "Spiderwebs v4 harp stem (4 bars · 24-bit)", SPIDER_STEMS / "Harp.wav", 60.0),
    ("sig-spiderwebs-musicbox", "Spiderwebs · Crystalline Music Box (96 BPM · Em)", "Spiderwebs v4 music box stem (4 bars · 24-bit)", SPIDER_STEMS / "MusicBox.wav", 150.0),
    ("sig-spiderwebs-mallets", "Spiderwebs · Woody Mallets (96 BPM · Em)", "Spiderwebs v4 mallets stem (4 bars · 24-bit)", SPIDER_STEMS / "Mallets.wav", 130.0),
    ("sig-spiderwebs-glitch-fx", "Spiderwebs · Glitch Risers & FX (96 BPM · Em)", "Spiderwebs v4 FX & glitch risers stem (4 bars · 24-bit)", SPIDER_STEMS / "FX.wav", 65.0),
    ("sig-spiderwebs-halftime-drums", "Spiderwebs · Half-Time Glitch Drums (96 BPM)", "Spiderwebs v4 kick + drums + perc bus (4 bars · 24-bit)", spider_drums_bus, 0.0),
]

for old_sig in OUT_PREVIEWS.glob("sig-*.mp3"):
    old_sig.unlink()
for old_w in SIG_DIR.glob("*.wav"):
    old_w.unlink()

sig_items = []
print("\n=== Building 16 Signature Unique 24-bit Samples (10 Full-Wet FX + 6 Spiderwebs Stems) ===")
for sig_slug, title, chain, plug_slug, demo_idx in SIGNATURE_PICKS:
    demo = manifest["plugins"][plug_slug]["demos"][demo_idx]
    src_wav = pathlib.Path(demo["wav_path"])
    dst_wav = SIG_DIR / f"{sig_slug}.wav"
    shutil.copy2(src_wav, dst_wav)
    encode_mp3(dst_wav, OUT_PREVIEWS / f"{sig_slug}.mp3")
    sig_items.append({
        "name": title,
        "slug": sig_slug,
        "chain": chain,
        "plugin": plug_slug,
        "waveform": demo["waveform"],
        "lufs": demo["lufs"],
    })
    print(f"  {sig_slug:30s} <- {plug_slug}/{demo['label']} (LUFS={demo['lufs']})")

for sig_slug, title, chain, src_stem, start_s in SPIDER_SIGNATURE_STEMS:
    tmp_trim = SCRATCH / f"{sig_slug}_trim.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-ss", str(start_s), "-t", "10.0", "-i", str(src_stem),
         "-ar", str(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_f32le", str(tmp_trim)],
        capture_output=True, check=True,
    )
    dst_wav = SIG_DIR / f"{sig_slug}.wav"
    lstats = loudnorm_two_pass(tmp_trim, dst_wav, target_lufs=TARGET_LUFS, target_tp=TARGET_TP)
    post_m = wav_metrics(dst_wav, check_dc=True)
    if not (-16.0 <= lstats["lufs"] <= -12.0) or lstats["tp_db"] > -0.5 or not post_m["ok"]:
        raise RuntimeError(f"Spiderwebs signature stem vetting failed for {sig_slug}: {lstats} {post_m}")
    encode_mp3(dst_wav, OUT_PREVIEWS / f"{sig_slug}.mp3")
    wf = extract_waveform(dst_wav)
    sig_items.append({
        "name": title,
        "slug": sig_slug,
        "chain": chain,
        "plugin": "spiderwebs",
        "waveform": wf,
        "lufs": round(lstats["lufs"], 2),
    })
    print(f"  {sig_slug:30s} <- Spiderwebs @{start_s:.0f}s (LUFS={lstats['lufs']:.2f})")

manifest["signature_pack"] = sig_items

zip_base = SCRATCH / "Bitdepth-Signature-FX-Pack"
zip_path = pathlib.Path(shutil.make_archive(str(zip_base), "zip", str(SIG_DIR)))
print(f"Signature pack ZIP: {zip_path} ({zip_path.stat().st_size / 1024 / 1024:.2f} MB)")

# Vet existing 28 session clips: pick best 1-2 per group (most distinct RMS/envelope, max 10 total)
orig_manifest = json.loads((REPO / "samples" / "manifest.json").read_text())
print("\n=== Vetting Session Pack highlights (deduplicating redundant clones) ===")
vetted_session = []
for grp_key, grp in orig_manifest.items():
    scored = []
    for it in grp["items"]:
        mp3 = OUT_PREVIEWS / f"{it['slug']}.mp3"
        if not mp3.exists():
            continue
        tmp_w = SCRATCH / f"ses_{it['slug']}.wav"
        subprocess.run(["ffmpeg", "-y", "-i", str(mp3), "-ar", str(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_f32le", str(tmp_w)],
                       capture_output=True, check=True)
        m = wav_metrics(tmp_w)
        wf = extract_waveform(tmp_w)
        scored.append((m["rms_db"], it, mp3, tmp_w, wf))
    if not scored:
        continue
    scored.sort(key=lambda x: x[0], reverse=True)
    picks = [scored[0]]
    if len(scored) > 1:
        w0 = picks[0][4]
        best_alt = max(scored[1:], key=lambda x: sum(abs(a - b) for a, b in zip(w0, x[4])))
        diff_score = sum(abs(a - b) for a, b in zip(w0, best_alt[4])) / len(w0)
        if diff_score > 7.5 and len(vetted_session) < 9:
            picks.append(best_alt)
    for _, it, mp3, tmp_w, wf in picks:
        if len(vetted_session) >= 10:
            break
        norm_w = SCRATCH / f"ses_norm_{it['slug']}.wav"
        ls = loudnorm_two_pass(tmp_w, norm_w)
        encode_mp3(norm_w, mp3)
        vetted_session.append({
            "group": grp["name"],
            "group_slug": grp_key,
            "name": it["name"],
            "slug": it["slug"],
            "chain": grp["chain"],
            "lufs": round(ls["lufs"], 2),
            "waveform": extract_waveform(norm_w),
        })
        print(f"  KEEP {it['slug']:32s} | {grp['chain']} | LUFS={ls['lufs']:.2f}")

manifest["session_highlights"] = vetted_session

hl_picks = [
    ("horns-glacier", "Horns Glacier (100× + Tape Wear)"),
    ("clav-bloom", "Clav Bloom (Stretched & Worn)"),
]
hl_demos = []
for slug_hl, label_hl in hl_picks:
    wet_mp3 = REPO / "audio" / "halflife" / f"{slug_hl}.mp3"
    dry_mp3 = REPO / "audio" / "halflife" / f"{slug_hl}-source.mp3"
    if wet_mp3.exists() and dry_mp3.exists():
        w_tmp = SCRATCH / f"hl_{slug_hl}.wav"
        d_tmp = SCRATCH / f"hl_{slug_hl}_src.wav"
        subprocess.run(["ffmpeg", "-y", "-t", "10", "-i", str(wet_mp3), "-ar", "48000", "-ac", "2", "-c:a", "pcm_f32le", str(w_tmp)], capture_output=True, check=True)
        subprocess.run(["ffmpeg", "-y", "-t", "10", "-i", str(dry_mp3), "-ar", "48000", "-ac", "2", "-c:a", "pcm_f32le", str(d_tmp)], capture_output=True, check=True)
        hl_demos.append({
            "slug": slug_hl,
            "label": label_hl,
            "wet": f"audio/halflife/{slug_hl}.mp3",
            "dry": f"audio/halflife/{slug_hl}-source.mp3",
            "wet_wf": extract_waveform(w_tmp),
            "dry_wf": extract_waveform(d_tmp),
        })
manifest["halflife_demos"] = hl_demos

for slug, pdata in manifest["plugins"].items():
    for d in pdata["demos"]:
        d.pop("wav_path", None)

out_manifest = REPO / "_build" / "demo_manifest.json"
out_manifest.write_text(json.dumps(manifest, indent=2))
print(f"\nWrote {out_manifest} ({len(manifest['plugins'])} plugins, {len(sig_items)} signature WAVs, {len(vetted_session)} session highlights)")
