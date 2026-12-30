// The composition rules from the experiments and wiki/specification.md, as pure functions.
// No DOM and no model here: the page passes in detections and gets back numbers it can display.
//
// Two scores must never be mixed up:
// - rankingScore chooses which detected box is the main subject. It uses the detector's confidence.
// - compositionScore judges placement, size and breathing room. It never uses confidence.

/** COCO classes treated as likely subjects by the ranking rule (specification section 5). */
export const SUBJECT_CLASSES = new Set([
  'person',
  'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck', 'boat',
  'bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe',
]);

/** @typedef {{ x1: number, y1: number, x2: number, y2: number }} Box */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {{ name: string, x: number, y: number, distance: number, normalizedDistance: number, offsetX: number, offsetY: number }} ThirdPoint */

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
const finite = (value, fallback = 0) => (Number.isFinite(value) ? value : fallback);

/**
 * Measurements every later rule uses, from one detection box.
 * @param {Box & { score?: number, label?: string }} detection
 * @param {number} width
 * @param {number} height
 */
export function measureBox(detection, width, height) {
  const x1 = clamp(finite(detection.x1), 0, width);
  const y1 = clamp(finite(detection.y1), 0, height);
  const x2 = clamp(finite(detection.x2), 0, width);
  const y2 = clamp(finite(detection.y2), 0, height);
  const left = Math.min(x1, x2);
  const top = Math.min(y1, y2);
  const right = Math.max(x1, x2);
  const bottom = Math.max(y1, y2);

  const boxWidth = right - left;
  const boxHeight = bottom - top;
  const center = { x: (left + right) / 2, y: (top + bottom) / 2 };
  const area = width > 0 && height > 0 ? (boxWidth * boxHeight) / (width * height) : 0;
  const normalizedX = width > 0 ? center.x / width : 0.5;
  const normalizedY = height > 0 ? center.y / height : 0.5;
  const distanceFromCentre = Math.hypot(normalizedX - 0.5, normalizedY - 0.5);
  // Each edge gap is a fraction of the side it belongs to (width for left/right, height for top/bottom).
  const edges = {
    left: width > 0 ? left / width : 0,
    right: width > 0 ? 1 - right / width : 0,
    top: height > 0 ? top / height : 0,
    bottom: height > 0 ? 1 - bottom / height : 0,
  };
  const margin = Math.max(0, Math.min(edges.left, edges.right, edges.top, edges.bottom));

  return {
    x1: left,
    y1: top,
    x2: right,
    y2: bottom,
    boxWidth,
    boxHeight,
    center,
    area,
    areaPercent: area * 100,
    normalizedX,
    normalizedY,
    distanceFromCentre,
    edges,
    margin,
  };
}

/**
 * Rank detections so the most likely main subject comes first. The ranking score is for choosing,
 * never for judging quality.
 * @param {Array<Box & { score: number, label: string }>} detections
 * @param {number} width
 * @param {number} height
 */
export function rankCandidates(detections, width, height) {
  const ranked = detections.map((detection, index) => {
    const measured = measureBox(detection, width, height);
    const confidence = clamp(finite(detection.score), 0, 1);
    const label = String(detection.label ?? '').toLowerCase();

    const sizePart = Math.min(measured.areaPercent / 20, 1) * (measured.areaPercent > 70 ? 0.35 : 1);
    const positionPart = Math.max(0, 1 - measured.distanceFromCentre / 0.707);
    const semanticPart = SUBJECT_CLASSES.has(label) ? 1 : 0.5;

    const rankingScore =
      0.45 * confidence + 0.20 * sizePart + 0.15 * positionPart + 0.20 * semanticPart;

    return {
      ...detection,
      ...measured,
      label,
      confidence,
      semanticPart,
      rankingScore,
      originalIndex: index,
    };
  });

  ranked.sort(
    (a, b) =>
      b.rankingScore - a.rankingScore ||
      b.confidence - a.confidence ||
      a.originalIndex - b.originalIndex,
  );

  return ranked.map((candidate, index) => ({ ...candidate, rank: index + 1 }));
}

/** The four Rule of Thirds intersections, in picture pixels. @param {number} width @param {number} height */
export function thirdPoints(width, height) {
  return [
    { name: 'top-left', x: width / 3, y: height / 3 },
    { name: 'top-right', x: (2 * width) / 3, y: height / 3 },
    { name: 'bottom-left', x: width / 3, y: (2 * height) / 3 },
    { name: 'bottom-right', x: (2 * width) / 3, y: (2 * height) / 3 },
  ];
}

