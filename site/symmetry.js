// Mirror symmetry of the whole photograph around its vertical centre line, as pure functions.
// No DOM and no model here: the page passes in downsampled RGBA pixels and gets back numbers and
// text it can display.
//
// The score has two parts:
// - Mirror shapes (70 points): how closely the left half matches the flipped right half once overall
//   brightness is evened out. Pearson correlation of the two luminance halves maps -1..1 to 0..1
//   (negative correlation counts as 0).
// - Tone balance (30 points): how close the average brightness and colour of the two halves are.

export const STRUCTURE_POINTS = 70;
export const TONE_POINTS = 30;

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
const finite = (value, fallback = 0) => (Number.isFinite(value) ? value : fallback);

const luma = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** What the page says next to the symmetry total. */
export function symmetryBand(total) {
  if (total >= 85) return 'Strong mirror symmetry around the centre line.';
  if (total >= 70) return 'Clear mirror symmetry, with small differences between the halves.';
  if (total >= 50) return 'Loose symmetry: the halves echo each other in part.';
  return 'The two halves differ; this reads as an asymmetric composition.';
}

const heuristic = 'Symmetry is one compositional choice, not a rule. Off-centre and asymmetric photographs can be strong too.';

/** Measured tone advice: average brightness per half, which half is brighter, and points lost. */
function toneTip({ toneDiff, tonePoints, meanLeft, meanRight }) {
  const points = clamp(finite(tonePoints, 0), 0, TONE_POINTS);
  const lost = TONE_POINTS - points;
  const diffPct = (clamp(finite(toneDiff, 0), 0, 1) * 100).toFixed(1);
  const hasMeans = Number.isFinite(meanLeft) && Number.isFinite(meanRight);
  const l = hasMeans ? Math.round(clamp(meanLeft, 0, 1) * 100) : 0;
  const r = hasMeans ? Math.round(clamp(meanRight, 0, 1) * 100) : 0;

  if (points >= TONE_POINTS - 3) {
    if (hasMeans) {
      return `The light is nearly balanced: average brightness is ${l}% on the left and ${r}% on the right (${diffPct}% tone difference), keeping ${points.toFixed(1)} of ${TONE_POINTS} tone points.`;
    }
    return `The overall light is fairly balanced (${diffPct}% tone difference), keeping ${points.toFixed(1)} of ${TONE_POINTS} tone points.`;
  }

  const loss = lost >= TONE_POINTS - 0.05
    ? `all ${TONE_POINTS} tone points`
    : `${lost.toFixed(1)} of the ${TONE_POINTS} tone points`;

  if (hasMeans) {
    if (Math.abs(meanLeft - meanRight) < 0.02) {
      return `The halves have similar brightness (${l}% against ${r}%) but differ in colour, a ${diffPct}% tone difference that costs ${loss}; matching the colour and light on both sides could recover them.`;
    }
    const leftBrighter = meanLeft > meanRight;
    return `The ${leftBrighter ? 'left' : 'right'} half is brighter: about ${leftBrighter ? l : r}% average brightness against ${leftBrighter ? r : l}% on the ${leftBrighter ? 'right' : 'left'}, a ${diffPct}% tone difference that costs ${loss}. Balancing the light across the centre line could recover them.`;
  }
  return `One half is brighter or differently coloured (${diffPct}% tone difference), costing ${loss}; balancing the light or colour could recover them.`;
}

