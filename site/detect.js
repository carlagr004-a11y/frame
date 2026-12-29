// FRAME prototype: upload a photograph, run YOLO26n in a worker, choose a main subject, draw the
// Rule of Thirds overlay and show the composition report.
//
// The maths lives in composition.js and is tested by tools/test-composition.mjs. This file handles
// the page: file input, worker messages, pointer and keyboard correction, canvas drawing and DOM.

import {
  buildTips,
  measurementSentence,
  rankCandidates,
  scoreBox,
  scorePoint,
  thirdPoints,
} from './composition.js';

const loadButton = document.querySelector('#load-model');
const fileInput = document.querySelector('#photo-input');
const status = document.querySelector('#status');
const progress = document.querySelector('#progress');
const modeLine = document.querySelector('#mode');
const canvas = document.querySelector('#photo');
const context = canvas.getContext('2d');

const subjectPanel = document.querySelector('#subject-panel');
const subjectNote = document.querySelector('#subject-note');
const candidatesBox = document.querySelector('#candidates');
const showAllButton = document.querySelector('#show-all');
const pointModeButton = document.querySelector('#point-mode');
const gridToggle = document.querySelector('#grid-toggle');

const report = document.querySelector('#report');
const scorePanel = document.querySelector('#score-panel');
const scoreNumber = document.querySelector('#score-number');
const scoreUnit = document.querySelector('#score-unit');
const scoreBandLine = document.querySelector('#score-band');
const noDetection = document.querySelector('#no-detection');
const noDetectionText = document.querySelector('#no-detection-text');
const detailPanel = document.querySelector('#detail-panel');
const breakdown = document.querySelector('#breakdown');
const measurements = document.querySelector('#measurements');
const tips = document.querySelector('#tips');

const GRID = '#ffd60a';
const MEASURE = '#5ee7e7';
const DARK = '#1b1b19';
const ACCENT = '#b3402f';

// Overlay sizes are written in CSS pixels and multiplied by this, so lines, badges and labels stay
// the same visual size whether the photograph is shown large on a laptop or small on a phone.
let overlayScale = 1;
const px = (value) => value * overlayScale;

const state = {
  bitmap: null,
  detections: [],
  candidates: [],
  selectedRank: null,
  mode: 'none', // 'box' when a detected box is chosen, 'point' for a visitor's point, 'none' before a subject exists
  point: null,
  showAll: false,
  analysed: false,
  grid: true,
  score: null,
};

let worker = null;
let ready = false;
let mode = '';
let modelMb = 0;
let jobId = 0;

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

function say(text) {
  status.textContent = text;
}

function fail(message) {
  say(`Something went wrong: ${message}`);
  progress.hidden = true;
}

// ---------------------------------------------------------------------------
// Model and photograph

loadButton.addEventListener('click', () => {
  loadButton.disabled = true;
  loadButton.textContent = 'Loading the model…';
  progress.hidden = false;
  progress.value = 0;
  say('Starting the model…');

  worker = new Worker('./detect-worker.js?v=3', { type: 'module' });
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
    // A photograph chosen while the model was still loading can be analysed now.
    if (state.bitmap) analyse();
    else say('Choose a photograph to analyse.');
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
    showDetections(data.detections ?? [], data.ms);
    return;
  }
  if (data.type === 'error') fail(data.message);
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  if (file.size > 20 * 1e6) {
    fail('this file is larger than 20 MB, which is the limit for one photograph. Try a smaller copy.');
    return;
  }
  try {
    const bitmap = await makeWorkingBitmap(file);
    if (state.bitmap?.close) state.bitmap.close();
    state.bitmap = bitmap;
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    resetAnalysis();
    draw();
    if (!ready) {
      say('Photograph ready. Load the model to analyse it.');
      return;
    }
    analyse();
  } catch (error) {
    fail(`this file could not be read as a picture (${error.message})`);
  }
});

async function makeWorkingBitmap(file, maxSide = 1280) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) return bitmap;
  const small = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  small.getContext('2d').drawImage(bitmap, 0, 0, small.width, small.height);
  bitmap.close();
  return createImageBitmap(small);
}

