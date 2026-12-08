//! `stave-web` — Composable browser/WASM adapter for any `stave` plugin.
//!
//! Independent of any DAW or specific plugin: adapts any `P: stave::Plugin + stave::Exported`
//! into a `WebNode` with real-time stereo DSP (`process`) and software-rendered UI (`stave-raster`
//! + `stave-face`), and composes multiple `WebNode`s into a serial `Rack`.

use std::cell::{Cell, RefCell};
use std::sync::Arc;

use stave::__export::Shell;
use stave_core::params::{AnyParam, ParamId, Params as ParamTable};
use stave_core::runtime::Erased;
use stave_core::telemetry::TapId;
use stave_core::{Block, Controller, Environment, Event, InputBuffer, Layout, Normalized, OutputBuffer, Preset, Telemetry};
use stave_face::{Mods, Runtime as FaceRuntime};
use stave_font::FontText;
use stave_raster::Canvas;
use stave_ui::scene::pt;

/// A composable browser audio + UI node.
pub trait WebNode {
    fn name(&self) -> &'static str;
    fn prepare(&mut self, sample_rate: f32, max_frames: usize);
    fn reset(&mut self);
    fn queue_midi(&mut self, _status: u8, _data1: u8, _data2: u8) {}
    fn process(&mut self, in_l: &[f32], in_r: &[f32], out_l: &mut [f32], out_r: &mut [f32]);

    fn param_count(&self) -> usize;
    fn param_name(&self, idx: usize) -> Option<String>;
    fn param_get(&self, idx: usize) -> f32;
    fn param_set(&mut self, idx: usize, norm: f32);
    fn param_display(&self, idx: usize) -> String;

    fn preset_count(&self) -> usize;
    fn preset_name(&self, idx: usize) -> Option<String>;
    fn set_preset(&mut self, idx: usize) -> bool;
    fn last_preset(&self) -> Option<usize>;

    fn tap_count(&self) -> usize;
    fn tap_name(&self, idx: usize) -> Option<String>;
    fn tap_value(&self, idx: usize) -> f64;
    fn set_tap_override(&mut self, name: &str, value: f64);

    fn has_face(&self) -> bool;
    fn face_size(&self) -> (u32, u32);
    fn render_face(&mut self, scale: f64, time: f64) -> Option<(u32, u32, &[u8])>;

    fn pointer_move(&mut self, x: f64, y: f64) -> bool;
    fn pointer_down(&mut self, x: f64, y: f64, fine: bool, clicks: u32) -> bool;
    fn pointer_drag(&mut self, x: f64, y: f64, fine: bool);
    fn pointer_up(&mut self);
    fn wheel(&mut self, x: f64, y: f64, dy: f64, fine: bool);
}

struct AdapterController {
    table: Arc<dyn ParamTable>,
    presets: Arc<[Preset]>,
    telemetry: Arc<Telemetry>,
    last_preset: Cell<Option<usize>>,
    tap_overrides: RefCell<Vec<(String, f64)>>,
}

impl Controller for AdapterController {
    fn param(&self, id: ParamId) -> Option<&dyn AnyParam> {
        self.table.by_id(id)
    }
    fn begin(&self, _id: ParamId) {}
    fn set(&self, id: ParamId, normalized: Normalized) {
        if let Some(p) = self.table.by_id(id) {
            p.set_normalized(normalized.into());
        }
    }
    fn end(&self, _id: ParamId) {}
    fn tap(&self, id: TapId) -> f64 {
        let name = id.name();
        if let Some((_, v)) = self.tap_overrides.borrow().iter().find(|(k, _)| k == name) {
            return *v;
        }
        self.telemetry.value(id).unwrap_or(0.0)
    }
    fn presets(&self) -> &[Preset] {
        &self.presets
    }
    fn preset(&self) -> Option<usize> {
        self.last_preset.get()
    }
    fn apply_preset(&self, index: usize) {
        if let Some(pr) = self.presets.get(index) {
            for (id, norm) in &pr.values {
                if let Some(p) = self.table.by_id(*id) {
                    p.set_normalized(*norm);
                }
            }
            self.last_preset.set(Some(index));
        }
    }
}

/// Adapts any `stave` plugin into a `WebNode` (DSP + `stave-face` / `stave-raster` UI).
pub struct PluginAdapter<P: stave::Plugin + stave::Exported> {
    shell: Shell<P>,
    ctrl: AdapterController,
    sample_rate: f32,
    face_rt: Option<FaceRuntime>,
    canvas: Canvas,
    text: FontText,
    pending_events: Vec<Event>,
}