/**
 * The nearest thirds intersection to a point, the distance in pixels, the distance divided by
 * the picture diagonal (so different picture sizes can be compared), and how far the point has
 * to move in the frame to land on the intersection (fractions of the width and height; positive
 * offsetX means move right, positive offsetY means move down).
 * @param {Point} point
 * @param {number} width
 * @param {number} height
 * @returns {ThirdPoint}
 */
export function nearestThird(point, width, height) {
  const diagonal = Math.hypot(width, height);
  let best = null;
  for (const intersection of thirdPoints(width, height)) {
    const distance = Math.hypot(point.x - intersection.x, point.y - intersection.y);
    if (!best || distance < best.distance) best = { ...intersection, distance };
  }
  const normalizedDistance = diagonal > 0 ? best.distance / diagonal : 0;
  const offsetX = width > 0 ? (best.x - point.x) / width : 0;
  const offsetY = height > 0 ? (best.y - point.y) / height : 0;
  return { ...best, normalizedDistance, offsetX, offsetY };
}

/** What the page says next to a total. @param {number} total */
export function scoreBand(total) {
  if (total >= 80) return 'Many of the measurable choices work together.';
  if (total >= 60) return 'A clear subject, with room to refine one or two things.';
  if (total >= 40) return 'The subject and the frame disagree in a measurable way.';
  return 'The subject is hard to read in this frame.';
}

/**
 * The three-part composition score from measurements alone. Keeping this separate from boxes makes
 * the paper validation in specification section 13 reproducible without a browser.
 * @param {{ d: number, area: number, margin: number }} measurements
 */
export function scoreMeasurements({ d, area, margin }) {
  const safeD = Math.max(0, finite(d));
  const safeArea = clamp(finite(area), 0, 1);
  const safeMargin = clamp(finite(margin), 0, 1);

  const placement = 60 * Math.max(0, 1 - (safeD / 0.3) ** 2);
  const frameFilling = safeArea >= 0.9;

  let size;
  let breathing;
  if (frameFilling) {
    size = 12.5;
    breathing = 7.5;
  } else {
    if (safeArea < 0.08) size = (25 * safeArea) / 0.08;
    else if (safeArea <= 0.4) size = 25;
    else size = 25 * Math.max(0, (1 - safeArea) / 0.6);
    breathing = 15 * Math.min(safeMargin / 0.03, 1);
  }

  const total = Math.round(placement + size + breathing);

  return {
    placement,
    size,
    breathing,
    total,
    frameFilling,
    sizeJudged: !frameFilling,
    breathingJudged: !frameFilling,
    area: safeArea,
    margin: safeMargin,
    band: scoreBand(total),
  };
}

/**
 * Score one detected subject box.
 * @param {Box} box
 * @param {number} width
 * @param {number} height
 */
export function scoreBox(box, width, height) {
  const measured = measureBox(box, width, height);
  const nearest = nearestThird(measured.center, width, height);
  const score = scoreMeasurements({
    d: nearest.normalizedDistance,
    area: measured.area,
    margin: measured.margin,
  });

  return {
    ...score,
    ...measured,
    nearest,
    d: nearest.normalizedDistance,
  };
}

/**
 * Point mode: placement only. No box is invented, so size and breathing room cannot be measured.
 * @param {Point} point
 * @param {number} width
 * @param {number} height
 */
export function scorePoint(point, width, height) {
  const nearest = nearestThird(point, width, height);
  const placement = 60 * Math.max(0, 1 - (nearest.normalizedDistance / 0.3) ** 2);
  return { placement, nearest, d: nearest.normalizedDistance, point };
}

const heuristicReminder =
  'A composition score is a rule of thumb. Your intention matters more than the number.';

const pointModeReminder =
  'Size and breathing room need a subject outline; tap one of the detected boxes, or choose another photograph.';

const EDGE_ORDER = ['left', 'right', 'top', 'bottom'];

const percent0 = (fraction) => `${Math.round(fraction * 100)}%`;
const percent1 = (fraction) => `${(fraction * 100).toFixed(1)}%`;
const edgeDimension = (name) => (name === 'left' || name === 'right' ? 'width' : 'height');

