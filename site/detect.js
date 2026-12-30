// FRAME: Study 01 (Rule of Thirds, with YOLO26n in a worker) and Study 02 (mirror symmetry of the
// whole photograph, measured from its pixels with no model). A study switch changes the copy, the
// controls and the report; the photograph stays on the plate while switching.
//
// The maths lives in composition.js and symmetry.js, tested by tools/test-composition.mjs and
// tools/test-symmetry.mjs. This file handles the page: file input, worker messages, pointer and
// keyboard correction, canvas drawing and DOM.

import {
  buildTips,
  measurementSentence,
  rankCandidates,
  scoreBox,
  scorePoint,
  thirdPoints,
} from './composition.js?v=14';
import { analyseSymmetry } from './symmetry.js?v=14';

const kicker = document.querySelector('#kicker');
const standfirst = document.querySelector('#standfirst');
const studyThirds = document.querySelector('#study-thirds');
const studySymmetry = document.querySelector('#study-symmetry');
const loadButton = document.querySelector('#load-model');
const fileInput = document.querySelector('#photo-input');
const fileNameLabel = document.querySelector('#file-name');
const status = document.querySelector('#status');
const progress = document.querySelector('#progress');
const modeLine = document.querySelector('#mode');
const topMode = document.querySelector('#top-mode');
const canvas = document.querySelector('#photo');
const context = canvas.getContext('2d');
const photoStage = document.querySelector('#photo-stage');
const emptyHint = document.querySelector('#empty-hint');
const plateCaption = document.querySelector('#plate-caption');
const runMeta = document.querySelector('#run-meta');
const canvasHelp = document.querySelector('#canvas-help');
const footerThirds = document.querySelector('#footer-thirds');
const footerSymmetry = document.querySelector('#footer-symmetry');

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

const symmetryReport = document.querySelector('#symmetry-report');
const symmetryEmpty = document.querySelector('#symmetry-empty');
const symmetryScore = document.querySelector('#symmetry-score');
const symmetryDetail = document.querySelector('#symmetry-detail');
const symmetryNumber = document.querySelector('#symmetry-score-number');
const symmetryBandLine = document.querySelector('#symmetry-score-band');
const symmetryBreakdown = document.querySelector('#symmetry-breakdown');
const symmetryMeasurements = document.querySelector('#symmetry-measurements');
const symmetryTips = document.querySelector('#symmetry-tips');
const axisToggle = document.querySelector('#axis-toggle');

const STUDY_COPY = {
  thirds: {
    kicker: 'Study No. 01 — Rule of Thirds',
    standfirst:
      'Choose a photograph. FRAME finds a likely main subject, draws the Rule of Thirds grid, measures the placement and gives a score with its reasons. You can correct the subject by tapping another box or by placing a point yourself. The photograph stays on this device.',
    emptyHint: 'Load the model and choose a photograph to begin.',
    canvasLabel: 'Your photograph with detected subjects and the Rule of Thirds grid',
    canvasHelp:
      'Tap a numbered box to choose that subject, or tap anywhere else to place a subject point yourself. With the photograph focused, the arrow keys move a point; Shift moves it faster.',
  },
  symmetry: {
    kicker: 'Study No. 02 — Symmetry',
    standfirst:
      'Choose a photograph. FRAME compares its left and right halves around the vertical centre line and shows how closely they mirror each other, with a score, measurements and suggestions. No model or download is needed, and the photograph stays on this device.',
    emptyHint: 'Choose a photograph to measure its mirror symmetry.',
    canvasLabel: 'Your photograph with a vertical mirror axis down the centre',
    canvasHelp:
      'The dashed line marks the vertical mirror axis at the centre of the photograph. The report compares the left half with the flipped right half. Switch off “Show the mirror axis” to see the photograph on its own.',
  },
};

// Overlay colours and fonts are read from the CSS custom properties in detect.html, so the design
// tokens control the canvas drawing as well as the page.
function readStyle() {
  const styles = getComputedStyle(document.documentElement);
  const read = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  return {
    line: read('--ov-line', '#fff8ea'),
    casing: read('--ov-casing', 'rgba(21, 20, 16, 0.72)'),
    other: read('--ov-other', 'rgba(255, 248, 234, 0.9)'),
    accent: read('--ov-accent', '#d94626'),
    tag: read('--ov-tag', '#b83b24'),
    tagText: read('--ov-tag-text', '#fff8ef'),
    ink: read('--ink', '#151410'),
    sans: read('--sans', 'sans-serif'),
  };
}
let colours = null;