impl<P: stave::Plugin + stave::Exported> PluginAdapter<P> {
    pub fn new() -> Self {
        let telemetry = Telemetry::new();
        let shell = Shell::<P>::new(&telemetry);
        let table: Arc<dyn ParamTable> = shell.params().clone();
        let presets: Arc<[Preset]> = P::presets(shell.params()).into();
        let mut text = FontText;
        let face_rt = P::face(shell.params()).map(|face| FaceRuntime::new(face, &mut text));
        let (w, h) = face_rt.as_ref().map(|r| r.size()).unwrap_or((0.0, 0.0));
        let canvas = Canvas::new((w.ceil() as usize).max(1), (h.ceil() as usize).max(1));
        let ctrl = AdapterController {
            table,
            presets,
            telemetry,
            last_preset: Cell::new(None),
            tap_overrides: RefCell::new(Vec::new()),
        };
        Self {
            shell,
            ctrl,
            sample_rate: 48000.0,
            face_rt,
            canvas,
            text,
            pending_events: Vec::with_capacity(16),
        }
    }
}

impl<P: stave::Plugin + stave::Exported> Default for PluginAdapter<P> {
    fn default() -> Self {
        Self::new()
    }
}

impl<P: stave::Plugin + stave::Exported> WebNode for PluginAdapter<P> {
    fn name(&self) -> &'static str {
        P::INFO.name
    }

    fn prepare(&mut self, sample_rate: f32, max_frames: usize) {
        self.sample_rate = sample_rate;
        let layout = P::LAYOUTS.first().copied().unwrap_or(Layout::STEREO);
        let env = Environment { sample_rate, max_block: max_frames, layout };
        self.shell.prepare(&env);
        self.shell.reset();
    }

    fn reset(&mut self) {
        self.pending_events.clear();
        self.shell.reset();
    }

    fn queue_midi(&mut self, status: u8, data1: u8, data2: u8) {
        if let Some(ev) = Event::from_midi(0, status, data1, data2) {
            self.pending_events.push(ev);
        }
    }

    fn process(&mut self, in_l: &[f32], in_r: &[f32], out_l: &mut [f32], out_r: &mut [f32]) {
        let frames = in_l.len().min(in_r.len()).min(out_l.len()).min(out_r.len());
        let mut in_ptrs = [core::ptr::null_mut(); 2];
        let mut out_ptrs = [core::ptr::null_mut(); 2];
        let input = InputBuffer::from_slices(&mut in_ptrs, [&in_l[..frames], &in_r[..frames]], frames);
        let (ol, or) = (&mut out_l[..frames], &mut out_r[..frames]);
        let output = OutputBuffer::from_slices(&mut out_ptrs, [ol, or], frames);
        let mut block = Block::new(self.sample_rate, frames, input, output).with_events(&self.pending_events);
        self.shell.process(&mut block);
        self.pending_events.clear();
    }

    fn param_count(&self) -> usize {
        self.ctrl.table.count()
    }

    fn param_name(&self, idx: usize) -> Option<String> {
        self.ctrl.table.by_index(idx).map(|p| p.meta().name.to_string())
    }

    fn param_get(&self, idx: usize) -> f32 {
        self.ctrl
            .table
            .by_index(idx)
            .map(|p| p.normalized() as f32)
            .unwrap_or(0.0)
    }

    fn param_set(&mut self, idx: usize, norm: f32) {
        if let Some(p) = self.ctrl.table.by_index(idx) {
            p.set_normalized((norm as f64).clamp(0.0, 1.0));
        }
    }

    fn param_display(&self, idx: usize) -> String {
        self.ctrl
            .table
            .by_index(idx)
            .map(|p| p.format(p.normalized()).to_string())
            .unwrap_or_default()
    }

    fn preset_count(&self) -> usize {
        self.ctrl.presets.len()
    }

    fn preset_name(&self, idx: usize) -> Option<String> {
        self.ctrl.presets.get(idx).map(|pr| pr.name.to_string())
    }

    fn set_preset(&mut self, idx: usize) -> bool {
        if idx < self.ctrl.presets.len() {
            self.ctrl.apply_preset(idx);
            true
        } else {
            false
        }
    }

    fn last_preset(&self) -> Option<usize> {
        self.ctrl.last_preset.get()
    }

    fn tap_count(&self) -> usize {
        self.ctrl.telemetry.taps().len()
    }

    fn tap_name(&self, idx: usize) -> Option<String> {
        self.ctrl.telemetry.taps().get(idx).map(|t| t.name.clone())
    }

    fn tap_value(&self, idx: usize) -> f64 {
        self.ctrl.telemetry.taps().get(idx).map(|t| t.latest).unwrap_or(0.0)
    }

    fn set_tap_override(&mut self, name: &str, value: f64) {
        let mut list = self.ctrl.tap_overrides.borrow_mut();
        if let Some(entry) = list.iter_mut().find(|(k, _)| k == name) {
            entry.1 = value;
        } else {
            list.push((name.to_string(), value));
        }
    }

    fn has_face(&self) -> bool {
        self.face_rt.is_some()
    }

    fn face_size(&self) -> (u32, u32) {
        self.face_rt
            .as_ref()
            .map(|r| {
                let (w, h) = r.size();
                (w.ceil() as u32, h.ceil() as u32)
            })
            .unwrap_or((0, 0))
    }

    fn render_face(&mut self, scale: f64, time: f64) -> Option<(u32, u32, &[u8])> {
        let rt = self.face_rt.as_mut()?;
        let (w, h) = rt.size();
        let pw = ((w * scale).ceil() as usize).max(1);
        let ph = ((h * scale).ceil() as usize).max(1);
        if self.canvas.w() != pw || self.canvas.h() != ph {
            self.canvas = Canvas::new(pw, ph);
        }
        rt.update(&self.ctrl, scale, time, &mut self.canvas, &mut self.text);
        Some((pw as u32, ph as u32, self.canvas.pixels()))
    }

    fn pointer_move(&mut self, x: f64, y: f64) -> bool {
        self.face_rt
            .as_mut()
            .map(|rt| rt.pointer_move(&self.ctrl, pt(x, y)))
            .unwrap_or(false)
    }

    fn pointer_down(&mut self, x: f64, y: f64, fine: bool, clicks: u32) -> bool {
        let mods = Mods { fine, reset: false };
        self.face_rt
            .as_mut()
            .map(|rt| rt.pointer_down(&self.ctrl, pt(x, y), mods, clicks))
            .unwrap_or(false)
    }

    fn pointer_drag(&mut self, x: f64, y: f64, fine: bool) {
        let mods = Mods { fine, reset: false };
        if let Some(rt) = self.face_rt.as_mut() {
            rt.pointer_drag(&self.ctrl, pt(x, y), mods);
        }
    }

    fn pointer_up(&mut self) {
        if let Some(rt) = self.face_rt.as_mut() {
            rt.pointer_up(&self.ctrl);
        }
    }

    fn wheel(&mut self, x: f64, y: f64, dy: f64, fine: bool) {
        let mods = Mods { fine, reset: false };
        if let Some(rt) = self.face_rt.as_mut() {
            rt.wheel(&self.ctrl, pt(x, y), dy, mods);
        }
    }
}

