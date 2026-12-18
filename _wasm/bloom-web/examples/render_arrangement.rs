use stave_web::{PluginAdapter, Rack, WebNode};
use std::fs::File;
use std::io::Write;
use std::path::Path;

const SR: f32 = 48000.0;
const BPM: f64 = 92.0;
const BEAT_SEC: f64 = 60.0 / BPM;
const TOTAL_BEATS: f64 = 32.0;
const TOTAL_SECS: f64 = TOTAL_BEATS * BEAT_SEC; // 20.869565s
const BLOCK: usize = 256;

#[derive(Clone, Copy)]
struct NoteEvent {
    start_beat: f64,
    dur_beats: f64,
    note: u8,
    vel: u8,
}

fn render_synth_track(
    mut synth: Box<dyn WebNode>,
    preset_idx: usize,
    notes: &[NoteEvent],
    fx_slugs: &[&str],
    tail_secs: f64,
) -> (Vec<f32>, Vec<f32>) {
    synth.prepare(SR, BLOCK);
    if preset_idx < synth.preset_count() {
        synth.set_preset(preset_idx);
    }

    let mut rack = Rack::new();
    rack.prepare(SR, BLOCK);
    for &slug in fx_slugs {
        let node: Box<dyn WebNode> = match slug {
            "ribbon" => Box::new(PluginAdapter::<stave_ribbon_vst3::Ribbon>::new()),
            "eddy" => Box::new(PluginAdapter::<stave_eddy_vst3::Eddy>::new()),
            "saga" => Box::new(PluginAdapter::<stave_saga_vst3::Saga>::new()),
            "engram" => Box::new(PluginAdapter::<stave_engram_vst3::Engram>::new()),
            "halo" => Box::new(PluginAdapter::<stave_halo_vst3::Halo>::new()),
            "revenant" => Box::new(PluginAdapter::<stave_revenant_vst3::Revenant>::new()),
            "aeolian" => Box::new(PluginAdapter::<stave_aeolian_vst3::Aeolian>::new()),
            "ballast" => Box::new(PluginAdapter::<stave_ballast_vst3::Ballast>::new()),
            "vault" => Box::new(PluginAdapter::<stave_vault_vst3::Vault>::new()),
            _ => continue,
        };
        rack.push(node);
    }

    let loop_samples = (TOTAL_SECS * SR as f64).round() as usize;
    let total_samples = ((TOTAL_SECS + tail_secs) * SR as f64).round() as usize;
    let mut out_l = vec![0.0f32; total_samples];
    let mut out_r = vec![0.0f32; total_samples];

    let mut evs: Vec<(usize, u8, u8, u8)> = Vec::new();
    for n in notes {
        let on = ((n.start_beat * BEAT_SEC) * SR as f64).round() as usize;
        let off = (((n.start_beat + n.dur_beats) * BEAT_SEC) * SR as f64).round() as usize;
        evs.push((on, 0x90, n.note, n.vel));
        evs.push((off, 0x80, n.note, 0));
    }
    evs.sort_by_key(|e| e.0);

    let zeros = vec![0.0f32; BLOCK];
    let mut sl = vec![0.0f32; BLOCK];
    let mut sr = vec![0.0f32; BLOCK];
    let mut fl = vec![0.0f32; BLOCK];
    let mut fr = vec![0.0f32; BLOCK];
    let mut ev_idx = 0usize;

    let mut pos = 0usize;
    while pos < total_samples {
        let n = (total_samples - pos).min(BLOCK);
        while ev_idx < evs.len() && evs[ev_idx].0 < pos + n {
            let (_, st, d1, d2) = evs[ev_idx];
            synth.queue_midi(st, d1, d2);
            ev_idx += 1;
        }
        synth.process(&zeros[..n], &zeros[..n], &mut sl[..n], &mut sr[..n]);
        rack.process(&sl[..n], &sr[..n], &mut fl[..n], &mut fr[..n]);
        out_l[pos..pos + n].copy_from_slice(&fl[..n]);
        out_r[pos..pos + n].copy_from_slice(&fr[..n]);
        pos += n;
    }

    // Wrap tail seamlessly into the loop start so the 8-bar loop breathes continuously
    let mut loop_l = out_l[..loop_samples].to_vec();
    let mut loop_r = out_r[..loop_samples].to_vec();
    for i in loop_samples..total_samples {
        let dst = i - loop_samples;
        if dst < loop_samples {
            loop_l[dst] += out_l[i];
            loop_r[dst] += out_r[i];
        }
    }

    // Gentle peak normalize to -3 dBFS max
    let peak = loop_l
        .iter()
        .chain(loop_r.iter())
        .fold(0.0f32, |m, &x| m.max(x.abs()));
    if peak > 0.001 {
        let gain = 0.70 / peak;
        for x in loop_l.iter_mut().chain(loop_r.iter_mut()) {
            *x = (*x * gain).clamp(-0.98, 0.98);
        }
    }
    (loop_l, loop_r)
}