/** Measured shape advice: a better mirror line if one exists, otherwise the weakest third. */
function locationTip({ structure, axisShift, bands }) {
  if (
    axisShift &&
    Number.isFinite(axisShift.shift) &&
    axisShift.shift !== 0 &&
    Number.isFinite(axisShift.structure)
  ) {
    const toRight = axisShift.shift > 0;
    const shiftPct = Math.max(1, Math.round(Math.abs(axisShift.shift) * 100));
    const cropPct = Math.max(2, Math.round(Math.abs(axisShift.shift) * 200));
    return `The mirror line sits about ${shiftPct}% of the width to the ${toRight ? 'right' : 'left'} of centre: cropping about ${cropPct}% off the ${toRight ? 'left' : 'right'} edge would centre it and could lift the mirror match from ${structure.toFixed(2)} to ${axisShift.structure.toFixed(2)}.`;
  }

  const validBands = (Array.isArray(bands) ? bands : []).filter(
    (band) => band && Number.isFinite(band.structure) && typeof band.name === 'string',
  );
  if (validBands.length > 0) {
    let weakest = validBands[0];
    let strongest = validBands[0];
    for (const band of validBands) {
      if (band.structure < weakest.structure) weakest = band;
      if (band.structure > strongest.structure) strongest = band;
    }
    const weak = weakest.structure.toFixed(2);
    const strong = strongest.structure.toFixed(2);
    if (strongest.structure - weakest.structure >= 0.15) {
      return `The mirror is strongest in the ${strongest.name} third (match ${strong}) and weakest in the ${weakest.name} third (${weak}); recomposing the ${weakest.name} third or cropping toward the ${strongest.name} third would strengthen the overall mirror.`;
    }
    if (structure >= 0.85) {
      return `Every third of the frame mirrors closely (match ${weak} to ${strong}), so the symmetry runs through the full height rather than one feature.`;
    }
    if (structure < 0.5) {
      return `The mirror match is low all the way down the frame (the thirds range from ${weak} to ${strong}), so no single band is the weak point; the whole scene differs across the centre line.`;
    }
    return `The mirror match is fairly even from top to bottom (the thirds range from ${weak} to ${strong}), so no single band is the weak point; a crop to the part that repeats could tighten it.`;
  }

  if (structure < 0.55) {
    return 'Look for a clear centre line in the scene — a corridor, window or reflection — and line the camera up with it.';
  }
  return 'A small shift of viewpoint or a crop to the part that repeats could tighten the match.';
}

/**
 * Three or four short tips for a symmetry score. The first names the general band, the middle
 * tips are measured from this photograph (tone balance and the mirror line or weakest third),
 * and the closing reminder that symmetry is a choice, not a rule, is always last.
 */
export function buildSymmetryTips(result) {
  const {
    total = 0,
    structure = 0,
    tone = 0,
    detail = 1,
    meanLeft,
    meanRight,
    bands = [],
    axisShift = null,
  } = result;
  const toneDiff = Number.isFinite(result.toneDiff)
    ? result.toneDiff
    : (1 - clamp(finite(tone), 0, 1)) * 0.5;
  const tonePoints = Number.isFinite(result.tonePoints)
    ? result.tonePoints
    : TONE_POINTS * clamp(finite(tone), 0, 1);

  const tips = [];

  // General principle for this band of scores.
  if (total >= 85) {
    tips.push('The left and right halves mirror each other closely — a strong symmetrical frame.');
  } else if (total >= 70) {
    tips.push('The halves echo each other well, with differences that keep the frame from feeling mechanical.');
  } else if (total >= 50) {
    tips.push('The left and right halves echo each other in part, which can read as loose symmetry.');
  } else {
    let line = 'The two halves are clearly different, which can give an asymmetric frame direction and energy.';
    if (total >= 40) {
      line += ' Loose symmetry is often enough: reflections, shadows and real scenes rarely match exactly.';
    }
    tips.push(line);
  }

  if (detail < 0.03) {
    tips.push('There is little light or dark detail to mirror; symmetry is easiest to see when shapes cross the centre.');
    if (tonePoints < TONE_POINTS - 3) {
      tips.push(toneTip({ toneDiff, tonePoints, meanLeft, meanRight }));
    }
    tips.push(heuristic);
    return tips.slice(0, 4);
  }

  // Individual tips measured from this photograph: tone balance first, then the mirror line.
  tips.push(toneTip({ toneDiff, tonePoints, meanLeft, meanRight }));
  tips.push(locationTip({ structure, axisShift, bands }));
  tips.push(heuristic);
  return tips.slice(0, 4);
}

/** The breakdown rows: label, points text and a plain-language reason. */
export function symmetryBreakdown(result) {
  return [
    {
      part: 'Mirror shapes',
      points: `${result.structurePoints.toFixed(1)} / ${STRUCTURE_POINTS}`,
      reason: `With the right half flipped, light and dark areas line up at ${result.structure.toFixed(2)} out of 1.`,
    },
    {
      part: 'Tone balance',
      points: `${result.tonePoints.toFixed(1)} / ${TONE_POINTS}`,
      reason: `The halves differ by ${(result.toneDiff * 100).toFixed(1)}% in average brightness and colour (0% is identical).`,
    },
  ];
}

