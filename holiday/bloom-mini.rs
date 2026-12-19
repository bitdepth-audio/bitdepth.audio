//! Bloom Mini: a small, sample-clocked holiday instrument for the web.
#![allow(static_mut_refs)]
use std::f32::consts::TAU;
const N: usize = 128;
static mut OUT: [f32; N * 2] = [0.0; N * 2];
static mut RATE: f32 = 48000.0;
static mut CLOCK: f32 = 0.0;
static mut STEP: usize = 0;
static mut PH: [f32; 5] = [0.0; 5];
static mut ENV: [f32; 5] = [0.0; 5];
static mut FREQ: [f32; 5] = [0.0; 5];
static mut NOISE: u32 = 1234567;
static mut ECHO: [f32; 32768] = [0.0; 32768];
static mut POS: usize = 0;
static mut ENERGY: f32 = 0.5;
static mut SPARK: bool = false;
fn hz(n: i32) -> f32 { 440.0 * 2.0_f32.powf((n as f32 - 69.0) / 12.0) }
#[no_mangle]
pub unsafe extern "C" fn init(rate: f32) { RATE = rate.clamp(22050.0, 96000.0); CLOCK = 0.0; STEP = 0; }
#[no_mangle]
pub unsafe extern "C" fn energy(v: f32) { ENERGY = v.clamp(0.0, 1.0); }
#[no_mangle]
pub unsafe extern "C" fn sparkle() { SPARK = true; }
#[no_mangle]
pub extern "C" fn output() -> *mut f32 { std::ptr::addr_of_mut!(OUT) as *mut f32 }
#[no_mangle]
pub unsafe extern "C" fn render() {
    let roots = match MOOD {
        1 => [60, 55, 57, 53],
        2 => [55, 60, 57, 53],
        3 => [50, 46, 53, 48],
        4 => [45, 48, 53, 52],
        _ => [48, 44, 51, 46]
    };
    let melody = [0, 7, 12, 15, 19, 15, 12, 7, 0, 12, 15, 22, 19, 15, 7, 12];
    for i in 0..N {
        if CLOCK <= 0.0 {
            let root = roots[(STEP / 8) % 4];
            FREQ[0] = hz(root - 12); ENV[0] = if STEP % 2 == 0 { 0.65 } else { 0.18 };
            FREQ[1] = hz(root + 12 + melody[(STEP + SCENE_SEED as usize % 16) % 16]); ENV[1] = 0.42;
            FREQ[2] = hz(root + 7); if STEP % 4 == 0 { ENV[2] = 0.23; }
            ENV[3] = if STEP % 2 == 0 { 0.7 * ENERGY } else { 0.15 };
            STEP = (STEP + 1) % 32;
            CLOCK += RATE * 60.0 / BPM / 2.0;
        }
        if SPARK { FREQ[4] = 1568.0; ENV[4] = 0.55; PH[4] = 0.0; SPARK = false; }
        CLOCK -= 1.0;
        let mut v = [0.0_f32; 5];
        for k in 0..5 {
            PH[k] = (PH[k] + FREQ[k] / RATE).fract();
            let p = PH[k] * TAU;
            v[k] = match k {
                0 => (p.sin() + 0.22 * (2.0*p).sin()) * ENV[k],
                1 | 4 => (p.sin() + 0.40*(p*2.01).sin() + 0.17*(p*3.98).sin()) * ENV[k],
                2 => (p.sin() + 0.15*(p*2.0).sin()) * ENV[k],
                _ => { NOISE ^= NOISE << 13; NOISE ^= NOISE >> 17; NOISE ^= NOISE << 5;
                    ((NOISE as f32 / u32::MAX as f32)*2.0-1.0) * ENV[k] * 0.22 }
            };
            let decay = [0.99987, 0.99976, 0.99995, 0.9982, 0.99982][k];
            ENV[k] *= decay;
        }
        let delay = ECHO[POS];
        let synth = midi_sample();
        let dry = (v[0]*0.38 + v[1]*0.27 + v[2]*0.20 + v[3]*0.18 + v[4]*0.30) * 0.65 * MUSIC + synth;
        ECHO[POS] = dry + delay * 0.35;
        POS = (POS + 1) & 32767;
        OUT[i*2] = (dry + delay*0.25).tanh();
        OUT[i*2+1] = (dry - v[1]*0.035 + delay*0.32).tanh();
    }
}