/** How far a point has to move to land on an intersection, in plain words. */
function movePhrase(offsetX, offsetY) {
  const x = Math.abs(finite(offsetX));
  const y = Math.abs(finite(offsetY));
  const parts = [];
  if (x >= 0.005) parts.push(`about ${percent0(x)} of the frame width ${offsetX < 0 ? 'left' : 'right'}`);
  if (y >= 0.005) parts.push(`${percent0(y)} of the height ${offsetY < 0 ? 'up' : 'down'}`);
  return parts.join(' and ');
}

/** How far a point is from an intersection, for a positive strength tip. */
function gapPhrase(offsetX, offsetY) {
  const x = Math.abs(finite(offsetX));
  const y = Math.abs(finite(offsetY));
  const parts = [];
  if (x >= 0.005) parts.push(`about ${percent0(x)} of the frame width`);
  if (y >= 0.005) parts.push(`${percent0(y)} of the height`);
  return parts.join(' and ');
}

function closestEdge(edges) {
  let best = null;
  for (const name of EDGE_ORDER) {
    const value = Math.max(0, finite(edges?.[name], 0));
    if (!best || value < best.value) best = { name, value };
  }
  return best ?? { name: 'left', value: 0 };
}

function tightEdges(edges) {
  return EDGE_ORDER
    .map((name) => ({ name, value: Math.max(0, finite(edges?.[name], 0)) }))
    .filter((edge) => edge.value < 0.03)
    .sort((a, b) => a.value - b.value);
}

function formatTimes(value) {
  const rounded = Math.round(value * 10) / 10;
  return rounded >= 10 ? String(Math.round(value)) : rounded.toFixed(1);
}

function strengthPlacement(d, nearest) {
  const gap = gapPhrase(nearest.offsetX, nearest.offsetY);
  const from = gap ? ` (${gap} from the exact intersection)` : '';
  return `Your subject sits close to the ${nearest.name} intersection — ${d.toFixed(3)} of the diagonal away${from}. That is the strongest part of this frame.`;
}

function placementProblem(d, nearest) {
  const move = movePhrase(nearest.offsetX, nearest.offsetY);
  const action = move
    ? `Moving the subject ${move} would bring its centre onto it — or centre it deliberately and let symmetry do the work.`
    : 'Try moving it a little, or centre it deliberately and let symmetry do the work.';
  return `Nearest intersection: ${nearest.name}, ${d.toFixed(3)} of the diagonal away. ${action}`;
}

function pointPlacementProblem(d, nearest) {
  const move = movePhrase(nearest.offsetX, nearest.offsetY);
  const action = move
    ? `Moving the point ${move} would bring it onto the intersection`
    : 'A small move would bring it onto the intersection';
  return `Nearest intersection: ${nearest.name}, ${d.toFixed(3)} of the diagonal away. ${action} — or place it at the centre deliberately and let symmetry do the work.`;
}

function strengthSize(area) {
  return `The subject covers ${percent1(area)} of the frame — a comfortable size, within the 8–40% range, neither lost nor crowded.`;
}

function strengthBreathing(edges) {
  const closest = closestEdge(edges);
  return `The subject has breathing room: the closest side is the ${closest.name}, ${percent1(closest.value)} of the frame ${edgeDimension(closest.name)} away.`;
}

function secondStrength(score) {
  const closest = closestEdge(score.edges);
  return `It also covers ${percent1(score.area)} of the frame and keeps ${percent1(closest.value)} of the ${edgeDimension(closest.name)} clear at the ${closest.name} edge, the closest side.`;
}

function sizeProblem(area) {
  if (area >= 0.9) {
    return `The outline covers ${percent1(area)} of the frame, so size and breathing room were not judged. Pick a smaller box if the subject is only part of the scene.`;
  }
  if (area < 0.05) {
    const wider = Math.sqrt(0.08 / Math.max(area, 1e-9));
    return `The subject covers ${percent1(area)} of the frame, well below the 8–40% range; moving closer or cropping so it appears about ${formatTimes(wider)} times wider and taller would bring it to 8%.`;
  }
  if (area < 0.08) {
    return `The subject covers ${percent1(area)} of the frame, just below the 8–40% range; a small step closer or a crop would bring it to 8%.`;
  }
  return `The subject covers ${percent1(area)} of the frame, above the 8–40% range; a step back or a wider crop would show more of its surroundings.`;
}