// Overlay sizes are written in CSS pixels and multiplied by this, so lines, badges and labels stay
// the same visual size whether the photograph is shown large on a laptop or small on a phone.
let overlayScale = 1;
const px = (value) => value * overlayScale;

const SYMMETRY_SAMPLE = 256;

const state = {
  study: 'thirds', // 'thirds' (Study 01) or 'symmetry' (Study 02)
  bitmap: null,
  fileName: '',
  detections: [],
  candidates: [],
  selectedRank: null,
  mode: 'none', // 'box' when a detected box is chosen, 'point' for a visitor's point, 'none' before a subject exists
  point: null,
  showAll: false,
  analysed: false,
  analysing: false,
  grid: true,
  score: null,
  symmetry: null,
  symmetryMs: 0,
  axis: true,
  thirdsMeta: 'No analysis yet',
};

let worker = null;
let ready = false;
let loadingModel = false;
let mode = '';
let modelMb = 0;
let jobId = 0;

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

// Each study keeps its own status line, so a background message from the detector cannot overwrite
// the symmetry message (or the other way round).
const statusByStudy = {
  thirds: 'Load the model first. It downloads once and is then kept in this browser.',
  symmetry: 'Choose a photograph to measure its mirror symmetry. No model is needed.',
};

function setStatus(text, study = state.study) {
  statusByStudy[study] = text;
  if (state.study === study) status.textContent = text;
}

function showStatusForStudy() {
  status.textContent = statusByStudy[state.study];
}

function fail(message, study = state.study) {
  setStatus(`Something went wrong: ${message}`, study);
}

// ---------------------------------------------------------------------------
// Model and photograph

function updateProgress() {
  progress.hidden = state.study === 'symmetry' || !loadingModel;
}

function updateModeLines() {
  if (state.study === 'symmetry') {
    modeLine.textContent = 'No model needed: symmetry is measured from the photograph on this device.';
    topMode.textContent = 'Symmetry · no model needed';
    return;
  }
  if (ready) {
    modeLine.textContent = `Model: YOLO26n, ${modelMb} MB, running on the ${mode}.`;
    topMode.textContent = `YOLO26n · ${modelMb} MB · ${mode}`;
  } else {
    modeLine.textContent = 'Model: YOLO26n, 9.9 MB, not loaded yet.';
    topMode.textContent = 'YOLO26n · 9.9 MB · not loaded';
  }
}

function failModel(message) {
  loadingModel = false;
  state.analysing = false;
  if (!ready) {
    loadButton.disabled = false;
    loadButton.textContent = 'Load the model (9.9 MB, AGPL-3.0)';
  }
  updateProgress();
  setStatus(`Something went wrong: ${message}`, 'thirds');
  updateModeLines();
}

