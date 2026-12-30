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
  'Size and breathing room need an outline around the subject. Tap one of the detected boxes, or choose another photograph to check those too.';

const EDGE_ORDER = ['left', 'right', 'top', 'bottom'];

/**
 * A share of the picture in everyday words, for moves in the suggestions. Numbers stay in the
 * breakdown and measurement lines; the tips stay readable for everyone.
 */
function shareWords(fraction) {
  const value = Math.abs(finite(fraction));
  if (value < 0.015) return '';
  if (value < 0.045) return 'a touch';
  if (value < 0.085) return 'a little';
  if (value < 0.133) return 'about a tenth';
  if (value < 0.185) return 'about a sixth';
  if (value < 0.224) return 'about a fifth';
  if (value < 0.292) return 'about a quarter';
  if (value < 0.42) return 'about a third';
  return 'nearly half';
}

/** One axis of a move: "a touch to the left", "about a sixth of the picture to the right", "a little up". */
function axisPhrase(offset, direction, horizontal) {
  const share = shareWords(offset);
  if (!share) return '';
  if (share === 'a touch' || share === 'a little') {
    return horizontal ? `${share} to the ${direction}` : `${share} ${direction}`;
  }
  return horizontal
    ? `${share} of the picture to the ${direction}`
    : `${share} of the way ${direction}`;
}

/** How far a point has to move to land on a sweet spot, in plain words. */
function movePhrase(offsetX, offsetY) {
  const x = finite(offsetX);
  const y = finite(offsetY);
  return [
    axisPhrase(x, x < 0 ? 'left' : 'right', true),
    axisPhrase(y, y < 0 ? 'up' : 'down', false),
  ]
    .filter(Boolean)
    .join(' and ');
}

