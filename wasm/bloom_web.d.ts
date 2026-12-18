/* tslint:disable */
/* eslint-disable */

/**
 * Single-plugin browser handle (DSP + `stave-raster` UI).
 */
export class WebPlugin {
    free(): void;
    [Symbol.dispose](): void;
    face_height(): number;
    face_width(): number;
    has_face(): boolean;
    last_preset(): number;
    name(): string;
    constructor(slug: string);
    param_count(): number;
    param_display(idx: number): string;
    param_get(idx: number): number;
    param_name(idx: number): string | undefined;
    param_set(idx: number, norm: number): void;
    pointer_down(x: number, y: number, shift: boolean, clicks: number): boolean;
    pointer_drag(x: number, y: number, shift: boolean): void;
    pointer_move(x: number, y: number): boolean;
    pointer_up(): void;
    prepare(sample_rate: number, max_frames: number): void;
    preset_count(): number;
    preset_name(idx: number): string | undefined;
    process(in_l: Float32Array | number[], in_r: Float32Array | number[], out_l: Float32Array, out_r: Float32Array): void;
    /**
     * Render the plugin face into a caller-provided RGBA8 pixel buffer (`w * h * 4` bytes).
     * Un-premultiplies alpha into straight RGBA8 so HTML5 Canvas `ImageData` displays accurately.
     */
    render_face(scale: number, time: number, out_rgba: Uint8Array): boolean;
    reset(): void;
    set_preset(idx: number): boolean;
    set_tap(name: string, value: number): void;
    wheel(x: number, y: number, dy: number, shift: boolean): void;
}

/**
 * Composable multi-plugin serial rack for an audio track.
 */
export class WebRack {
    free(): void;
    [Symbol.dispose](): void;
    clear(): void;
    constructor();
    prepare(sample_rate: number, max_frames: number): void;
    process(in_l: Float32Array | number[], in_r: Float32Array | number[], out_l: Float32Array, out_r: Float32Array): void;
    push(slug: string): void;
    set_bypass(slot: number, bypass: boolean): void;
    slot_count(): number;
    slot_midi(slot: number, status: number, data1: number, data2: number): void;
    slot_param_set(slot: number, param_idx: number, norm: number): void;
    slot_set_preset(slot: number, preset_idx: number): boolean;
    slot_tap_count(slot: number): number;
    slot_tap_name(slot: number, idx: number): string | undefined;
    slot_tap_value(slot: number, idx: number): number;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_webplugin_free: (a: number, b: number) => void;
    readonly __wbg_webrack_free: (a: number, b: number) => void;
    readonly webplugin_face_height: (a: number) => number;
    readonly webplugin_face_width: (a: number) => number;
    readonly webplugin_has_face: (a: number) => number;
    readonly webplugin_last_preset: (a: number) => number;
    readonly webplugin_name: (a: number) => [number, number];
    readonly webplugin_new: (a: number, b: number) => [number, number, number];
    readonly webplugin_param_count: (a: number) => number;
    readonly webplugin_param_display: (a: number, b: number) => [number, number];
    readonly webplugin_param_get: (a: number, b: number) => number;
    readonly webplugin_param_name: (a: number, b: number) => [number, number];
    readonly webplugin_param_set: (a: number, b: number, c: number) => void;
    readonly webplugin_pointer_down: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly webplugin_pointer_drag: (a: number, b: number, c: number, d: number) => void;
    readonly webplugin_pointer_move: (a: number, b: number, c: number) => number;
    readonly webplugin_pointer_up: (a: number) => void;
    readonly webplugin_prepare: (a: number, b: number, c: number) => void;
    readonly webplugin_preset_count: (a: number) => number;
    readonly webplugin_preset_name: (a: number, b: number) => [number, number];
    readonly webplugin_process: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: any, i: number, j: number, k: any) => void;
    readonly webplugin_render_face: (a: number, b: number, c: number, d: number, e: number, f: any) => number;
    readonly webplugin_reset: (a: number) => void;
    readonly webplugin_set_preset: (a: number, b: number) => number;
    readonly webplugin_set_tap: (a: number, b: number, c: number, d: number) => void;
    readonly webplugin_wheel: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly webrack_clear: (a: number) => void;
    readonly webrack_new: () => number;
    readonly webrack_prepare: (a: number, b: number, c: number) => void;
    readonly webrack_process: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: any, i: number, j: number, k: any) => void;
    readonly webrack_push: (a: number, b: number, c: number) => [number, number];
    readonly webrack_set_bypass: (a: number, b: number, c: number) => void;
    readonly webrack_slot_count: (a: number) => number;
    readonly webrack_slot_midi: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly webrack_slot_param_set: (a: number, b: number, c: number, d: number) => void;
    readonly webrack_slot_set_preset: (a: number, b: number, c: number) => number;
    readonly webrack_slot_tap_count: (a: number, b: number) => number;
    readonly webrack_slot_tap_name: (a: number, b: number, c: number) => [number, number];
    readonly webrack_slot_tap_value: (a: number, b: number, c: number) => number;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