loadButton.addEventListener('click', () => {
  loadButton.disabled = true;
  loadButton.textContent = 'Loading the model…';
  loadingModel = true;
  updateProgress();
  progress.value = 0;
  setStatus('Starting the model…', 'thirds');

  worker = new Worker('./detect-worker.js?v=3', { type: 'module' });
  worker.addEventListener('message', onWorkerMessage);
  worker.addEventListener('error', (event) => failModel(event.message || 'the worker did not start'));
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
    setStatus(
      total
        ? `Downloading the model: ${loaded.toFixed(1)} of ${total.toFixed(1)} MB`
        : `Downloading the model: ${loaded.toFixed(1)} MB`,
      'thirds',
    );
    return;
  }
  if (data.type === 'ready') {
    ready = true;
    loadingModel = false;
    mode = data.mode;
    modelMb = data.mb;
    loadButton.textContent = 'Model loaded';
    updateStudyUi();
    // A photograph chosen in either study can be analysed now; when Study 02 is on screen the
    // detection finishes in the background and waits until the visitor switches to Study 01.
    if (state.bitmap) analyse();
    else setStatus('Choose a photograph to analyse.', 'thirds');
    return;
  }
  if (data.type === 'fallback') {
    setStatus(`${data.reason} This may take a few seconds.`, 'thirds');
    return;
  }
  if (data.type === 'detections') {
    if (data.jobId !== jobId) return; // a newer photograph is already on its way
    if (data.mode && data.mode !== mode) {
      mode = data.mode;
      updateModeLines();
    }
    showDetections(data.detections ?? [], data.ms);
    return;
  }
  if (data.type === 'error') failModel(data.message);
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
    state.fileName = file.name;
    fileNameLabel.textContent = file.name;
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.style.setProperty('--photo-ratio', (bitmap.width / bitmap.height).toFixed(4));
    photoStage.classList.remove('is-empty');
    resetAnalysis();
    if (state.study === 'symmetry') {
      runSymmetry();
      return;
    }
    draw();
    if (!ready) {
      setStatus('Photograph ready. Load the model to analyse it.', 'thirds');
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
  const job = jobId;
  state.analysing = true;
  setStatus('Analysing the photograph…', 'thirds');
  state.thirdsMeta = 'Analysing…';
  updatePlate();
  // The worker gets its own copy; the page keeps one to redraw the photograph under the overlay.
  const copy = await createImageBitmap(state.bitmap);
  if (job !== jobId) {
    copy.close?.();
    return;
  }
  worker.postMessage({ type: 'detect', bitmap: copy, jobId: job }, [copy]);
}

function resetAnalysis() {
  jobId += 1; // ignore any detection still in flight for an earlier photograph
  state.detections = [];
  state.candidates = [];
  state.selectedRank = null;
  state.mode = 'none';
  state.point = null;
  state.showAll = false;
  state.analysed = false;
  state.analysing = false;
  state.score = null;
  state.symmetry = null;
  state.symmetryMs = 0;
  state.thirdsMeta = ready ? 'Ready to analyse' : 'Load the model to analyse';
  report.hidden = true;
  subjectPanel.hidden = true;
  candidatesBox.replaceChildren();
  showAllButton.hidden = true;
  canvas.classList.remove('ready');
  renderSymmetryReport();
  updatePlate();
}

function showDetections(detections, ms) {
  state.detections = detections;
  state.candidates = rankCandidates(detections, canvas.width, canvas.height);
  state.analysed = true;
  state.analysing = false;
  state.showAll = false;
  state.point = null;
  state.selectedRank = state.candidates.length ? 1 : null;
  state.mode = state.candidates.length ? 'box' : 'none';
  canvas.classList.toggle('ready', state.study === 'thirds');
  const count = state.candidates.length;
  state.thirdsMeta = `${count} ${count === 1 ? 'object' : 'objects'} · ${ms} ms`;
  render();

  if (count) {
    const first = state.candidates[0];
    setStatus(
      `${count} ${count === 1 ? 'object' : 'objects'} found in ${ms} ms on the ${mode}. Candidate 1 is ${first.label}.`,
      'thirds',
    );
  } else {
    setStatus(
      `No objects found in ${ms} ms on the ${mode}. You can still place a subject point.`,
      'thirds',
    );
  }
}

// Measure mirror symmetry from a small sampled copy of the photograph, then show the result.
function runSymmetry() {
  if (!state.bitmap) return;
  const started = performance.now();
  const scale = Math.min(1, SYMMETRY_SAMPLE / Math.max(state.bitmap.width, state.bitmap.height));
  const width = Math.max(2, Math.round(state.bitmap.width * scale));
  const height = Math.max(1, Math.round(state.bitmap.height * scale));
  const sample = document.createElement('canvas');
  sample.width = width;
  sample.height = height;
  const sampleContext = sample.getContext('2d', { willReadFrequently: true });
  sampleContext.drawImage(state.bitmap, 0, 0, width, height);
  const imageData = sampleContext.getImageData(0, 0, width, height);
  state.symmetry = analyseSymmetry(imageData);
  state.symmetryMs = Math.max(1, Math.round(performance.now() - started));
  renderSymmetryReport();
  updatePlate();
  if (state.study === 'symmetry') {
    draw();
    setStatus(
      state.symmetry
        ? `Left and right halves compared in ${state.symmetryMs} ms on this device.`
        : 'This photograph could not be measured for symmetry.',
      'symmetry',
    );
  }
}

function renderSymmetryReport() {
  const result = state.bitmap ? state.symmetry : null;
  symmetryEmpty.hidden = Boolean(result);
  symmetryScore.hidden = !result;
  symmetryDetail.hidden = !result;
  if (!result) return;

  symmetryNumber.textContent = String(result.total);
  symmetryBandLine.textContent = result.band;
  symmetryBreakdown.replaceChildren(
    ...result.breakdown.map((row) => breakdownItem(row.part, row.points, row.reason)),
  );
  symmetryMeasurements.textContent = result.measurement;
  symmetryTips.replaceChildren(...result.tips.map(tipItem));
}

function updatePlate() {
  if (!state.fileName) {
    plateCaption.textContent = 'No photograph selected';
    runMeta.textContent = 'No analysis yet';
    return;
  }
  if (state.study === 'symmetry') {
    plateCaption.textContent = state.fileName;
    runMeta.textContent = state.symmetry ? `Measured in ${state.symmetryMs} ms` : 'No analysis yet';
    return;
  }
  if (state.mode === 'box' && state.candidates[state.selectedRank - 1]) {
    plateCaption.textContent = `${state.candidates[state.selectedRank - 1].label} — ${state.fileName}`;
  } else if (state.mode === 'point') {
    plateCaption.textContent = `placed point — ${state.fileName}`;
  } else {
    plateCaption.textContent = state.fileName;
  }
  runMeta.textContent = state.thirdsMeta;
}

// ---------------------------------------------------------------------------
// Study switch

function updateStudyUi() {
  const isSymmetry = state.study === 'symmetry';
  const copy = STUDY_COPY[state.study];

  kicker.textContent = copy.kicker;
  standfirst.textContent = copy.standfirst;
  emptyHint.textContent = copy.emptyHint;
  canvas.setAttribute('aria-label', copy.canvasLabel);
  canvasHelp.textContent = copy.canvasHelp;
  canvas.tabIndex = isSymmetry ? -1 : 0;
  canvas.classList.toggle('ready', state.analysed && !isSymmetry);

  studyThirds.setAttribute('aria-pressed', String(!isSymmetry));
  studySymmetry.setAttribute('aria-pressed', String(isSymmetry));
  footerThirds.hidden = isSymmetry;
  footerSymmetry.hidden = !isSymmetry;

  loadButton.hidden = isSymmetry;
  loadButton.disabled = loadingModel || ready;
  updateProgress();
  fileInput.disabled = isSymmetry ? false : !ready;
  symmetryReport.hidden = !isSymmetry;
  report.hidden = isSymmetry || !state.analysed;
  subjectPanel.hidden = isSymmetry || !state.analysed;

  updateModeLines();
  renderSymmetryReport();
  updatePlate();
}

function setStudy(next) {
  if (next === state.study) return;
  state.study = next;
  updateStudyUi();

  if (next === 'symmetry') {
    if (state.bitmap && !state.symmetry) {
      runSymmetry();
    } else {
      if (state.bitmap) draw();
      showStatusForStudy();
    }
    return;
  }

  // Study 01 needs the model. If it is ready and this photograph came from Study 02, analyse now.
  if (state.bitmap && ready && !state.analysed && !state.analysing) {
    analyse();
  } else if (state.bitmap && !ready && !state.analysed) {
    setStatus('Photograph ready. Load the model to analyse it.', 'thirds');
  }
  renderReport();
  renderCandidates();
  draw();
  updatePlate();
  showStatusForStudy();
}

studyThirds.addEventListener('click', () => setStudy('thirds'));
studySymmetry.addEventListener('click', () => setStudy('symmetry'));

axisToggle.addEventListener('change', () => {
  state.axis = axisToggle.checked;
  draw();
});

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
  setStatus('Point mode: tap the photograph or use the arrow keys to move the point.', 'thirds');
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

// The overlay is drawn in screen pixels, so redraw when the photograph changes size (for example
// when a phone is turned).
window.addEventListener('resize', draw);

canvas.addEventListener('click', (event) => {
  if (state.study !== 'thirds' || !state.analysed) return;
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
  setStatus('Subject point placed. The report now measures placement only.', 'thirds');
});

function eventPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: clamp((event.clientX - rect.left) * (canvas.width / rect.width), 0, canvas.width),
    y: clamp((event.clientY - rect.top) * (canvas.height / rect.height), 0, canvas.height),
  };
}