/** Short text for the measurement line. */
export function symmetryMeasurement(result) {
  return (
    `Vertical centre axis. Mirror match: ${result.structure.toFixed(2)} out of 1. ` +
    `Average colour difference between halves: ${(result.toneDiff * 100).toFixed(1)}%.`
  );
}

const BAND_NAMES = ['top', 'middle', 'bottom'];

/** The mirror-shape score from luminance sums, using the same flat and correlation rules. */
function structureFromSums(count, sumLeft, sumRight, sumLeft2, sumRight2, sumProduct) {
  if (count < 1) return 0;
  const meanLeft = sumLeft / count;
  const meanRight = sumRight / count;
  const varLeft = Math.max(0, sumLeft2 / count - meanLeft * meanLeft);
  const varRight = Math.max(0, sumRight2 / count - meanRight * meanRight);
  const epsilon = 1e-8;
  if (varLeft <= epsilon && varRight <= epsilon) {
    // Both halves are flat: equal tones mirror perfectly, opposite tones do not.
    return clamp(1 - Math.abs(meanLeft - meanRight) / 0.35, 0, 1);
  }
  if (varLeft <= epsilon || varRight <= epsilon) return 0;
  const covariance = sumProduct / count - meanLeft * meanRight;
  return clamp(covariance / Math.sqrt(varLeft * varRight), 0, 1);
}

/**
 * Mirror-shape score with the axis moved `offsetColumns` columns (+ right, - left). The
 * comparison uses the widest equal span on both sides of the shifted axis, which is the same as
 * cropping twice the shift off the opposite edge and re-checking.
 */
function structureForShift(lumaData, width, height, offsetColumns) {
  const axis = (width - 1) / 2 + offsetColumns;
  const leftCount = Math.ceil(axis);
  const rightCount = width - 1 - Math.floor(axis);
  const span = Math.min(leftCount, rightCount);
  if (span < 1) return null;
  const startLeft = Math.ceil(axis) - span;
  const reflected = width - 1 + 2 * offsetColumns; // 2 * axis, always an integer
  let count = 0;
  let sumLeft = 0;
  let sumRight = 0;
  let sumLeft2 = 0;
  let sumRight2 = 0;
  let sumProduct = 0;
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let i = 0; i < span; i += 1) {
      const lumL = lumaData[row + startLeft + i];
      const lumR = lumaData[row + reflected - (startLeft + i)];
      count += 1;
      sumLeft += lumL;
      sumRight += lumR;
      sumLeft2 += lumL * lumL;
      sumRight2 += lumR * lumR;
      sumProduct += lumL * lumR;
    }
  }
  return structureFromSums(count, sumLeft, sumRight, sumLeft2, sumRight2, sumProduct);
}

/**
 * Look for a mirror axis shifted a little left or right of centre. A shift only counts if it is
 * at least 2% of the width, improves the mirror-shape score by at least 0.05, and the shifted
 * match itself reaches 0.3, so noise is not reported as an axis.
 */
function findAxisShift(lumaData, width, height, baseStructure) {
  const minColumns = Math.max(1, Math.ceil(width * 0.02 - 1e-9));
  const maxColumns = Math.floor(width * 0.08 + 1e-9);
  if (minColumns > maxColumns) return null;
  let best = null;
  for (let columns = minColumns; columns <= maxColumns; columns += 1) {
    for (const sign of [1, -1]) {
      const offset = columns * sign;
      const shifted = structureForShift(lumaData, width, height, offset);
      if (shifted === null) continue;
      if (!best || shifted > best.structure + 1e-9) {
        best = { columns: offset, shift: offset / width, structure: shifted };
      }
    }
  }
  if (!best) return null;
  const improvement = best.structure - baseStructure;
  if (best.structure < 0.3 || improvement < 0.05) return null;
  return { ...best, improvement };
}

/**
 * Analyse a small RGBA image for left/right mirror symmetry around the vertical centre line.
 * Odd widths ignore the middle column. Also measures average brightness per half, the mirror
 * match in the top, middle and bottom thirds, and whether a slightly shifted axis fits better.
 * Returns null if there are fewer than two columns.
 * @param {{ data: ArrayLike<number>, width: number, height: number }} imageData
 */