#[derive(Clone, Copy)]
struct Voice { channel: usize, note: u8, phase: f32, step: f32, env: f32, amplitude: f32, velocity: f32, release: bool, held: bool, active: bool }
const EMPTY: Voice = Voice {channel:0,note:0,phase:0.0,step:0.0,env:0.0,amplitude:1.0,velocity:0.0,release:false,held:false,active:false};
static mut VOICES: [Voice; 24] = [EMPTY; 24];
static mut BEND: [f32;16] = [0.0;16];
static mut VOLUME: [f32;16] = [0.8;16];
static mut EXPRESSION: [f32;16] = [1.0;16];
static mut MODULATION: [f32;16] = [0.0;16];
static mut PRESSURE: [f32;16] = [1.0;16];
static mut PROGRAM: [u8;16] = [0;16];
static mut PEDAL: [bool;16] = [false;16];
static mut MUSIC: f32 = 1.0;
static mut BPM: f32 = 108.0;
static mut SAMPLES: u64 = 0;
static mut LAST_TICK: u64 = 0;
#[no_mangle]
pub unsafe extern "C" fn music(on: f32) { MUSIC = on.clamp(0.0,1.0); }
#[no_mangle]
pub unsafe extern "C" fn midi(status: u32, a: u32, b: u32) {
    let ch = (status & 15) as usize;
    if status == 248 {
        if LAST_TICK > 0 && SAMPLES > LAST_TICK {
            let bpm = RATE * 60.0 / ((SAMPLES-LAST_TICK) as f32 * 24.0);
            if (40.0..=240.0).contains(&bpm) { BPM = BPM*0.85+bpm*0.15; }
        }
        LAST_TICK = SAMPLES; return;
    }
    if status == 250 || status == 251 { CLOCK=0.0; STEP=0; return; }
    if status >= 240 { return; }
    match status & 240 {
      144 if b > 0 => {
        let mut slot=0;
        for i in 0..24 { if !VOICES[i].active {slot=i; break;} if VOICES[i].env < VOICES[slot].env {slot=i;} }
        VOICES[slot]=Voice {channel:ch,note:a.min(127) as u8,phase:0.0,step:hz(a.min(127) as i32)*2.0_f32.powf(BEND[ch]/12.0)/RATE,env:0.0,amplitude:1.0,velocity:b.min(127) as f32/127.0,release:false,held:true,active:true};
      },
      128 | 144 => { for v in &mut VOICES {if v.active && v.channel==ch && v.note==a as u8 {v.held=false; if !PEDAL[ch] {v.release=true;}}} },
      176 => match a {
        1 => MODULATION[ch]=b as f32/127.0,
        7 => VOLUME[ch]=b as f32/127.0,
        11 => EXPRESSION[ch]=b as f32/127.0,
        64 => {PEDAL[ch]=b>=64; if !PEDAL[ch] {for v in &mut VOICES {if v.channel==ch && !v.held {v.release=true;}}}},
        120 => {for v in &mut VOICES {if v.channel==ch {v.active=false;}}},
        123 => {for v in &mut VOICES {if v.channel==ch {v.release=true;v.held=false;}}},
        121 => {BEND[ch]=0.0;MODULATION[ch]=0.0;EXPRESSION[ch]=1.0;PEDAL[ch]=false;},
        _ => ()
      },
      192 => PROGRAM[ch]=a.min(127) as u8,
      208 => PRESSURE[ch]=0.5+0.5*a as f32/127.0,
      224 => {
        BEND[ch]=(((b<<7)|a) as f32-8192.0)/8192.0*2.0;
        for v in &mut VOICES { if v.active && v.channel==ch {v.step=hz(v.note as i32)*2.0_f32.powf(BEND[ch]/12.0)/RATE;} }
      },
      _ => ()
    }
}
unsafe fn midi_sample() -> f32 {
    SAMPLES=SAMPLES.wrapping_add(1);
    let mut sum=0.0;
    for v in &mut VOICES {
        if !v.active {continue;}
        let ch=v.channel;
        if v.release {v.env*=0.9992; if v.env<0.0001 {v.active=false;continue;}}
        else {v.env+=(1.0-v.env)*0.003;}
        v.phase=(v.phase+v.step).fract();
        let p=v.phase*TAU;
        let family=PROGRAM[ch]/8;
        let (tone,decay)=match family {
          0 => (p.sin()+0.38*(p*2.0).sin()+0.16*(p*3.0).sin(),1.6),
          1 => (p.sin()+0.52*(p*2.0).sin()+0.30*(p*5.0).sin(),2.4),
          2 => (p.sin()+0.42*(p*2.0).sin()+0.24*(p*4.0).sin(),0.0),
          5 | 6 => (p.sin()+0.35*(p*2.0).sin()+0.27*(p*3.0).sin()+0.10*(p*5.0).sin(),0.0),
          10 => (p.sin()+0.35*(p*3.0).sin()+0.17*(p*5.0).sin(),0.0),
          _ => (p.sin()+0.22*(p*2.0).sin()+0.12*(p*3.0).sin(),0.3)
        };
        v.amplitude *= 1.0-decay/RATE;
        sum+=(tone+MODULATION[ch]*0.12*(p*3.0).sin())*v.env*v.amplitude*v.velocity*VOLUME[ch]*EXPRESSION[ch]*PRESSURE[ch]*0.20;
    }
    sum
}

static mut SCENE_SEED: u32 = 0;
static mut MOOD: u32 = 0;
#[no_mangle]
pub unsafe extern "C" fn scene(seed: u32, mood: u32) {
    SCENE_SEED=seed; MOOD=mood.min(4);
    BPM=92.0+(seed%17) as f32+MOOD as f32*3.0;
    CLOCK=0.0; STEP=0;
}
