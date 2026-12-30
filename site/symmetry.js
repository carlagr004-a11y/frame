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

/**
 * Short advice for a symmetry score. Always ends with the reminder that symmetry is a choice, not
 * a rule. Kept to three or four sentences.
 */
export function buildSymmetryTips(result) {
  const { total, structure, tone, detail } = result;
  const tips = [];
  const heuristic = 'Symmetry is one compositional choice, not a rule. Off-centre and asymmetric photographs can be strong too.';

  if (total >= 85) {
    tips.push('The left and right halves mirror each other closely — a strong symmetrical frame.');
    if (detail < 0.03) {
      tips.push('There is little light or dark detail to mirror; symmetry is easiest to see when shapes cross the centre.');
    } else {
      tips.push('Keep the camera square to the centre line; a small sideways step or tilt breaks the mirror.');
    }
  } else if (total >= 70) {
    tips.push('The halves echo each other well, with differences that keep the frame from feeling mechanical.');
    if (structure < 0.7) {
      tips.push('Line the camera up more exactly with the centre of the scene to strengthen the mirror.');
    } else if (tone < 0.65) {
      tips.push('The shapes mirror well, but one half is brighter or differently coloured. Balancing the light would even out the tones.');
    } else {
      tips.push('Check that the main centre line sits in the middle of the frame; small shifts weaken the symmetry.');
    }
  } else if (total >= 50) {
    tips.push('The left and right halves echo each other in part, which can read as loose symmetry.');
    if (tone < 0.5 && structure >= 0.55) {
      tips.push('The shapes echo each other, but one side is brighter or differently coloured. Try balancing the light or cropping to even out the tones.');
    } else if (structure < 0.55) {
      tips.push('Look for a clear centre line in the scene — a corridor, window or reflection — and line the camera up with it.');
    } else {
      tips.push('A small shift of viewpoint or a crop to the part that repeats could tighten the match.');
    }
  } else {
    tips.push('The two halves are clearly different, which can give an asymmetric frame direction and energy.');
    if (structure < 0.45 && tone < 0.65) {
      tips.push('If symmetry was intended, look for a clear centre line in the scene — a corridor, window or reflection — and line the camera up with it.');
    } else if (structure < 0.55) {
      tips.push('The overall light is fairly balanced, but the shapes do not mirror closely. Move to the centre of the scene or crop to the part that repeats.');
    } else {
      tips.push('The shapes echo each other, but one side is brighter or differently coloured. Try balancing the light or cropping to even out the tones.');
    }
    if (total >= 40) {
      tips.push('Loose symmetry is often enough: reflections, shadows and real scenes rarely match exactly.');
    }
  }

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

/**
 * Analyse a small RGBA image for left/right mirror symmetry around the vertical centre line.
 * Odd widths ignore the middle column. Returns null if there are fewer than two columns.
 * @param {{ data: ArrayLike<number>, width: number, height: number }} imageData
 */
export function analyseSymmetry(imageData) {
  const data = imageData?.data;
  const width = Math.floor(finite(imageData?.width));
  const height = Math.floor(finite(imageData?.height));
  const half = Math.floor(width / 2);
  if (!data || half < 1 || height < 1 || data.length < width * height * 4) return null;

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

  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < half; x += 1) {
      const li = (row + x) * 4;
      const ri = (row + width - 1 - x) * 4;
      const rL = finite(data[li]);
      const gL = finite(data[li + 1]);
      const bL = finite(data[li + 2]);
      const rR = finite(data[ri]);
      const gR = finite(data[ri + 1]);
      const bR = finite(data[ri + 2]);
      const lumL = luma(rL, gL, bL);
      const lumR = luma(rR, gR, bR);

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
    }
  }

  const meanLeft = sumLeft / count;
  const meanRight = sumRight / count;
  const varLeft = Math.max(0, sumLeft2 / count - meanLeft * meanLeft);
  const varRight = Math.max(0, sumRight2 / count - meanRight * meanRight);
  const epsilon = 1e-8;

  let structure;
  if (varLeft <= epsilon && varRight <= epsilon) {
    // Both halves are flat: equal tones mirror perfectly, opposite tones do not.
    structure = clamp(1 - Math.abs(meanLeft - meanRight) / 0.35, 0, 1);
  } else if (varLeft <= epsilon || varRight <= epsilon) {
    structure = 0;
  } else {
    const covariance = sumProduct / count - meanLeft * meanRight;
    structure = clamp(covariance / Math.sqrt(varLeft * varRight), 0, 1);
  }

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

  const result = {
    total,
    structure,
    tone,
    toneDiff,
    detail,
    structurePoints,
    tonePoints,
    band: symmetryBand(total),
  };
  result.breakdown = symmetryBreakdown(result);
  result.tips = buildSymmetryTips(result);
  result.measurement = symmetryMeasurement(result);
  return result;
}