async function analyse() {
  if (!state.bitmap || !ready) return;
  jobId += 1;
  say('Analysing the photograph…');
  // The worker gets its own copy; the page keeps one to redraw the photograph under the overlay.
  const copy = await createImageBitmap(state.bitmap);
  worker.postMessage({ type: 'detect', bitmap: copy, jobId }, [copy]);
}

function resetAnalysis() {
  state.detections = [];
  state.candidates = [];
  state.selectedRank = null;
  state.mode = 'none';
  state.point = null;
  state.showAll = false;
  state.analysed = false;
  state.score = null;
  report.hidden = true;
  subjectPanel.hidden = true;
  candidatesBox.replaceChildren();
  showAllButton.hidden = true;
  canvas.classList.remove('ready');
}

function showDetections(detections, ms) {
  state.detections = detections;
  state.candidates = rankCandidates(detections, canvas.width, canvas.height);
  state.analysed = true;
  state.showAll = false;
  state.point = null;
  state.selectedRank = state.candidates.length ? 1 : null;
  state.mode = state.candidates.length ? 'box' : 'none';
  canvas.classList.add('ready');
  render();

  if (state.candidates.length) {
    const first = state.candidates[0];
    const count = state.candidates.length;
    say(`${count} ${count === 1 ? 'object' : 'objects'} found in ${ms} ms on the ${mode}. Candidate 1 is ${first.label}.`);
  } else {
    say(`No objects found in ${ms} ms on the ${mode}. You can still place a subject point.`);
  }
}

// ---------------------------------------------------------------------------
// Choosing and correcting the subject

function visibleCandidates() {
  return state.showAll ? state.candidates.slice(0, 10) : state.candidates.slice(0, 3);
}

function selectCandidate(rank) {
  const candidate = state.candidates[rank - 1];
  if (!candidate) return;
  state.mode = 'box';
  state.selectedRank = rank;
  state.point = null;
  render();
}

pointModeButton.addEventListener('click', () => {
  if (state.mode === 'point' && state.candidates.length) {
    selectCandidate(1);
    return;
  }
  state.mode = 'point';
  state.selectedRank = null;
  if (!state.point) state.point = { x: canvas.width / 2, y: canvas.height / 2 };
  render();
  canvas.focus();
  say('Point mode: tap the photograph or use the arrow keys to move the point.');
});

showAllButton.addEventListener('click', () => {
  state.showAll = !state.showAll;
  if (!state.showAll && state.selectedRank > 3) state.selectedRank = 1;
  render();
});

gridToggle.addEventListener('change', () => {
  state.grid = gridToggle.checked;
  draw();
});

canvas.addEventListener('click', (event) => {
  if (!state.analysed) return;
  const point = eventPoint(event);

  // In point mode every tap moves the point, even inside a detected box. Otherwise a box that
  // covers most of the frame would make it impossible to place a point.
  if (state.mode !== 'point') {
    const hit = visibleCandidates().find(
      (candidate) => point.x >= candidate.x1 && point.x <= candidate.x2 && point.y >= candidate.y1 && point.y <= candidate.y2,
    );
    if (hit) {
      selectCandidate(hit.rank);
      return;
    }
  }

  state.mode = 'point';
  state.selectedRank = null;
  state.point = point;
  render();
  say('Subject point placed. The report now measures placement only.');
});

function eventPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: clamp((event.clientX - rect.left) * (canvas.width / rect.width), 0, canvas.width),
    y: clamp((event.clientY - rect.top) * (canvas.height / rect.height), 0, canvas.height),
  };
}