canvas.addEventListener('keydown', (event) => {
  if (state.study !== 'thirds' || !state.analysed) return;

  if (event.key === 'Enter' || event.key === ' ') {
    if (state.mode === 'point') {
      event.preventDefault();
      setStatus('Subject point set.', 'thirds');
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
  if (!wasPoint) setStatus('Point mode: use the arrow keys to move the point.', 'thirds');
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
  report.hidden = state.study !== 'thirds';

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
    updatePlate();
    return;
  }

  subjectPanel.hidden = state.study !== 'thirds';
  updatePlate();
  const count = state.candidates.length;
  const visible = visibleCandidates();

  const buttons = visible.map((candidate) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cand';
    button.setAttribute(
      'aria-pressed',
      String(state.mode === 'box' && state.selectedRank === candidate.rank),
    );
    const name = document.createElement('span');
    name.className = 'cand-name';
    const number = document.createElement('b');
    number.textContent = String(candidate.rank);
    name.append(number, ` ${candidate.label}`);
    const confidence = document.createElement('span');
    confidence.className = 'cand-conf';
    confidence.textContent = `${Math.round(candidate.confidence * 100)}% confident`;
    button.append(name, confidence);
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

  if (state.mode === 'point') {
    pointModeButton.textContent = count ? 'Back to the detected subjects' : 'Move the point';
  } else {
    pointModeButton.textContent = 'Use a point instead';
  }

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
  colours = readStyle();

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(state.bitmap, 0, 0);
  overlayScale = canvas.width / Math.max(canvas.getBoundingClientRect().width, 1);

  if (state.study === 'symmetry') {
    if (state.axis) drawMirrorAxis();
    return;
  }

  if (!state.analysed) return;
  if (state.grid) drawGrid();
  if (state.mode === 'box') drawBoxMode();
  else if (state.mode === 'point') drawPointMode();
}

function drawMirrorAxis() {
  const width = canvas.width;
  const height = canvas.height;
  const x = width / 2;

  context.save();
  context.setLineDash([px(10), px(6)]);
  context.strokeStyle = colours.casing;
  context.lineWidth = px(5);
  context.beginPath();
  context.moveTo(x, 0);
  context.lineTo(x, height);
  context.stroke();
  context.strokeStyle = colours.accent;
  context.lineWidth = px(2.25);
  context.beginPath();
  context.moveTo(x, 0);
  context.lineTo(x, height);
  context.stroke();
  context.restore();

  // Put the tag just to the right of the axis near the top, or to its left on narrow photographs.
  const fontSize = px(15);
  const padding = px(5);
  const text = 'mirror axis';
  context.save();
  context.font = `600 ${Math.round(fontSize)}px ${colours.sans}`;
  context.textAlign = 'left';
  context.textBaseline = 'top';
  const textWidth = context.measureText(text).width;
  const boxWidth = textWidth + padding * 2;
  const boxHeight = fontSize + padding * 2;
  let labelX = x + px(8);
  const labelY = px(10);
  if (labelX + boxWidth > width - px(4)) labelX = x - px(8) - boxWidth;
  if (labelX < px(4)) labelX = px(4);

  context.fillStyle = colours.casing;
  context.fillRect(labelX - px(1.5), labelY - px(1.5), boxWidth + px(3), boxHeight + px(3));
  context.fillStyle = colours.tag;
  context.fillRect(labelX, labelY, boxWidth, boxHeight);
  context.fillStyle = colours.tagText;
  context.fillText(text, labelX + padding, labelY + padding);
  context.restore();
}

function drawGrid() {
  const width = canvas.width;
  const height = canvas.height;

  for (const x of [width / 3, (2 * width) / 3]) {
    drawLine(x, 0, x, height, colours.casing, px(4));
    drawLine(x, 0, x, height, colours.line, px(1.75));
  }
  for (const y of [height / 3, (2 * height) / 3]) {
    drawLine(0, y, width, y, colours.casing, px(4));
    drawLine(0, y, width, y, colours.line, px(1.75));
  }

  const radius = px(7);
  for (const point of thirdPoints(width, height)) {
    circle(point.x, point.y, radius + px(2), colours.casing);
    circle(point.x, point.y, radius, colours.line);
    circle(point.x, point.y, px(2.5), colours.ink);
  }
}

function drawBoxMode() {
  const selected = state.candidates[state.selectedRank - 1];
  if (!selected) return;

  for (const candidate of visibleCandidates()) {
    const isSelected = candidate.rank === state.selectedRank;
    const width = candidate.x2 - candidate.x1;
    const height = candidate.y2 - candidate.y1;
    context.save();
    if (isSelected) {
      context.fillStyle = colours.accent;
      context.globalAlpha = 0.1;
      context.fillRect(candidate.x1, candidate.y1, width, height);
      context.globalAlpha = 1;
      context.strokeStyle = colours.casing;
      context.lineWidth = px(6);
      context.strokeRect(candidate.x1, candidate.y1, width, height);
      context.strokeStyle = colours.accent;
      context.lineWidth = px(3);
      context.strokeRect(candidate.x1, candidate.y1, width, height);
    } else {
      context.setLineDash([px(6), px(4)]);
      context.strokeStyle = colours.casing;
      context.lineWidth = px(3.25);
      context.strokeRect(candidate.x1, candidate.y1, width, height);
      context.strokeStyle = colours.other;
      context.lineWidth = px(1.5);
      context.strokeRect(candidate.x1, candidate.y1, width, height);
    }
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
  drawLine(point.x - radius * 1.8, point.y, point.x + radius * 1.8, point.y, colours.casing, px(5));
  drawLine(point.x, point.y - radius * 1.8, point.x, point.y + radius * 1.8, colours.casing, px(5));
  drawLine(point.x - radius * 1.8, point.y, point.x + radius * 1.8, point.y, colours.accent, px(2.5));
  drawLine(point.x, point.y - radius * 1.8, point.x, point.y + radius * 1.8, colours.accent, px(2.5));
  circle(point.x, point.y, radius, colours.ink);
  circle(point.x, point.y, radius * 0.55, colours.accent);
}

function drawMeasure(centre, nearest) {
  drawLine(centre.x, centre.y, nearest.x, nearest.y, colours.casing, px(4.5));
  drawLine(centre.x, centre.y, nearest.x, nearest.y, colours.accent, px(2));

  const radius = px(12);
  context.save();
  context.strokeStyle = colours.casing;
  context.lineWidth = px(5);
  context.beginPath();
  context.arc(nearest.x, nearest.y, radius + px(2), 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = colours.accent;
  context.lineWidth = px(2.5);
  context.beginPath();
  context.arc(nearest.x, nearest.y, radius + px(2), 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function drawCentre(centre) {
  const radius = px(8);
  circle(centre.x, centre.y, radius, colours.ink);
  circle(centre.x, centre.y, radius * 0.6, colours.accent);
}

function drawBadge(x, y, text, selected) {
  const radius = px(13);
  const centreX = x + radius + px(5);
  const centreY = y + radius + px(5);
  circle(centreX, centreY, radius + px(2), colours.casing);
  circle(centreX, centreY, radius, selected ? colours.tag : colours.ink);

  context.save();
  context.fillStyle = selected ? colours.tagText : colours.line;
  context.font = `600 ${Math.round(px(14))}px ${colours.sans}`;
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
  context.font = `600 ${Math.round(fontSize)}px ${colours.sans}`;
  context.textAlign = 'left';
  context.textBaseline = 'top';
  const textWidth = context.measureText(text).width;
  const boxWidth = textWidth + padding * 2;
  const boxHeight = fontSize + padding * 2;
  let x = candidate.x1;
  let y = candidate.y1 - boxHeight - px(4);
  if (y < 0) y = candidate.y1 + px(4);
  if (x + boxWidth > canvas.width) x = canvas.width - boxWidth;
  if (x < 0) x = 0;

  context.fillStyle = colours.casing;
  context.fillRect(x - px(1.5), y - px(1.5), boxWidth + px(3), boxHeight + px(3));
  context.fillStyle = colours.tag;
  context.fillRect(x, y, boxWidth, boxHeight);
  context.fillStyle = colours.tagText;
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

// ---------------------------------------------------------------------------
// Start in Study 01 with the copy, controls and status line in sync with the state.

updateStudyUi();
showStatusForStudy();