/// A slot inside a composable `Rack`.
pub struct RackSlot {
    pub node: Box<dyn WebNode>,
    pub bypass: bool,
}

/// A composable serial chain of `WebNode`s with preallocated scratch buffers.
pub struct Rack {
    slots: Vec<RackSlot>,
    scratch_l: Vec<f32>,
    scratch_r: Vec<f32>,
    sample_rate: f32,
    max_frames: usize,
}

impl Rack {
    pub fn new() -> Self {
        Self {
            slots: Vec::new(),
            scratch_l: vec![0.0; 1024],
            scratch_r: vec![0.0; 1024],
            sample_rate: 48000.0,
            max_frames: 1024,
        }
    }

    pub fn push(&mut self, mut node: Box<dyn WebNode>) {
        node.prepare(self.sample_rate, self.max_frames);
        self.slots.push(RackSlot { node, bypass: false });
    }

    pub fn clear(&mut self) {
        self.slots.clear();
    }

    pub fn slots(&self) -> &[RackSlot] {
        &self.slots
    }

    pub fn slots_mut(&mut self) -> &mut [RackSlot] {
        &mut self.slots
    }

    pub fn prepare(&mut self, sample_rate: f32, max_frames: usize) {
        self.sample_rate = sample_rate;
        self.max_frames = max_frames.max(128);
        if self.scratch_l.len() < self.max_frames {
            self.scratch_l.resize(self.max_frames, 0.0);
            self.scratch_r.resize(self.max_frames, 0.0);
        }
        for slot in &mut self.slots {
            slot.node.prepare(sample_rate, self.max_frames);
        }
    }

    pub fn process(&mut self, in_l: &[f32], in_r: &[f32], out_l: &mut [f32], out_r: &mut [f32]) {
        let frames = in_l.len().min(in_r.len()).min(out_l.len()).min(out_r.len());
        out_l[..frames].copy_from_slice(&in_l[..frames]);
        out_r[..frames].copy_from_slice(&in_r[..frames]);
        for slot in &mut self.slots {
            if slot.bypass {
                continue;
            }
            self.scratch_l[..frames].copy_from_slice(&out_l[..frames]);
            self.scratch_r[..frames].copy_from_slice(&out_r[..frames]);
            slot.node.process(
                &self.scratch_l[..frames],
                &self.scratch_r[..frames],
                &mut out_l[..frames],
                &mut out_r[..frames],
            );
        }
    }
}

impl Default for Rack {
    fn default() -> Self {
        Self::new()
    }
}