canvas.addEventListener('keydown', (event) => {
  if (!state.analysed) return;

  if (event.key === 'Enter' || event.key === ' ') {
    if (state.mode === 'point') {
      event.preventDefault();
      say('Subject point set.');
    }
    return;
  }

  const step = event.shiftKey ? 0.05 : 0.01;
  const current = state.point ?? { x: canvas.width / 2, y: canvas.height / 2 };
  let next = { ...current };
  switch (event.key) {
    case 'ArrowLeft': next.x -= canvas.width * step; break;
    case 'ArrowRight': next.x += canvas.width * step; break;
    case 'ArrowUp': next.y -= canvas.height * step; break;
    case 'ArrowDown': next.y += canvas.height * step; break;
    case 'Home': next = { x: canvas.width / 2, y: canvas.height / 2 }; break;
    default: return;
  }

  event.preventDefault();
  const wasPoint = state.mode === 'point';
  state.mode = 'point';
  state.selectedRank = null;
  state.point = {
    x: clamp(next.x, 0, canvas.width),
    y: clamp(next.y, 0, canvas.height),
  };
  render();
  if (!wasPoint) say('Point mode: use the arrow keys to move the point.');
});

// ---------------------------------------------------------------------------
// Report

function render() {
  computeScore();
  renderReport();
  draw();
  renderCandidates();
}

function computeScore() {
  if (state.mode === 'box' && state.candidates[state.selectedRank - 1]) {
    state.score = scoreBox(state.candidates[state.selectedRank - 1], canvas.width, canvas.height);
  } else if (state.mode === 'point' && state.point) {
    state.score = scorePoint(state.point, canvas.width, canvas.height);
  } else {
    state.score = null;
  }
}

function renderReport() {
  if (!state.analysed) {
    report.hidden = true;
    return;
  }
  report.hidden = false;

  if (state.mode === 'none' || !state.score) {
    scorePanel.hidden = true;
    noDetection.hidden = false;
    detailPanel.hidden = true;
    noDetectionText.textContent =
      'No objects were found in this photograph. Tap the photograph to place a subject point and measure its placement, or choose another photograph.';
    tips.replaceChildren(...buildTips({ mode: 'none' }).map(tipItem));
    return;
  }

  scorePanel.hidden = false;
  noDetection.hidden = true;
  detailPanel.hidden = false;

  const hasBox = state.mode === 'box';
  if (hasBox) {
    scoreNumber.textContent = String(state.score.total);
    scoreUnit.textContent = '/ 100';
    scoreBandLine.textContent = state.score.band;
  } else {
    scoreNumber.textContent = state.score.placement.toFixed(1);
    scoreUnit.textContent = '/ 60';
    scoreBandLine.textContent = 'Placement only. Size and breathing room need a subject outline.';
  }

  breakdown.replaceChildren(...buildBreakdown(state.score, hasBox));
  measurements.textContent = measurementSentence(state.score, hasBox);
  tips.replaceChildren(...buildTips({ mode: state.mode, score: state.score }).map(tipItem));
}

function buildBreakdown(score, hasBox) {
  const items = [];
  const where = hasBox ? 'subject centre' : 'subject point';
  items.push(
    breakdownItem(
      'Placement',
      `${score.placement.toFixed(1)} / 60`,
      `The ${where} is ${score.d.toFixed(3)} of the diagonal from the ${score.nearest.name} intersection.`,
    ),
  );

  if (!hasBox) {
    items.push(breakdownItem('Subject size', 'Not measured', 'Size needs a subject outline.', true));
    items.push(breakdownItem('Breathing room', 'Not measured', 'Breathing room needs a subject outline.', true));
    return items;
  }

  const areaPercent = (score.area * 100).toFixed(1);
  if (score.sizeJudged) {
    items.push(breakdownItem('Subject size', `${score.size.toFixed(1)} / 25`, `The box covers ${areaPercent}% of the frame.`));
  } else {
    items.push(
      breakdownItem(
        'Subject size',
        `${score.size.toFixed(1)} / 25 · not judged`,
        `The box covers ${areaPercent}% of the frame, so size is not judged.`,
        true,
      ),
    );
  }

  if (score.breathingJudged) {
    items.push(
      breakdownItem(
        'Breathing room',
        `${score.breathing.toFixed(1)} / 15`,
        `The smallest distance from the box to an edge is ${(score.margin * 100).toFixed(1)}% of the side.`,
      ),
    );
  } else {
    items.push(
      breakdownItem(
        'Breathing room',
        `${score.breathing.toFixed(1)} / 15 · not judged`,
        `The box covers ${areaPercent}% of the frame, so breathing room is not judged.`,
        true,
      ),
    );
  }

  return items;
}

