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

/** Warm, honest start for the first individual suggestion, chosen by the score band. */
function suggestionOpener(total) {
  if (total >= 85) return "It's a very strong start, but you could still";
  if (total >= 70) return "It's a good start, but you could";
  if (total >= 50) return "It's a promising start, but you could";
  return "It's a tricky picture to balance, but you could";
}

function brightnessWords(gap) {
  const value = Math.abs(finite(gap));
  if (value < 0.06) return 'a little';
  if (value < 0.15) return 'clearly';
  return 'much';
}

/**
 * Measured tone advice in plain words: which half is brighter, or whether the halves differ in
 * colour instead. Returns the text and whether it used the band-based opener, so the next
 * suggestion can say "You could also ...".
 */
function toneTip({ tonePoints, meanLeft, meanRight }, total) {
  const points = clamp(finite(tonePoints, 0), 0, TONE_POINTS);
  const hasMeans = Number.isFinite(meanLeft) && Number.isFinite(meanRight);

  if (points >= TONE_POINTS - 3) {
    if (hasMeans) {
      return {
        text: 'The light already feels balanced: the two halves are about as bright and as rich in colour as each other, which helps the mirror read clearly.',
        openerUsed: false,
      };
    }
    return {
      text: 'The overall light already feels well balanced between the two halves.',
      openerUsed: false,
    };
  }

  const opener = suggestionOpener(total);
  if (hasMeans) {
    if (Math.abs(meanLeft - meanRight) < 0.02) {
      return {
        text: `${opener} match the colour on both sides: the two halves are about as bright as each other but differ in colour, which makes the mirror feel uneven. Adjusting the colour or white balance on one side while editing would bring them together.`,
        openerUsed: true,
      };
    }
    const leftBrighter = meanLeft > meanRight;
    const brighter = leftBrighter ? 'left' : 'right';
    const darker = leftBrighter ? 'right' : 'left';
    const degree = brightnessWords(meanLeft - meanRight);
    return {
      text: `${opener} even out the light: the ${brighter} half is ${degree} brighter than the ${darker} half. Darkening the brighter side or brightening the darker side while editing — or shading one side when you take the picture — would bring them closer.`,
      openerUsed: true,
    };
  }
  return {
    text: `${opener} even out the light and colour across the centre line: one half is brighter or differently coloured than the other, and matching them would let the mirror read more clearly.`,
    openerUsed: true,
  };
}

/**
 * Measured shape advice in plain words: a better mirror line if one exists, otherwise the
 * weakest third, otherwise whether the mirror is even from top to bottom.
 */
function locationTip({ structure, axisShift, bands }, canAlso) {
  const lead = (action) =>
    canAlso
      ? `You could also ${action}`
      : `To make the mirror even stronger, you could ${action}`;

  if (
    axisShift &&
    Number.isFinite(axisShift.shift) &&
    axisShift.shift !== 0 &&
    Number.isFinite(axisShift.structure)
  ) {
    const shift = Math.abs(axisShift.shift);
    const toRight = axisShift.shift > 0;
    const shiftWords = shift < 0.035 ? 'a tiny bit' : shift < 0.06 ? 'a little' : 'a fair bit';
    const cropPct = shift * 200;
    const strip = cropPct < 7 ? 'a small sliver' : cropPct < 11 ? 'a strip' : 'a wider strip';
    const cropSide = toRight ? 'left' : 'right';
    const axisSide = toRight ? 'right' : 'left';
    return lead(
      `crop ${strip} off the ${cropSide} edge to centre the mirror line: it sits ${shiftWords} to the ${axisSide} of centre, and moving it to the middle would let the two halves line up better.`,
    );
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
    if (strongest.structure - weakest.structure >= 0.15) {
      return lead(
        `recompose the ${weakest.name} third or crop toward the ${strongest.name} third: the mirror works well in the ${strongest.name} third of the picture and least in the ${weakest.name} third.`,
      );
    }
    if (structure >= 0.85) {
      return 'The mirror also holds up all the way from top to bottom — every third of the picture echoes across the centre, so the symmetry runs through the whole frame rather than resting on one feature.';
    }
    if (structure < 0.5) {
      return 'The mirror is faint all the way from top to bottom — no single part is the weak spot, the whole scene differs across the centre line. A clearer centre line in the scene, like a corridor, window or reflection, would help most.';
    }
    return 'The mirror is fairly even from top to bottom, so no single part is the weak spot. Cropping to the part that repeats best could make it feel tighter.';
  }

  if (structure < 0.55) {
    return canAlso
      ? 'You could also look for a clearer centre line in the scene — a corridor, window or reflection — and line the camera up with it.'
      : 'Look for a clear centre line in the scene — a corridor, window or reflection — and line the camera up with it.';
  }
  return canAlso
    ? 'You could also try a small shift of viewpoint, or a crop to the part that repeats best, to tighten the match.'
    : 'A small shift of viewpoint or a crop to the part that repeats best could tighten the match.';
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
      tips.push(toneTip({ tonePoints, meanLeft, meanRight }, total).text);
    }
    tips.push(heuristic);
    return tips.slice(0, 4);
  }

  // Individual tips measured from this photograph, in plain words: tone balance first, then
  // the mirror line. The band line above and the closing reminder stay general.
  const toneAdvice = toneTip({ tonePoints, meanLeft, meanRight }, total);
  tips.push(toneAdvice.text);
  tips.push(locationTip({ structure, axisShift, bands }, toneAdvice.openerUsed));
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
