use stave_web::{PluginAdapter, Rack, WebNode};
use wasm_bindgen::prelude::*;

#[wasm_bindgen(inline_js = "export function log_panic(msg) { console.error('WASM PANIC:', msg); }")]
extern "C" {
    fn log_panic(msg: &str);
}

fn install_panic_hook() {
    static ONCE: std::sync::Once = std::sync::Once::new();
    ONCE.call_once(|| {
        std::panic::set_hook(Box::new(|info| {
            log_panic(&info.to_string());
        }));
    });
}

fn create_node(slug: &str) -> Option<Box<dyn WebNode>> {
    match slug {
        "splinter" => Some(Box::new(PluginAdapter::<stave_splinter_vst3::Splinter>::new())),
        _ => None,
    }
}

/// Single-plugin browser handle (DSP + `stave-raster` UI).
#[wasm_bindgen]
pub struct WebPlugin {
    node: Box<dyn WebNode>,
}

#[wasm_bindgen]
impl WebPlugin {
    #[wasm_bindgen(constructor)]
    pub fn new(slug: &str) -> Result<WebPlugin, JsValue> {
        install_panic_hook();
        let node = create_node(slug)
            .ok_or_else(|| JsValue::from_str(&format!("unknown plugin: {slug}")))?;
        Ok(Self { node })
    }

    pub fn name(&self) -> String {
        self.node.name().to_string()
    }

    pub fn prepare(&mut self, sample_rate: f32, max_frames: usize) {
        self.node.prepare(sample_rate, max_frames);
    }

    pub fn reset(&mut self) {
        self.node.reset();
    }

    pub fn process(&mut self, in_l: &[f32], in_r: &[f32], out_l: &mut [f32], out_r: &mut [f32]) {
        self.node.process(in_l, in_r, out_l, out_r);
    }

    pub fn param_count(&self) -> usize {
        self.node.param_count()
    }

    pub fn param_name(&self, idx: usize) -> Option<String> {
        self.node.param_name(idx)
    }

    pub fn param_get(&self, idx: usize) -> f32 {
        self.node.param_get(idx)
    }

    pub fn param_set(&mut self, idx: usize, norm: f32) {
        self.node.param_set(idx, norm);
    }

    pub fn param_display(&self, idx: usize) -> String {
        self.node.param_display(idx)
    }

    pub fn preset_count(&self) -> usize {
        self.node.preset_count()
    }

    pub fn preset_name(&self, idx: usize) -> Option<String> {
        self.node.preset_name(idx)
    }

    pub fn set_preset(&mut self, idx: usize) -> bool {
        self.node.set_preset(idx)
    }

    pub fn last_preset(&self) -> i32 {
        self.node.last_preset().map(|i| i as i32).unwrap_or(-1)
    }

    pub fn has_face(&self) -> bool {
        self.node.has_face()
    }

    pub fn face_width(&self) -> u32 {
        self.node.face_size().0
    }

    pub fn face_height(&self) -> u32 {
        self.node.face_size().1
    }

    /// Render the plugin face into a caller-provided RGBA8 pixel buffer (`w * h * 4` bytes).
    /// Un-premultiplies alpha into straight RGBA8 so HTML5 Canvas `ImageData` displays accurately.
    pub fn render_face(&mut self, scale: f64, time: f64, out_rgba: &mut [u8]) -> bool {
        let Some((w, h, px)) = self.node.render_face(scale, time) else {
            return false;
        };
        let need = (w as usize) * (h as usize) * 4;
        if out_rgba.len() < need || px.len() < need {
            return false;
        }
        for i in (0..need).step_by(4) {
            let a = px[i + 3];
            if a == 0 {
                out_rgba[i..i + 4].copy_from_slice(&[0, 0, 0, 0]);
            } else if a == 255 {
                out_rgba[i..i + 4].copy_from_slice(&px[i..i + 4]);
            } else {
                let inv = 255.0 / (a as f32);
                out_rgba[i] = ((px[i] as f32) * inv).min(255.0) as u8;
                out_rgba[i + 1] = ((px[i + 1] as f32) * inv).min(255.0) as u8;
                out_rgba[i + 2] = ((px[i + 2] as f32) * inv).min(255.0) as u8;
                out_rgba[i + 3] = a;
            }
        }
        true
    }

    pub fn pointer_move(&mut self, x: f64, y: f64) -> bool {
        self.node.pointer_move(x, y)
    }

    pub fn pointer_down(&mut self, x: f64, y: f64, shift: bool, clicks: u32) -> bool {
        self.node.pointer_down(x, y, shift, clicks)
    }

    pub fn pointer_drag(&mut self, x: f64, y: f64, shift: bool) {
        self.node.pointer_drag(x, y, shift);
    }

    pub fn pointer_up(&mut self) {
        self.node.pointer_up();
    }

    pub fn wheel(&mut self, x: f64, y: f64, dy: f64, shift: bool) {
        self.node.wheel(x, y, dy, shift);
    }
}

/// Single-plugin browser rack for AudioWorklet processing.
#[wasm_bindgen]
pub struct WebRack {
    rack: Rack,
}

#[wasm_bindgen]
impl WebRack {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        install_panic_hook();
        Self { rack: Rack::new() }
    }

    pub fn clear(&mut self) {
        self.rack.clear();
    }

    pub fn push(&mut self, slug: &str) -> Result<(), JsValue> {
        let node = create_node(slug)
            .ok_or_else(|| JsValue::from_str(&format!("unknown plugin: {slug}")))?;
        self.rack.push(node);
        Ok(())
    }

    pub fn prepare(&mut self, sample_rate: f32, max_frames: usize) {
        self.rack.prepare(sample_rate, max_frames);
    }

    pub fn process(&mut self, in_l: &[f32], in_r: &[f32], out_l: &mut [f32], out_r: &mut [f32]) {
        self.rack.process(in_l, in_r, out_l, out_r);
    }

    pub fn slot_count(&self) -> usize {
        self.rack.slots().len()
    }

    pub fn slot_midi(&mut self, slot: usize, status: u8, data1: u8, data2: u8) {
        if let Some(s) = self.rack.slots_mut().get_mut(slot) {
            s.node.queue_midi(status, data1, data2);
        }
    }

    pub fn set_bypass(&mut self, slot: usize, bypass: bool) {
        if let Some(s) = self.rack.slots_mut().get_mut(slot) {
            s.bypass = bypass;
        }
    }

    pub fn slot_param_set(&mut self, slot: usize, param_idx: usize, norm: f32) {
        if let Some(s) = self.rack.slots_mut().get_mut(slot) {
            s.node.param_set(param_idx, norm);
        }
    }

    pub fn slot_set_preset(&mut self, slot: usize, preset_idx: usize) -> bool {
        self.rack
            .slots_mut()
            .get_mut(slot)
            .map(|s| s.node.set_preset(preset_idx))
            .unwrap_or(false)
    }

    pub fn slot_tap_count(&self, slot: usize) -> usize {
        self.rack
            .slots()
            .get(slot)
            .map(|s| s.node.tap_count())
            .unwrap_or(0)
    }

    pub fn slot_tap_name(&self, slot: usize, idx: usize) -> Option<String> {
        self.rack
            .slots()
            .get(slot)
            .and_then(|s| s.node.tap_name(idx))
    }

    pub fn slot_tap_value(&self, slot: usize, idx: usize) -> f64 {
        self.rack
            .slots()
            .get(slot)
            .map(|s| s.node.tap_value(idx))
            .unwrap_or(0.0)
    }
}