/** Warm, honest start for the first suggestion, chosen by the score band. */
function suggestionOpener(total) {
  if (total >= 80) return "It's a very strong start, but you could still";
  if (total >= 60) return "It's a good start, and you could";
  if (total >= 40) return "It's a workable start, and you could";
  return "It's a tricky frame, but you could";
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

function strengthPlacement(nearest, what = 'subject') {
  const gap = movePhrase(nearest.offsetX, nearest.offsetY);
  if (!gap) {
    return `Your ${what} sits right on the ${nearest.name} sweet spot — one of the strongest places to put it.`;
  }
  return `Your ${what} sits close to the ${nearest.name} sweet spot — the spot is just ${gap} from your ${what}. That is one of the strongest places to put it.`;
}

function placementAction(nearest, what = 'subject') {
  const move = movePhrase(nearest.offsetX, nearest.offsetY);
  if (what === 'point') {
    return move
      ? `move the point ${move} to sit on the ${nearest.name} sweet spot — or place it at the centre on purpose and let symmetry do the work.`
      : `nudge the point onto the ${nearest.name} sweet spot — or place it at the centre on purpose and let symmetry do the work.`;
  }
  return move
    ? `move the subject ${move} to land on the ${nearest.name} sweet spot — or centre it on purpose and let symmetry do the work.`
    : `nudge the subject onto the ${nearest.name} sweet spot — or centre it on purpose and let symmetry do the work.`;
}

function strengthSize() {
  return 'The subject takes up a comfortable share of the picture — big enough to read clearly, with room to breathe.';
}

function strengthBreathing(edges) {
  const closest = closestEdge(edges);
  return `The subject has breathing room on every side — the closest is the ${closest.name} edge, with a comfortable gap.`;
}

function secondStrength(score) {
  const closest = closestEdge(score.edges);
  return `It also takes up a comfortable share of the picture and leaves a little space along the ${closest.name} edge, the closest side.`;
}

function sizeAction(area) {
  if (area >= 0.9) {
    return 'pick a smaller box if only part of the scene is the subject — when the outline fills the frame, size and breathing room are not judged.';
  }
  if (area < 0.05) {
    const wider = Math.sqrt(0.08 / Math.max(area, 1e-9));
    return `move closer or crop in so the subject appears about ${formatTimes(wider)} times wider and taller — right now it takes up only a small part of the picture.`;
  }
  if (area < 0.08) {
    return 'step a little closer or crop in slightly — the subject takes up only a small part of the picture.';
  }
  return 'take a step back or use a wider crop so more of the surroundings can be seen — the subject fills most of the picture.';
}

function edgeAction(edges) {
  const tight = tightEdges(edges);
  if (tight.length === 0) return '';
  const items = tight.map((edge) => `the ${edge.name} edge`);
  const list = items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
  return `give the subject a little more room at ${list} — it sits right against the frame there, and a little space keeps a subject from feeling cramped, unless the tight crop is on purpose.`;
}

/** General principles kept alongside the measured tips. */
const generalPrinciples = {
  placement:
    'The Rule of Thirds is only one way to place a subject: near a third-line point it often feels lively and composed, while centred and symmetrical it can feel calm and formal.',
  size:
    'There is no single right size for a subject: a small figure can make a scene feel vast, and a close-up can make the subject the whole story.',
  edge:
    'A tight crop can feel energetic, while breathing room lets a subject settle. Either works when it is on purpose.',
  other:
    'Composition scores are guides: what you intend and how the photograph feels matter more than a number.',
};

/**
 * Three or four short sentences, chosen by rules: a warm, measurable strength first, then
 * photo-specific suggestions in plain words (directions, sizes, named edges). The first
 * suggestion starts with a band-based opener ("It's a very strong start, but you could still
 * ..."), the second with "You could also ...". General principles and the closing reminder stay
 * theoretical, and the detector's confidence is never mentioned.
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
      tips.push(strengthPlacement(score.nearest, 'point'));
    } else {
      const analogTotal = (score.placement / 60) * 100;
      tips.push(`${suggestionOpener(analogTotal)} ${placementAction(score.nearest, 'point')}`);
    }
    tips.push(pointModeReminder);
    tips.push(heuristicReminder);
    return tips;
  }

  const { area, margin, frameFilling, placement, total, edges, nearest } = score;
  const tips = [];

  // Strength: the first measurable thing that works, described in plain words.
  if (placement >= 48) {
    tips.push(strengthPlacement(nearest));
  } else if (area >= 0.08 && area <= 0.4) {
    tips.push(strengthSize());
  } else if (!frameFilling && margin >= 0.03) {
    tips.push(strengthBreathing(edges));
  } else if (frameFilling) {
    tips.push('The subject fills the frame, so there is no doubt what the photograph is about.');
  } else if (area < 0.05) {
    tips.push('The subject is small in the frame, so the surroundings have room to give it a sense of place.');
  } else {
    tips.push('The subject is easy to pick out in the frame, which is where every composition starts.');
  }

  // At most one suggestion per problem, in the order placement, size, edges.
  const problems = [];
  if (placement < 48) {
    problems.push({ type: 'placement', action: placementAction(nearest) });
  }
  if (area < 0.08 || area >= 0.4) {
    problems.push({ type: 'size', action: sizeAction(area) });
  }
  if (margin < 0.03 && area < 0.9) {
    const action = edgeAction(edges);
    if (action) problems.push({ type: 'edge', action });
  }

  if (problems.length === 0) {
    if (edges) tips.push(secondStrength(score));
    tips.push('Keep this framing — it works. If you want to experiment, try the same subject from one step to the left or right and compare.');
  } else if (problems.length === 1) {
    tips.push(`${suggestionOpener(total)} ${problems[0].action}`);
    tips.push(
      total >= 80
        ? 'A strong frame like this can take small experiments: try the same subject from one step to the left or right and compare.'
        : generalPrinciples[problems[0].type] ?? generalPrinciples.other,
    );
  } else {
    tips.push(`${suggestionOpener(total)} ${problems[0].action}`);
    tips.push(`You could also ${problems[1].action}`);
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