fn write_wav(path: &Path, l: &[f32], r: &[f32]) -> std::io::Result<()> {
    let mut f = File::create(path)?;
    let n = l.len().min(r.len());
    let data_bytes = (n * 4) as u32;
    let riff_size = 36 + data_bytes;
    f.write_all(b"RIFF")?;
    f.write_all(&riff_size.to_le_bytes())?;
    f.write_all(b"WAVEfmt ")?;
    f.write_all(&16u32.to_le_bytes())?;
    f.write_all(&1u16.to_le_bytes())?; // PCM
    f.write_all(&2u16.to_le_bytes())?; // stereo
    f.write_all(&(SR as u32).to_le_bytes())?;
    f.write_all(&((SR as u32) * 4).to_le_bytes())?;
    f.write_all(&4u16.to_le_bytes())?;
    f.write_all(&16u16.to_le_bytes())?;
    f.write_all(b"data")?;
    f.write_all(&data_bytes.to_le_bytes())?;
    for i in 0..n {
        let il = (l[i].clamp(-1.0, 1.0) * 32767.0).round() as i16;
        let ir = (r[i].clamp(-1.0, 1.0) * 32767.0).round() as i16;
        f.write_all(&il.to_le_bytes())?;
        f.write_all(&ir.to_le_bytes())?;
    }
    Ok(())
}

