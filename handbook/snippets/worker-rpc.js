// From the AI Showcase project. Copy this file next to your main.js and import it on both sides.
/**
 * Minimal request/response messaging between a page and a Web Worker.
 *
 * Models run in workers so the page stays responsive (one model, one worker). Workers only
 * understand postMessage, so this file adds two things on top:
 *   - every request gets an id, and the matching reply resolves the right Promise
 *   - a worker can send progress updates (download percent, tokens) before the final reply
 *
 * Page side:
 *   const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
 *   const client = createWorkerClient(worker);
 *   const result = await client.call('detect', { image }, { onProgress: (p) => console.log(p) });
 *
 * Worker side:
 *   exposeToPage({ async detect({ image }, progress) { progress({ step: 1 }); return boxes; } });
 */

/**
 * @typedef {{ onProgress?: (data: any) => void, transfer?: Transferable[] }} CallOptions
 * @typedef {{ resolve: (v: any) => void, reject: (e: Error) => void, onProgress?: (data: any) => void }} Pending
 */

/**
 * Wrap a Worker so requests can be awaited.
 * @param {Worker} worker
 */
export function createWorkerClient(worker) {
  let nextId = 1;
  /** @type {Map<number, Pending>} */
  const pending = new Map();

  worker.addEventListener('message', (event) => {
    const { id, type, data, error } = event.data || {};
    const entry = pending.get(id);
    if (!entry) return;
    if (type === 'progress') entry.onProgress?.(data);
    else {
      pending.delete(id);
      if (type === 'error') entry.reject(new Error(error));
      else entry.resolve(data);
    }
  });

  worker.addEventListener('error', (event) => {
    // A crash inside the worker (for example out of memory) rejects every open request.
    for (const entry of pending.values()) entry.reject(new Error(event.message || 'Worker crashed'));
    pending.clear();
  });

  return {
    /**
     * @param {string} method name of a handler passed to exposeToPage()
     * @param {any} [params]
     * @param {CallOptions} [options]
     */
    call(method, params, options = {}) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject, onProgress: options.onProgress });
        worker.postMessage({ id, method, params }, options.transfer || []);
      });
    },
    terminate() {
      worker.terminate();
      for (const entry of pending.values()) entry.reject(new Error('Worker stopped'));
      pending.clear();
    },
  };
}

/**
 * Inside a worker: answer requests from the page.
 * @param {Record<string, (params: any, progress: (data: any) => void) => any>} handlers
 */
export function exposeToPage(handlers) {
  self.addEventListener('message', async (event) => {
    const { id, method, params } = /** @type {MessageEvent} */ (event).data || {};
    const progress = (/** @type {any} */ data) => self.postMessage({ id, type: 'progress', data });
    try {
      if (!(method in handlers)) throw new Error(`Unknown method "${method}"`);
      const result = await handlers[method](params, progress);
      self.postMessage({ id, type: 'result', data: result });
    } catch (err) {
      self.postMessage({ id, type: 'error', error: err instanceof Error ? err.message : String(err) });
    }
  });
}
