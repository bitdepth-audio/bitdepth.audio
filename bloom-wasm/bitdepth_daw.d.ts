/* tslint:disable */
/* eslint-disable */

export function register_web_stem(name: string, rate: number, left: Float32Array, right: Float32Array): void;

export function start_bloom(canvas_id: string, session_json?: string | null): Promise<void>;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly register_web_stem: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly start_bloom: (a: number, b: number, c: number, d: number) => number;
    readonly __wasm_bindgen_func_elem_5289: (a: number, b: number, c: number, d: number) => void;
    readonly __wasm_bindgen_func_elem_5308: (a: number, b: number, c: number, d: number) => void;
    readonly __wasm_bindgen_func_elem_1473: (a: number, b: number, c: number) => void;
    readonly __wasm_bindgen_func_elem_3592: (a: number, b: number, c: number) => void;
    readonly __wasm_bindgen_func_elem_3594: (a: number, b: number, c: number) => void;
    readonly __wasm_bindgen_func_elem_3596: (a: number, b: number) => void;
    readonly __wbindgen_export: (a: number, b: number) => number;
    readonly __wbindgen_export2: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_export3: (a: number) => void;
    readonly __wbindgen_export4: (a: number, b: number, c: number) => void;
    readonly __wbindgen_export5: (a: number, b: number) => void;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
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
