// Runs YOLO26n in a Web Worker so the page stays responsive.
// ONNX Runtime Web 1.31.1, end-to-end export ([1, 300, 6]), no NMS needed.
//
// A phone's graphics card can return NaN or out-of-range scores from a half-precision model. The
// naive check "score < threshold" lets NaN through, because every comparison with NaN is false,
// and the page then draws all 300 empty rows as objects. This worker validates the output and, if
// the graphics card produced nonsense, rebuilds the session on the processor and runs again.

import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.bundle.min.mjs';

import { fetchCached } from './download-cache.js';
import { decodeDetections, letterbox, toCHW } from './yolo.js?v=2';

ort.env.wasm.numThreads = 1; // GitHub Pages sends no cross-origin isolation headers
ort.env.logLevel = 'fatal'; // hide ONNX Runtime's node-assignment warnings

const SIZE = 640;

let session = null;
let modelBytes = null;
let names = {};
let mode = 'processor';
let usingGpu = false;

class InvalidOutputError extends Error {}

const post = (type, data = {}) => self.postMessage({ type, ...data });

self.onmessage = async (event) => {
  const { type } = event.data;
  try {
    if (type === 'init') await init(event.data);
    else if (type === 'detect') await detect(event.data);
  } catch (error) {
    post('error', { message: error?.message ?? String(error) });
  }
};

async function init({ modelUrl, classesUrl }) {
  const started = performance.now();

  const gpuAvailable = Boolean(self.navigator?.gpu && (await navigator.gpu.requestAdapter()));
  modelBytes = await fetchCached(modelUrl, ({ loaded, total }) => {
    post('progress', { loaded, total });
  });
  names = await fetch(classesUrl).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${classesUrl}`);
    return response.json();
  });

  await createSession(gpuAvailable);

  post('ready', {
    mode,
    ms: Math.round(performance.now() - started),
    mb: Math.round((modelBytes.length / 1e6) * 10) / 10,
  });
}

async function createSession(useGpu) {
  const options = {
    executionProviders: useGpu ? ['webgpu', 'wasm'] : ['wasm'],
    logSeverityLevel: 4, // fatal only; hides ONNX Runtime's node-assignment warnings
  };
  try {
    session = await ort.InferenceSession.create(modelBytes, options);
    usingGpu = useGpu;
    mode = useGpu ? 'graphics card' : 'processor';
  } catch (error) {
    if (!useGpu) throw error;
    // A graphics card can be present but unusable (driver, memory). Fall back visibly.
    console.warn('WebGPU session failed, using the processor:', error);
    session = await ort.InferenceSession.create(modelBytes, {
      executionProviders: ['wasm'],
      logSeverityLevel: 4,
    });
    usingGpu = false;
    mode = 'processor (graphics card unavailable)';
  }
}

async function detect({ bitmap, conf = 0.25, jobId }) {
  if (!session) throw new Error('The model is not loaded yet.');

  const { pixels, box } = letterbox(bitmap, SIZE);
  const input = new ort.Tensor('float32', toCHW(pixels), [1, 3, SIZE, SIZE]);

  let result;
  try {
    result = await runOnce(input, box, conf);
  } catch (error) {
    if (!usingGpu) throw error;
    post('fallback', {
      reason: `The graphics card could not produce a valid result (${error.message}). Switching to the processor.`,
    });
    await createSession(false);
    result = await runOnce(input, box, conf);
  }

  post('detections', { detections: result.detections, ms: result.ms, jobId, mode });
}

async function runOnce(input, box, conf) {
  const started = performance.now();
  const outputs = await session.run({ [session.inputNames[0]]: input });
  const output = outputs[session.outputNames[0]];
  const ms = Math.round(performance.now() - started);

  assertUsableScores(output);

  const detections = decodeDetections(output, box, { conf }).map((detection) => ({
    ...detection,
    label: names[detection.cls] ?? `class ${detection.cls}`,
  }));

  // A real photograph almost never has 250+ objects at 0.25 confidence. When the graphics card
  // produces finite but meaningless scores, this catches it and triggers the processor fallback.
  if (usingGpu && detections.length >= 250) {
    throw new InvalidOutputError('an implausible number of objects');
  }

  return { detections, ms };
}

function assertUsableScores(output) {
  const [, rows, columns] = output.dims;
  if (columns <= rows) return; // classic head; decodeDetections filters its own rows

  let finite = 0;
  let inRange = 0;
  for (let row = 0; row < rows; row++) {
    const score = output.data[row * columns + 4];
    if (!Number.isFinite(score)) continue;
    finite += 1;
    if (score >= 0 && score <= 1) inRange += 1;
  }

  if (finite === 0) throw new InvalidOutputError('no finite scores');
  if (inRange === 0) throw new InvalidOutputError('scores outside 0 to 1');
}