fn main() {
    let out_dir = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../audio");

    // Chord progression (8 bars = 32 beats, B minor / D major):
    // Bars 1-2 (0..8):   Bm9
    // Bars 3-4 (8..16):  Gmaj9
    // Bars 5-6 (16..24): Dmaj9
    // Bars 7-8 (24..32): F#m7 -> A6

    // 1. Deep warm FM Sub/Bass (Opal FM BASS idx 3 + Ballast + Ribbon)
    let bass_notes = vec![
        NoteEvent { start_beat: 0.0, dur_beats: 3.4, note: 35, vel: 92 }, // B1
        NoteEvent { start_beat: 3.5, dur_beats: 4.3, note: 35, vel: 82 },
        NoteEvent { start_beat: 8.0, dur_beats: 3.4, note: 31, vel: 92 }, // G1
        NoteEvent { start_beat: 11.5, dur_beats: 4.3, note: 31, vel: 82 },
        NoteEvent { start_beat: 16.0, dur_beats: 3.4, note: 38, vel: 92 }, // D2
        NoteEvent { start_beat: 19.5, dur_beats: 4.3, note: 38, vel: 82 },
        NoteEvent { start_beat: 24.0, dur_beats: 3.8, note: 30, vel: 88 }, // F#1
        NoteEvent { start_beat: 28.0, dur_beats: 3.8, note: 33, vel: 90 }, // A1
    ];
    let (bl, br) = render_synth_track(
        Box::new(PluginAdapter::<stave_opal_vst3::Opal>::new()),
        3,
        &bass_notes,
        &["ballast", "ribbon"],
        1.5,
    );
    write_wav(&out_dir.join("_new_bass.wav"), &bl, &br).unwrap();

    // 2. Lush E-Piano broken chord voicings (Opal E PIANO idx 1 + Halo + Engram)
    let chord_roots: [(f64, [u8; 4]); 8] = [
        (0.0,  [54, 57, 61, 62]), // Bm9: F#3 A3 C#4 D4
        (4.0,  [54, 57, 61, 66]), // Bm9 lift: F#3 A3 C#4 F#4
        (8.0,  [50, 54, 57, 59]), // Gmaj9: D3 F#3 A3 B3
        (12.0, [50, 54, 57, 62]), // Gmaj9 lift: D3 F#3 A3 D4
        (16.0, [57, 61, 64, 66]), // Dmaj9: A3 C#4 E4 F#4
        (20.0, [57, 61, 64, 69]), // Dmaj9 lift: A3 C#4 E4 A4
        (24.0, [52, 57, 61, 64]), // F#m7/A: E3 A3 C#4 E4
        (28.0, [55, 57, 61, 64]), // A6/9: G3 A3 C#4 E4
    ];
    let mut chord_notes = Vec::new();
    for (bar_b, tones) in chord_roots {
        for (i, &n) in tones.iter().enumerate() {
            chord_notes.push(NoteEvent {
                start_beat: bar_b + (i as f64) * 0.75,
                dur_beats: 3.2 - (i as f64) * 0.3,
                note: n,
                vel: 66 + (i as u8) * 3,
            });
        }
    }
    let (gl, gr) = render_synth_track(
        Box::new(PluginAdapter::<stave_opal_vst3::Opal>::new()),
        1,
        &chord_notes,
        &["ribbon", "halo", "engram"],
        3.0,
    );
    write_wav(&out_dir.join("_new_chords.wav"), &gl, &gr).unwrap();

    // 3. Atmospheric Space Pad (Opal SPACE PAD idx 7 + Aeolian + Revenant + Saga)
    let pad_notes = vec![
        NoteEvent { start_beat: 0.0, dur_beats: 7.5, note: 54, vel: 68 },  // F#3
        NoteEvent { start_beat: 0.0, dur_beats: 7.5, note: 61, vel: 64 },  // C#4
        NoteEvent { start_beat: 8.0, dur_beats: 7.5, note: 55, vel: 68 },  // G3
        NoteEvent { start_beat: 8.0, dur_beats: 7.5, note: 62, vel: 64 },  // D4
        NoteEvent { start_beat: 16.0, dur_beats: 7.5, note: 57, vel: 68 }, // A3
        NoteEvent { start_beat: 16.0, dur_beats: 7.5, note: 64, vel: 64 }, // E4
        NoteEvent { start_beat: 24.0, dur_beats: 7.5, note: 57, vel: 66 }, // A3
        NoteEvent { start_beat: 24.0, dur_beats: 7.5, note: 61, vel: 64 }, // C#4
    ];
    let (pl, pr) = render_synth_track(
        Box::new(PluginAdapter::<stave_opal_vst3::Opal>::new()),
        7,
        &pad_notes,
        &["aeolian", "revenant", "saga"],
        4.0,
    );
    write_wav(&out_dir.join("_new_pad.wav"), &pl, &pr).unwrap();

    // 4. Expressive, lyrical Lead (Opal WOW MACHINE idx 8 + Ribbon + Eddy + Saga + Engram)
    let lead_notes = vec![
        // Phrase 1 over Bm9
        NoteEvent { start_beat: 1.0, dur_beats: 1.5, note: 66, vel: 72 }, // F#4
        NoteEvent { start_beat: 2.5, dur_beats: 1.0, note: 69, vel: 76 }, // A4
        NoteEvent { start_beat: 3.5, dur_beats: 2.5, note: 73, vel: 78 }, // C#5
        NoteEvent { start_beat: 6.0, dur_beats: 1.5, note: 71, vel: 68 }, // B4
        // Phrase 2 over Gmaj9
        NoteEvent { start_beat: 9.0, dur_beats: 1.5, note: 69, vel: 74 }, // A4
        NoteEvent { start_beat: 10.5, dur_beats: 2.5, note: 66, vel: 70 }, // F#4
        NoteEvent { start_beat: 13.5, dur_beats: 2.0, note: 64, vel: 66 }, // E4
        // Phrase 3 over Dmaj9 (soaring emotional lift)
        NoteEvent { start_beat: 17.0, dur_beats: 1.0, note: 69, vel: 76 }, // A4
        NoteEvent { start_beat: 18.0, dur_beats: 1.5, note: 73, vel: 80 }, // C#5
        NoteEvent { start_beat: 19.5, dur_beats: 2.5, note: 74, vel: 82 }, // D5
        NoteEvent { start_beat: 22.0, dur_beats: 1.5, note: 73, vel: 72 }, // C#5
        // Phrase 4 turnaround
        NoteEvent { start_beat: 24.5, dur_beats: 2.5, note: 69, vel: 70 }, // A4
        NoteEvent { start_beat: 27.5, dur_beats: 3.5, note: 66, vel: 64 }, // F#4
    ];
    let (ll, lr) = render_synth_track(
        Box::new(PluginAdapter::<stave_opal_vst3::Opal>::new()),
        8,
        &lead_notes,
        &["ribbon", "eddy", "saga", "engram"],
        4.0,
    );
    write_wav(&out_dir.join("_new_lead.wav"), &ll, &lr).unwrap();

    println!("Rendered _new_bass.wav, _new_chords.wav, _new_pad.wav, _new_lead.wav");
}
