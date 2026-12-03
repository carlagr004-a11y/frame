// A Web Worker that runs any Transformers.js pipeline, with progress, WebGPU when available, and a
// fallback to WebAssembly. Built from the workers of AI Showcase. Use it with worker-rpc.js:
//
//   // main.js
//   import { createWorkerClient } from './worker-rpc.js';
//   const ai = createWorkerClient(new Worker(new URL('./transformers-worker.js', import.meta.url), { type: 'module' }));
//   const info = await ai.call('load', { task: 'feature-extraction', model: 'Xenova/all-MiniLM-L6-v2' }, { onProgress: (p) => bar.value = p.fraction });
//   const vectors = await ai.call('run', { task: 'feature-extraction', model: 'Xenova/all-MiniLM-L6-v2', input: ['a text'], options: { pooling: 'mean', normalize: true } });
//
// Results come back as plain data (arrays, numbers, pictures as { width, height, channels, data }),
// because class instances such as Tensor do not survive the trip between threads.

import { pipeline, RawImage } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
import { exposeToPage } from './worker-rpc.js';

/** @type {Map<string, Promise<any>>} loaded pipelines, by task and model */
const loaded = new Map();
/** @type {{ device: string, f16: boolean } | null} */
let device = null;

async function chooseDevice(forceWasm = false) {
  if (device) return device;
  if (!forceWasm) {
    try {
      const adapter = await navigator.gpu?.requestAdapter();
      if (adapter) return (device = { device: 'webgpu', f16: adapter.features.has('shader-f16') });
    } catch {
      // fall through to WebAssembly
    }
  }
  return (device = { device: 'wasm', f16: false });
}

/**
 * Precision per device: 16-bit on graphics cards that support it, 32-bit on others, 8-bit on the
 * processor. Some models need other choices; pass dtype yourself then.
 */
const defaultDtype = (/** @type {{ device: string, f16: boolean }} */ d) => (d.device === 'webgpu' ? (d.f16 ? 'fp16' : 'fp32') : 'q8');

/** Turn pipeline output into data that can be posted to the page. @param {any} value */
function plain(value) {
  if (value instanceof RawImage) return { width: value.width, height: value.height, channels: value.channels, data: value.data };
  if (value && typeof value.tolist === 'function') return value.tolist(); // Tensor
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object' && value.constructor === Object) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
  }
  return value;
}

exposeToPage({
  /**
   * @param {{ task: string, model: string, revision?: string, dtype?: any, forceWasm?: boolean }} params
   * @param {(p: { file?: string, loaded: number, total: number, fraction: number }) => void} progress
   */
  async load({ task, model, revision, dtype, forceWasm }, progress) {
    const d = await chooseDevice(forceWasm);
    const key = `${task}|${model}`;
    if (!loaded.has(key)) {
      /** @type {Record<string, { loaded: number, total: number }>} */
      const files = {};
      loaded.set(key, pipeline(/** @type {any} */ (task), model, {
        device: /** @type {any} */ (d.device),
        dtype: dtype ?? defaultDtype(d),
        ...(revision ? { revision } : {}),
        progress_callback: (/** @type {any} */ info) => {
          if (info.status !== 'progress' || !info.file) return;
          files[info.file] = { loaded: info.loaded ?? 0, total: info.total ?? 0 };
          const sum = Object.values(files).reduce((a, f) => ({ loaded: a.loaded + f.loaded, total: a.total + f.total }), { loaded: 0, total: 0 });
          progress({ file: info.file, ...sum, fraction: sum.total ? sum.loaded / sum.total : 0 });
        },
      }));
    }
    await loaded.get(key);
    return { device: d.device, dtype: dtype ?? defaultDtype(d) };
  },

  /**
   * @param {{ task: string, model: string, input: any, options?: any, image?: { data: ArrayBuffer, width: number, height: number } }} params
   *   image: RGBA pixels from a canvas, for picture tasks (sent instead of input)
   */
  async run({ task, model, input, options, image }) {
    const run = await loaded.get(`${task}|${model}`);
    if (!run) throw new Error(`Load ${model} first.`);
    const source = image ? new RawImage(new Uint8ClampedArray(image.data), image.width, image.height, 4).rgb() : input;
    const started = performance.now();
    const output = await run(source, options);
    return { output: plain(output), ms: Math.round(performance.now() - started) };
  },
});