function breakdownItem(part, points, reason, notJudged = false) {
  const item = document.createElement('li');
  if (notJudged) item.className = 'not-judged';

  const head = document.createElement('p');
  head.className = 'breakdown-head';

  const name = document.createElement('span');
  name.className = 'part';
  name.textContent = part;

  const value = document.createElement('span');
  value.className = 'points';
  value.textContent = points;

  head.append(name, value);

  const why = document.createElement('p');
  why.className = 'reason';
  why.textContent = reason;

  item.append(head, why);
  return item;
}

function tipItem(text) {
  const item = document.createElement('li');
  item.textContent = text;
  return item;
}

function renderCandidates() {
  if (!state.analysed) {
    subjectPanel.hidden = true;
    return;
  }

  subjectPanel.hidden = false;
  const count = state.candidates.length;
  const visible = visibleCandidates();

  const buttons = visible.map((candidate) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute(
      'aria-pressed',
      String(state.mode === 'box' && state.selectedRank === candidate.rank),
    );
    button.textContent = `${candidate.rank} · ${candidate.label} · ${Math.round(candidate.confidence * 100)}% confident`;
    button.addEventListener('click', () => selectCandidate(candidate.rank));
    return button;
  });
  candidatesBox.replaceChildren(...buttons);

  if (count > 3) {
    showAllButton.hidden = false;
    showAllButton.textContent = state.showAll
      ? 'Show the top 3'
      : count > 10
        ? `Show 10 of ${count} candidates`
        : `Show all ${count} candidates`;
  } else {
    showAllButton.hidden = true;
  }

  pointModeButton.textContent =
    state.mode === 'point' && count ? 'Back to the detected subjects' : 'Use a point instead';

  if (state.mode === 'box' && state.candidates[state.selectedRank - 1]) {
    const candidate = state.candidates[state.selectedRank - 1];
    subjectNote.textContent =
      `Candidate ${candidate.rank} of ${count}: ${candidate.label}. Detector confidence ` +
      `${Math.round(candidate.confidence * 100)}%. The composition score below uses the box, not the confidence.`;
  } else if (state.mode === 'point') {
    subjectNote.textContent =
      'Point mode: the subject is the point you placed. Size and breathing room cannot be measured without an outline.';
  } else {
    subjectNote.textContent =
      'No subject was detected. Tap the photograph to place a point, or choose another photograph.';
  }
}

// ---------------------------------------------------------------------------
// Drawing

function draw() {
  if (!state.bitmap) return;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(state.bitmap, 0, 0);
  if (!state.analysed) return;

  overlayScale = canvas.width / Math.max(canvas.getBoundingClientRect().width, 1);
  if (state.grid) drawGrid();
  if (state.mode === 'box') drawBoxMode();
  else if (state.mode === 'point') drawPointMode();
}

function drawGrid() {
  const width = canvas.width;
  const height = canvas.height;
  const lineWidth = px(2);

  for (const x of [width / 3, (2 * width) / 3]) {
    drawLine(x, 0, x, height, 'rgba(0, 0, 0, 0.6)', px(4));
    drawLine(x, 0, x, height, GRID, lineWidth);
  }
  for (const y of [height / 3, (2 * height) / 3]) {
    drawLine(0, y, width, y, 'rgba(0, 0, 0, 0.6)', px(4));
    drawLine(0, y, width, y, GRID, lineWidth);
  }

  const radius = px(7);
  for (const point of thirdPoints(width, height)) {
    circle(point.x, point.y, radius + px(2), 'rgba(0, 0, 0, 0.65)');
    circle(point.x, point.y, radius, GRID);
    circle(point.x, point.y, px(2.5), DARK);
  }
}

