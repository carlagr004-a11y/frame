// The page side of the test page: reports the device and asks the worker to run a small model.
// The model itself runs in worker.js, so the page never freezes. Adding ?wasm to the address forces
// the slower processor path, to test it on a computer that has WebGPU.

const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
const forceWasm = new URLSearchParams(location.search).has('wasm');
const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));

/** @param {string} text */
const status = (text) => {
  $('status').textContent = text; // textContent: never insert text as HTML
};

async function reportDevice() {
  const lines = [];
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
  lines.push(adapter ? `WebGPU: yes${adapter.features.has('shader-f16') ? ', with 16-bit support' : ', without 16-bit support (use fp32 model files)'}` : 'WebGPU: no, models run on the processor (slower)');
  const memory = /** @type {any} */ (navigator).deviceMemory;
  if (memory) lines.push(`Memory reported by the browser: ${memory} GB or more`);
  lines.push(`Processor threads: ${navigator.hardwareConcurrency || 'unknown'}`);
  if (navigator.storage?.estimate) {
    const { quota = 0 } = await navigator.storage.estimate();
    lines.push(`This site may store about ${(quota / 1e9).toFixed(1)} GB of downloads in this browser`);
  }
  $('device').replaceChildren(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
}
reportDevice();

worker.onmessage = ({ data }) => {
  if (data.type === 'progress') {
    $('progress').hidden = false;
    $('progress').value = data.fraction;
    status(`Downloading: ${(data.loaded / 1e6).toFixed(1)} of ${(data.total / 1e6).toFixed(1)} MB`);
  } else if (data.type === 'result') {
    $('progress').hidden = true;
    $('run').disabled = false;
    $('run').textContent = 'Compare again';
    const where = data.device === 'webgpu' ? 'on the graphics card' : 'on the processor';
    status(`Similarity ${data.similarity.toFixed(2)} (1 means the same meaning, 0 unrelated). Computed ${where} in ${data.ms} ms.`);
  } else if (data.type === 'error') {
    $('progress').hidden = true;
    $('run').disabled = false;
    status(`Something went wrong: ${data.message}`);
  }
};

$('run').addEventListener('click', () => {
  $('run').disabled = true;
  status('Starting...');
  worker.postMessage({ type: 'compare', texts: [$('first').value, $('second').value], forceWasm });
});
