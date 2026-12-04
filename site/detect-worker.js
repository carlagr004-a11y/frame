// Runs YOLO26n in a Web Worker so the page stays responsive.
// ONNX Runtime Web 1.31.1, end-to-end export ([1, 300, 6]), no NMS needed.

import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.bundle.min.mjs';

import { fetchCached } from './download-cache.js';
import { decodeDetections, letterbox, toCHW } from './yolo.js';

ort.env.wasm.numThreads = 1; // GitHub Pages sends no cross-origin isolation headers
ort.env.logLevel = 'fatal'; // hide ONNX Runtime's node-assignment warnings

const SIZE = 640;

let session = null;
let names = {};
let mode = 'processor';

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

  const hasWebGPU = Boolean(self.navigator?.gpu && (await navigator.gpu.requestAdapter()));
  const bytes = await fetchCached(modelUrl, ({ loaded, total }) => {
    post('progress', { loaded, total });
  });
  names = await fetch(classesUrl).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${classesUrl}`);
    return response.json();
  });

  const options = {
    executionProviders: hasWebGPU ? ['webgpu', 'wasm'] : ['wasm'],
    logSeverityLevel: 4, // fatal only; hides ONNX Runtime's node-assignment warnings
  };
  try {
    session = await ort.InferenceSession.create(bytes, options);
    mode = hasWebGPU ? 'graphics card' : 'processor';
  } catch (error) {
    // A graphics card can be present but unusable (driver, memory). Fall back visibly.
    console.warn('WebGPU session failed, using the processor:', error);
    session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
      logSeverityLevel: 4,
    });
    mode = 'processor (graphics card unavailable)';
  }

  post('ready', {
    mode,
    ms: Math.round(performance.now() - started),
    mb: Math.round((bytes.length / 1e6) * 10) / 10,
  });
}

async function detect({ bitmap, conf = 0.25, jobId }) {
  if (!session) throw new Error('The model is not loaded yet.');

  const { pixels, box } = letterbox(bitmap, SIZE);
  const input = new ort.Tensor('float32', toCHW(pixels), [1, 3, SIZE, SIZE]);

  const started = performance.now();
  const outputs = await session.run({ [session.inputNames[0]]: input });
  const output = outputs[session.outputNames[0]];
  const ms = Math.round(performance.now() - started);

  const detections = decodeDetections(output, box, { conf }).map((detection) => ({
    ...detection,
    label: names[detection.cls] ?? `class ${detection.cls}`,
  }));

  post('detections', { detections, ms, jobId });
}