function drawBoxMode() {
  const selected = state.candidates[state.selectedRank - 1];
  if (!selected) return;

  for (const candidate of visibleCandidates()) {
    const isSelected = candidate.rank === state.selectedRank;
    context.save();
    context.strokeStyle = isSelected ? ACCENT : 'rgba(27, 27, 25, 0.8)';
    context.lineWidth = isSelected ? px(4) : px(2);
    context.setLineDash(isSelected ? [] : [px(6), px(4)]);
    context.strokeRect(candidate.x1, candidate.y1, candidate.x2 - candidate.x1, candidate.y2 - candidate.y1);
    context.restore();
    drawBadge(candidate.x1, candidate.y1, String(candidate.rank), isSelected);
  }

  if (!state.score) return;
  drawMeasure(selected.center, state.score.nearest);
  drawCentre(selected.center);
  drawSelectedLabel(selected);
}

function drawPointMode() {
  if (!state.point || !state.score) return;
  drawMeasure(state.point, state.score.nearest);

  const radius = px(10);
  const point = state.point;
  drawLine(point.x - radius * 1.8, point.y, point.x + radius * 1.8, point.y, 'rgba(0, 0, 0, 0.7)', px(5));
  drawLine(point.x, point.y - radius * 1.8, point.x, point.y + radius * 1.8, 'rgba(0, 0, 0, 0.7)', px(5));
  drawLine(point.x - radius * 1.8, point.y, point.x + radius * 1.8, point.y, MEASURE, px(2.5));
  drawLine(point.x, point.y - radius * 1.8, point.x, point.y + radius * 1.8, MEASURE, px(2.5));
  circle(point.x, point.y, radius, DARK);
  circle(point.x, point.y, radius * 0.55, ACCENT);
}

function drawMeasure(centre, nearest) {
  drawLine(centre.x, centre.y, nearest.x, nearest.y, 'rgba(0, 0, 0, 0.65)', px(4));
  drawLine(centre.x, centre.y, nearest.x, nearest.y, MEASURE, px(2));

  const radius = px(12);
  context.save();
  context.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  context.lineWidth = px(5);
  context.beginPath();
  context.arc(nearest.x, nearest.y, radius + px(2), 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = MEASURE;
  context.lineWidth = px(2.5);
  context.beginPath();
  context.arc(nearest.x, nearest.y, radius + px(2), 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function drawCentre(centre) {
  const radius = px(8);
  circle(centre.x, centre.y, radius, DARK);
  circle(centre.x, centre.y, radius * 0.6, ACCENT);
}

function drawBadge(x, y, text, selected) {
  const radius = px(13);
  const centreX = x + radius + px(5);
  const centreY = y + radius + px(5);
  circle(centreX, centreY, radius + px(2), 'rgba(0, 0, 0, 0.7)');
  circle(centreX, centreY, radius, selected ? ACCENT : DARK);

  context.save();
  context.fillStyle = '#ffffff';
  context.font = `600 ${Math.round(px(14))}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, centreX, centreY + 1);
  context.restore();
}

function drawSelectedLabel(candidate) {
  const fontSize = px(16);
  const padding = px(5);
  const text = `${candidate.rank} · ${candidate.label}`;
  context.save();
  context.font = `600 ${Math.round(fontSize)}px system-ui, sans-serif`;
  context.textAlign = 'left';
  context.textBaseline = 'top';
  const textWidth = context.measureText(text).width;
  let x = candidate.x1;
  let y = candidate.y1 - fontSize - padding * 2 - px(4);
  if (y < 0) y = candidate.y1 + px(4);
  if (x + textWidth + padding * 2 > canvas.width) x = canvas.width - textWidth - padding * 2;
  if (x < 0) x = 0;

  context.fillStyle = 'rgba(27, 27, 25, 0.88)';
  context.fillRect(x, y, textWidth + padding * 2, fontSize + padding * 2);
  context.fillStyle = '#ffffff';
  context.fillText(text, x + padding, y + padding);
  context.restore();
}

function drawLine(x1, y1, x2, y2, colour, width) {
  context.save();
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
  context.restore();
}

function circle(x, y, radius, colour) {
  context.save();
  context.fillStyle = colour;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}
