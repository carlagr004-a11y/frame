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
/** @typedef {{ name: string, x: number, y: number, distance: number, normalizedDistance: number }} ThirdPoint */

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
  const margin = Math.max(
    0,
    Math.min(
      width > 0 ? left / width : 0,
      width > 0 ? 1 - right / width : 0,
      height > 0 ? top / height : 0,
      height > 0 ? 1 - bottom / height : 0,
    ),
  );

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
 * The nearest thirds intersection to a point, the distance in pixels and the distance divided by
 * the picture diagonal (so different picture sizes can be compared).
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
  return { ...best, normalizedDistance };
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

const strengthPlacement = (d, nearestName) =>
  `Your subject sits close to the ${nearestName} intersection — ${d.toFixed(3)} of the diagonal away. That is the strongest part of this frame.`;

const placementProblem = (nearestName) =>
  `The subject is between thirds points. Try moving it nearer ${nearestName}, or centre it deliberately and let symmetry do the work.`;

const heuristicReminder =
  'A composition score is a rule of thumb. Your intention matters more than the number.';

const pointModeReminder =
  'Size and breathing room need a subject outline; tap one of the detected boxes, or choose another photograph.';

/**
 * Three or four short sentences, chosen by rules, with one strength first. Never mentions the
 * detector's confidence.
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
      tips.push(strengthPlacement(score.d, score.nearest.name));
    } else {
      tips.push(placementProblem(score.nearest.name));
    }
    tips.push(pointModeReminder);
    tips.push(heuristicReminder);
    return tips;
  }

  const tips = [];
  const { area, margin, frameFilling, placement, d, total } = score;
  const nearestName = score.nearest.name;

  // Strength: the first measurable thing that works. One is always named.
  if (placement >= 48) {
    tips.push(strengthPlacement(d, nearestName));
  } else if (area >= 0.08 && area <= 0.4) {
    tips.push('The subject fills a comfortable part of the frame — neither lost nor crowded.');
  } else if (!frameFilling && margin >= 0.03) {
    tips.push('The subject has breathing room: it does not touch an edge.');
  } else if (frameFilling) {
    tips.push('The subject fills the frame, so there is no doubt what the photograph is about.');
  } else if (area < 0.05) {
    tips.push('The subject is small in the frame, so the surroundings have room to give it a sense of place.');
  } else {
    tips.push('The subject is clear enough to measure, which is where every composition starts.');
  }

  // At most one tip per problem, in the order placement, size, edges.
  const problems = [];
  if (d > 0.1) problems.push(placementProblem(nearestName));
  if (area < 0.05) {
    problems.push('The subject is small in the frame. Move closer or crop, so it is clearly the subject.');
  } else if (area >= 0.4 && area < 0.9) {
    problems.push('The subject fills much of the frame. A little more space around it would show where it is.');
  } else if (area >= 0.9) {
    problems.push('The outline covers almost the whole photograph, so size and breathing room were not judged. Pick a smaller box if the subject is only part of the scene.');
  }
  if (margin < 0.03 && area < 0.9) {
    problems.push('The subject touches the edge. Leave a little space unless the crop is intentional.');
  }

  tips.push(...problems.slice(0, 2));

  if (total >= 80 && tips.length < 3) {
    tips.push('Keep this framing. To experiment, try the same subject from one step to the left or right.');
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