export function analyseSymmetry(imageData) {
  const data = imageData?.data;
  const width = Math.floor(finite(imageData?.width));
  const height = Math.floor(finite(imageData?.height));
  const half = Math.floor(width / 2);
  if (!data || half < 1 || height < 1 || data.length < width * height * 4) return null;

  // Luminance for every pixel once; the shifted-axis search reads it repeatedly.
  const lumaData = new Float64Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const i = (row + x) * 4;
      lumaData[row + x] = luma(finite(data[i]), finite(data[i + 1]), finite(data[i + 2]));
    }
  }

  let count = 0;
  let sumLeft = 0;
  let sumRight = 0;
  let sumLeft2 = 0;
  let sumRight2 = 0;
  let sumProduct = 0;
  let leftR = 0;
  let leftG = 0;
  let leftB = 0;
  let rightR = 0;
  let rightG = 0;
  let rightB = 0;

  // The horizontal thirds, for the measured "weakest third" tip.
  const bandEnds = [Math.floor(height / 3), Math.floor((2 * height) / 3)];
  const bandStats = BAND_NAMES.map((name) => ({
    name,
    count: 0,
    sumLeft: 0,
    sumRight: 0,
    sumLeft2: 0,
    sumRight2: 0,
    sumProduct: 0,
  }));

  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    const band = y < bandEnds[0] ? bandStats[0] : y < bandEnds[1] ? bandStats[1] : bandStats[2];
    for (let x = 0; x < half; x += 1) {
      const li = (row + x) * 4;
      const ri = (row + width - 1 - x) * 4;
      const rL = finite(data[li]);
      const gL = finite(data[li + 1]);
      const bL = finite(data[li + 2]);
      const rR = finite(data[ri]);
      const gR = finite(data[ri + 1]);
      const bR = finite(data[ri + 2]);
      const lumL = lumaData[row + x];
      const lumR = lumaData[row + width - 1 - x];

      count += 1;
      sumLeft += lumL;
      sumRight += lumR;
      sumLeft2 += lumL * lumL;
      sumRight2 += lumR * lumR;
      sumProduct += lumL * lumR;
      leftR += rL;
      leftG += gL;
      leftB += bL;
      rightR += rR;
      rightG += gR;
      rightB += bR;

      band.count += 1;
      band.sumLeft += lumL;
      band.sumRight += lumR;
      band.sumLeft2 += lumL * lumL;
      band.sumRight2 += lumR * lumR;
      band.sumProduct += lumL * lumR;
    }
  }

  const meanLeft = sumLeft / count;
  const meanRight = sumRight / count;
  const varLeft = Math.max(0, sumLeft2 / count - meanLeft * meanLeft);
  const varRight = Math.max(0, sumRight2 / count - meanRight * meanRight);
  const structure = structureFromSums(count, sumLeft, sumRight, sumLeft2, sumRight2, sumProduct);
  const bands = bandStats
    .filter((band) => band.count > 0)
    .map((band) => ({
      name: band.name,
      structure: structureFromSums(
        band.count,
        band.sumLeft,
        band.sumRight,
        band.sumLeft2,
        band.sumRight2,
        band.sumProduct,
      ),
    }));

  const meanColour = (r, g, b) => [r / count / 255, g / count / 255, b / count / 255];
  const colourLeft = meanColour(leftR, leftG, leftB);
  const colourRight = meanColour(rightR, rightG, rightB);
  const toneDiff =
    (Math.abs(colourLeft[0] - colourRight[0]) +
      Math.abs(colourLeft[1] - colourRight[1]) +
      Math.abs(colourLeft[2] - colourRight[2])) /
    3;
  const tone = clamp(1 - toneDiff / 0.5, 0, 1);

  const structurePoints = STRUCTURE_POINTS * structure;
  const tonePoints = TONE_POINTS * tone;
  const total = Math.round(clamp(structurePoints + tonePoints, 0, 100));
  const detail = Math.sqrt((varLeft + varRight) / 2);
  const axisShift = findAxisShift(lumaData, width, height, structure);

  const result = {
    total,
    structure,
    tone,
    toneDiff,
    detail,
    structurePoints,
    tonePoints,
    band: symmetryBand(total),
    meanLeft,
    meanRight,
    bands,
    axisShift,
  };
  result.breakdown = symmetryBreakdown(result);
  result.tips = buildSymmetryTips(result);
  result.measurement = symmetryMeasurement(result);
  return result;
}
