// The model side of the test page, in a Web Worker. It loads a small Transformers.js model once,
// then compares two sentences. handbook/snippets/transformers-worker.js is a general version of this
// file for any Transformers.js task.

import { pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

const MODEL = 'Xenova/all-MiniLM-L6-v2';
/** @type {Promise<any> | null} */
let embed = null;
let device = 'wasm';

/** @param {boolean} forceWasm */
async function load(forceWasm) {
  const adapter = forceWasm ? null : await navigator.gpu?.requestAdapter().catch(() => null);
  device = adapter ? 'webgpu' : 'wasm';
  /** @type {Record<string, { loaded: number, total: number }>} */
  const files = {};
  return pipeline('feature-extraction', MODEL, {
    device,
    // 8-bit weights are the smallest download; this model is small enough for them on both devices.
    dtype: 'q8',
    progress_callback: (/** @type {any} */ info) => {
      if (info.status !== 'progress' || !info.file) return;
      files[info.file] = { loaded: info.loaded ?? 0, total: info.total ?? 0 };
      const loaded = Object.values(files).reduce((sum, f) => sum + f.loaded, 0);
      const total = Object.values(files).reduce((sum, f) => sum + f.total, 0);
      self.postMessage({ type: 'progress', loaded, total, fraction: total ? loaded / total : 0 });
    },
  });
}

self.onmessage = async ({ data }) => {
  try {
    embed ??= load(data.forceWasm);
    const run = await embed;
    const started = performance.now();
    // Each sentence becomes 384 numbers, scaled to length 1, so their dot product is the similarity.
    const [a, b] = (await run(data.texts, { pooling: 'mean', normalize: true })).tolist();
    const similarity = a.reduce((/** @type {number} */ sum, /** @type {number} */ x, /** @type {number} */ i) => sum + x * b[i], 0);
    self.postMessage({ type: 'result', similarity, device, ms: Math.round(performance.now() - started) });
  } catch (error) {
    embed = null;
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