function edgeProblem(edges) {
  const tight = tightEdges(edges);
  if (tight.length === 0) return '';
  const items = tight.map(
    (edge) => `the ${edge.name} edge (${percent1(edge.value)} of the frame ${edgeDimension(edge.name)})`,
  );
  const list = items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
  return `The subject is tight to ${list}. A little space keeps a subject from feeling cramped, unless the tight crop is intentional.`;
}

/** General principles kept alongside the measured tips. */
const generalPrinciples = {
  placement:
    'The Rule of Thirds is only one way to place a subject: near an intersection it feels composed; centred and symmetrical, it can feel formal and still.',
  size:
    'The 8–40% size range is a guide: a tiny subject can make a scene feel vast, and a large one makes the subject the whole story.',
  edge:
    'A tight crop can feel energetic, while breathing room lets a subject settle; either works when it is deliberate.',
  other:
    'Composition scores are guides: intention and how the photograph feels matter more than a number.',
};

/**
 * Three or four short sentences, chosen by rules: a measured strength first, then measured
 * next steps (directions, distances, sizes, named edges), with the general principle kept in
 * each suggestion and the closing reminder last. Never mentions the detector's confidence.
 * @param {{ mode: 'box' | 'point' | 'none', score?: ReturnType<typeof scoreBox> | ReturnType<typeof scorePoint>, detectionCount?: number }} report
 */
export function buildTips({ mode, score, detectionCount = 0 }) {
  if (mode === 'none') {
    return [
      'This model knows 80 everyday things: people, animals and common objects. It does not recognise buildings or architectural parts. Tap the subject to measure its placement.',
      heuristicReminder,
    ];
  }

  if (mode === 'point') {
    const tips = [];
    if (score.placement >= 48) {
      tips.push(strengthPlacement(score.d, score.nearest));
    } else {
      tips.push(pointPlacementProblem(score.d, score.nearest));
    }
    tips.push(pointModeReminder);
    tips.push(heuristicReminder);
    return tips;
  }

  const { area, margin, frameFilling, placement, d, total, edges, nearest } = score;
  const tips = [];

  // Strength: the first measurable thing that works, with this photograph's numbers.
  if (placement >= 48) {
    tips.push(strengthPlacement(d, nearest));
  } else if (area >= 0.08 && area <= 0.4) {
    tips.push(strengthSize(area));
  } else if (!frameFilling && margin >= 0.03) {
    tips.push(strengthBreathing(edges));
  } else if (frameFilling) {
    tips.push('The subject fills the frame, so there is no doubt what the photograph is about.');
  } else if (area < 0.05) {
    tips.push('The subject is small in the frame, so the surroundings have room to give it a sense of place.');
  } else {
    tips.push(`The subject covers ${percent1(area)} of the frame and is clear enough to measure, which is where every composition starts.`);
  }

  // At most one tip per problem, in the order placement, size, edges. Each names what was
  // measured and the general principle behind it.
  const problems = [];
  if (placement < 48) {
    problems.push({ type: 'placement', text: placementProblem(d, nearest) });
  }
  if (area < 0.08 || area >= 0.4) {
    problems.push({ type: 'size', text: sizeProblem(area) });
  }
  if (margin < 0.03 && area < 0.9) {
    const edgeTip = edgeProblem(edges);
    if (edgeTip) problems.push({ type: 'edge', text: edgeTip });
  }

  if (problems.length === 0) {
    if (edges) tips.push(secondStrength(score));
    tips.push('Keep this framing. To experiment, try the same subject from one step to the left or right.');
  } else if (problems.length === 1) {
    tips.push(problems[0].text);
    tips.push(
      total >= 80
        ? 'A strong frame often survives small experiments: try the same subject from one step to the left or right and compare.'
        : generalPrinciples[problems[0].type] ?? generalPrinciples.other,
    );
  } else {
    tips.push(problems[0].text, problems[1].text);
  }

  tips.push(heuristicReminder);
  return tips.slice(0, 4);
}

/**
 * Short text for the measurement line.
 * @param {ReturnType<typeof scoreBox> | ReturnType<typeof scorePoint>} score
 * @param {boolean} hasBox
 */
export function measurementSentence(score, hasBox) {
  const parts = [
    `Nearest intersection: ${score.nearest.name}.`,
    `Distance: ${score.d.toFixed(3)} of the diagonal.`,
  ];
  if (hasBox) parts.push(`Subject area: ${(score.area * 100).toFixed(1)}% of the frame.`);
  else parts.push('No box, so the subject area is not measured.');
  return parts.join(' ');
}
