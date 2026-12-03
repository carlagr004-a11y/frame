// From the AI Showcase project. What the browser says about this device, to choose a model size and
// to tell visitors what to expect. Browsers do not report graphics memory, so the guess combines the
// signals they do report.
//
//   const device = await detectDevice();
//   const size = suggestSize(device);           // 'tiny' | 'small' | 'medium'
//   const dtype = device.shaderF16 ? 'fp16' : 'fp32';   // for Transformers.js on WebGPU
//   const storage = await storageReport();      // how much this site may store

/** @param {Navigator} nav */
export function isMobileDevice(nav = navigator) {
  const uaData = /** @type {any} */ (nav).userAgentData;
  if (uaData?.mobile) return true;
  const ua = nav.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
  // iPads report a Mac user agent; a touch screen gives them away.
  return /Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1;
}

/** A WebGPU adapter, or null. Some drivers never answer, hence the timeout. */
export async function requestAdapter(timeoutMs = 4000) {
  if (!('gpu' in navigator) || !navigator.gpu) return null;
  try {
    const timeout = new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs));
    return /** @type {GPUAdapter | null} */ (await Promise.race([navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), timeout]));
  } catch {
    return null;
  }
}

/** Works on the page and inside a worker. */
export async function detectDevice() {
  const adapter = await requestAdapter();
  const memory = /** @type {any} */ (navigator).deviceMemory;
  const mobile = isMobileDevice();
  const vendor = adapter?.info?.vendor || null;
  return {
    webgpu: Boolean(adapter),
    // 16-bit numbers on the graphics card: needed for fp16 and q4f16 model files
    shaderF16: Boolean(adapter?.features.has('shader-f16')),
    vendor,
    maxBufferSize: adapter ? adapter.limits.maxBufferSize : null,
    // Chromium only, rounded and capped (8 or 16), so a 64 GB computer reports the same as a 16 GB one
    memoryGB: typeof memory === 'number' ? memory : null,
    cores: navigator.hardwareConcurrency || null,
    mobile,
    appleSilicon: vendor === 'apple' && !mobile,
  };
}

/**
 * A simple suggestion; let visitors override it. "medium" means models of about 2 to 4 GB.
 * @param {Awaited<ReturnType<typeof detectDevice>>} d
 */
export function suggestSize(d) {
  if (!d.webgpu || d.mobile) return 'tiny';
  if (d.memoryGB !== null && d.memoryGB <= 4) return 'tiny';
  if (d.maxBufferSize !== null && d.maxBufferSize < 1024 ** 3) return 'tiny';
  if ((d.memoryGB !== null && d.memoryGB >= 8) || d.appleSilicon) return 'medium';
  return 'small';
}

/**
 * How much this site stores and may store, and whether the browser promised to keep it.
 * persist() asks the browser not to delete the downloads when the disk fills up; Chrome decides by
 * itself, Firefox may ask the visitor.
 */
export async function storageReport({ askToPersist = false } = {}) {
  const storage = navigator.storage;
  if (!storage?.estimate) return { usage: null, quota: null, persisted: null };
  if (askToPersist && storage.persist) await storage.persist();
  const { usage = null, quota = null } = await storage.estimate();
  const persisted = storage.persisted ? await storage.persisted() : null;
  return { usage, quota, persisted };
}
