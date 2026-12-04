// FRAME prototype: upload a photograph, run YOLO26n in a worker, draw the boxes.
// This page is for Milestone 3 only. The report, design and corrections come later.

const loadButton = document.querySelector('#load-model');
const fileInput = document.querySelector('#photo-input');
const status = document.querySelector('#status');
const progress = document.querySelector('#progress');
const modeLine = document.querySelector('#mode');
const canvas = document.querySelector('#photo');
const results = document.querySelector('#results');

const context = canvas.getContext('2d');

let worker = null;
let ready = false;
let mode = '';
let modelMb = 0;
let workingBitmap = null;
let jobId = 0;

function say(text) {
  status.textContent = text;
}

function fail(message) {
  say(`Something went wrong: ${message}`);
  progress.hidden = true;
}

loadButton.addEventListener('click', () => {
  loadButton.disabled = true;
  loadButton.textContent = 'Loading the model…';
  progress.hidden = false;
  progress.value = 0;
  say('Starting the model…');

  worker = new Worker('./detect-worker.js?v=2', { type: 'module' });
  worker.addEventListener('message', onWorkerMessage);
  worker.addEventListener('error', (event) => fail(event.message || 'the worker did not start'));
  worker.postMessage({
    type: 'init',
    modelUrl: './models/yolo26n.onnx',
    classesUrl: './models/classes.json',
  });
});

function onWorkerMessage(event) {
  const data = event.data;
  if (data.type === 'progress') {
    const loaded = data.loaded / 1e6;
    const total = data.total ? data.total / 1e6 : 0;
    progress.value = data.total ? Math.min(data.loaded / data.total, 1) : 0;
    say(total ? `Downloading the model: ${loaded.toFixed(1)} of ${total.toFixed(1)} MB` : `Downloading the model: ${loaded.toFixed(1)} MB`);
    return;
  }
  if (data.type === 'ready') {
    ready = true;
    mode = data.mode;
    modelMb = data.mb;
    progress.hidden = true;
    modeLine.textContent = `Model: YOLO26n, ${modelMb} MB, running on the ${mode}.`;
    loadButton.textContent = 'Model loaded';
    fileInput.disabled = false;
    say('Choose a photograph to analyse.');
    return;
  }
  if (data.type === 'fallback') {
    say(`${data.reason} This may take a few seconds.`);
    return;
  }
  if (data.type === 'detections') {
    if (data.jobId !== jobId) return; // a newer photograph is already on its way
    if (data.mode && data.mode !== mode) {
      mode = data.mode;
      modeLine.textContent = `Model: YOLO26n, ${modelMb} MB, running on the ${mode}.`;
    }
    drawBoxes(data.detections);
    showResults(data.detections);
    say(`${data.detections.length} ${data.detections.length === 1 ? 'object' : 'objects'} found in ${data.ms} ms on the ${mode}.`);
    return;
  }
  if (data.type === 'error') fail(data.message);
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  try {
    workingBitmap = await makeWorkingBitmap(file);
    canvas.width = workingBitmap.width;
    canvas.height = workingBitmap.height;
    context.drawImage(workingBitmap, 0, 0);
    results.replaceChildren();
    if (!ready) {
      say('Photograph ready. Load the model to analyse it.');
      return;
    }
    analyse();
  } catch (error) {
    fail(`this file could not be read as a picture (${error.message})`);
  }
});

async function makeWorkingBitmap(file, maxSide = 1600) {
  let bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) return bitmap;
  const small = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  small.getContext('2d').drawImage(bitmap, 0, 0, small.width, small.height);
  bitmap.close();
  return createImageBitmap(small);
}

async function analyse() {
  if (!workingBitmap) return;
  jobId += 1;
  say('Analysing the photograph…');
  // The worker gets its own copy; the page keeps one to redraw the photograph under the boxes.
  const copy = await createImageBitmap(workingBitmap);
  worker.postMessage({ type: 'detect', bitmap: copy, jobId }, [copy]);
}

function drawBoxes(detections) {
  context.drawImage(workingBitmap, 0, 0);

  const lineWidth = Math.max(3, canvas.width / 300);
  const fontSize = Math.max(16, canvas.width / 45);
  context.lineWidth = lineWidth;
  context.font = `${fontSize}px system-ui, sans-serif`;
  context.textBaseline = 'bottom';

  for (const detection of detections) {
    const { x1, y1, x2, y2, label, score } = detection;
    context.strokeStyle = '#ff3b30';
    context.strokeRect(x1, y1, x2 - x1, y2 - y1);

    const text = `${label} ${Math.round(score * 100)}%`;
    const width = context.measureText(text).width;
    const textY = y1 - 4 > fontSize ? y1 - 4 : y1 + fontSize + 4;
    context.fillStyle = 'rgba(0, 0, 0, 0.72)';
    context.fillRect(x1, textY - fontSize, width + 12, fontSize + 6);
    context.fillStyle = '#ffffff';
    context.fillText(text, x1 + 6, textY);
  }
}

function showResults(detections) {
  const items = [...detections]
    .sort((a, b) => b.score - a.score)
    .map((detection) => {
      const item = document.createElement('li');
      item.textContent = `${detection.label} — ${Math.round(detection.score * 100)}%`;
      return item;
    });
  results.replaceChildren(...items);
}
