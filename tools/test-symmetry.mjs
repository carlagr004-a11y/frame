// Checks the mirror-symmetry maths and text in site/symmetry.js with synthetic images.
// Run with:  node tools/test-symmetry.mjs

import assert from 'node:assert/strict';

import {
  STRUCTURE_POINTS,
  TONE_POINTS,
  analyseSymmetry,
  buildSymmetryTips,
  symmetryBand,
  symmetryBreakdown,
  symmetryMeasurement,
} from '../site/symmetry.js';

let checks = 0;
function check(name, fn) {
  fn();
  checks += 1;
  console.log(`ok ${checks} - ${name}`);
}

const close = (actual, expected, tolerance = 0.05) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected}, got ${actual}`,
  );
};

const CLOSING_TIP =
  'Symmetry is one compositional choice, not a rule. Off-centre and asymmetric photographs can be strong too.';

function makeImage(width, height, pixel) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixel(x, y);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { data, width, height };
}

/** Build an image whose right half is the mirror of its left half around the centre line. */
function mirroredFromHalf(width, height, leftPixel) {
  const half = Math.floor(width / 2);
  return makeImage(width, height, (x, y) => {
    if (x < half) return leftPixel(x, y);
    if (x >= width - half) return leftPixel(width - 1 - x, y);
    return [0, 0, 0]; // ignored middle column of an odd-width image
  });
}

function flipHorizontally(image) {
  const { data, width, height } = image;
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const from = (y * width + x) * 4;
      const to = (y * width + (width - 1 - x)) * 4;
      out[to] = data[from];
      out[to + 1] = data[from + 1];
      out[to + 2] = data[from + 2];
      out[to + 3] = data[from + 3];
    }
  }
  return { data: out, width, height };
}

function pattern(x, y) {
  const v = (x * 37 + y * 19) % 256;
  return [v, 255 - v, (v * 2) % 256];
}

check('an exact mirror scores 100 with full mirror shapes and tone balance', () => {
  const result = analyseSymmetry(mirroredFromHalf(16, 12, pattern));
  assert.ok(result);
  close(result.structure, 1, 1e-9);
  close(result.tone, 1, 1e-9);
  close(result.toneDiff, 0, 1e-9);
  assert.equal(result.total, 100);
  assert.match(result.band, /Strong mirror symmetry/);
  assert.ok(result.structurePoints <= STRUCTURE_POINTS && result.structurePoints > 69.999);
  assert.ok(result.tonePoints <= TONE_POINTS && result.tonePoints > 29.999);
});

check('odd widths ignore the middle column', () => {
  const base = mirroredFromHalf(15, 10, pattern);
  const normal = analyseSymmetry(base);
  const middleChanged = {
    ...base,
    data: Uint8ClampedArray.from(base.data),
  };
  for (let y = 0; y < 10; y += 1) {
    const i = (y * 15 + 7) * 4;
    middleChanged.data[i] = 255;
    middleChanged.data[i + 1] = 255;
    middleChanged.data[i + 2] = 255;
  }
  const changed = analyseSymmetry(middleChanged);
  assert.equal(normal.total, 100);
  assert.equal(changed.total, 100);
  close(changed.structure, 1, 1e-9);
  close(changed.toneDiff, 0, 1e-9);
});

check('a brighter copy of the same mirror keeps mirror shapes but loses tone points', () => {
  const image = mirroredFromHalf(16, 8, (x, y) => {
    const v = 30 + ((x + y) % 3) * 30;
    return [v, v, v];
  });
  // Shift the whole right half brighter by 150 levels without clipping.
  for (let y = 0; y < 8; y += 1) {
    for (let x = 8; x < 16; x += 1) {
      const i = (y * 16 + x) * 4;
      image.data[i] += 150;
      image.data[i + 1] += 150;
      image.data[i + 2] += 150;
    }
  }
  const result = analyseSymmetry(image);
  close(result.structure, 1, 1e-9);
  close(result.tone, 0, 1e-9);
  assert.equal(result.total, 70);
  assert.match(result.band, /Clear mirror symmetry/);
  assert.equal(result.breakdown[0].points, '70.0 / 70');
  assert.equal(result.breakdown[1].points, '0.0 / 30');
  assert.match(result.breakdown[1].reason, /58\.8%/);
  assert.equal(result.tips.length, 4);
  assert.match(
    result.tips[1],
    /^It's a good start, but you could even out the light: the right half is much brighter than the left half\./,
  );
  assert.match(result.tips[1], /Darkening the brighter side or brightening the darker side/);
  assert.match(result.tips[2], /holds up all the way from top to bottom/);
  assert.match(result.measurement, /Mirror match: 1\.00 out of 1/);
  assert.match(result.measurement, /58\.8%/);
});

check('mirrored gradients that run the opposite way score 0 for shapes and stay asymmetric', () => {
  // Each half brightens left to right, so mirrored pairs are dark against bright: negative corr.
  const image = makeImage(16, 8, (x, y) => {
    const halfX = x < 8 ? x : x - 8;
    const v = 30 + halfX * 28;
    return [v, v, v];
  });
  const result = analyseSymmetry(image);
  assert.equal(result.structure, 0);
  close(result.toneDiff, 0, 1e-9);
  close(result.tone, 1, 1e-9);
  assert.equal(result.total, 30);
  assert.match(result.band, /asymmetric composition/);
  assert.equal(result.breakdown[0].points, '0.0 / 70');
  assert.equal(result.breakdown[1].points, '30.0 / 30');
  assert.equal(result.tips.length, 4);
  assert.match(result.tips[1], /light already feels balanced/);
  assert.match(result.tips[2], /mirror is faint all the way from top to bottom/);
  assert.match(result.tips[2], /whole scene differs across the centre line/);
  assert.equal(result.tips.at(-1), CLOSING_TIP);
});

check('both halves flat and equal tones score 100 and mention the missing detail', () => {
  const result = analyseSymmetry(makeImage(8, 4, () => [128, 128, 128]));
  close(result.structure, 1, 1e-9);
  close(result.tone, 1, 1e-9);
  assert.equal(result.detail, 0);
  assert.equal(result.total, 100);
  assert.equal(result.tips.length, 3);
  assert.match(result.tips[1], /little light or dark detail/);
  assert.equal(result.tips.at(-1), CLOSING_TIP);
});

check('flat halves of opposite tone score 0', () => {
  const result = analyseSymmetry(
    makeImage(8, 4, (x) => (x < 4 ? [0, 0, 0] : [255, 255, 255])),
  );
  assert.equal(result.structure, 0);
  assert.equal(result.tone, 0);
  assert.equal(result.total, 0);
  assert.match(result.band, /asymmetric composition/);
  assert.equal(result.breakdown[0].points, '0.0 / 70');
  assert.equal(result.breakdown[1].points, '0.0 / 30');
});

check('one flat half and one textured half can balance tone but not shapes', () => {
  const image = makeImage(8, 4, (x) => {
    if (x < 4) return [128, 128, 128];
    return x % 2 === 0 ? [0, 0, 0] : [255, 255, 255];
  });
  const result = analyseSymmetry(image);
  assert.equal(result.structure, 0);
  assert.ok(result.tone > 0.99);
  assert.equal(result.total, 30);
  assert.match(result.band, /asymmetric composition/);
  assert.match(result.tips[1], /light already feels balanced/);
  assert.match(result.tips[2], /mirror is faint all the way from top to bottom/);
});

check('every random test image gives a finite score between 0 and 100', () => {
  let seed = 20261229;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return (seed >>> 8) % 256;
  };
  for (let n = 0; n < 6; n += 1) {
    const width = 3 + (n % 4) * 2;
    const height = 2 + (n % 3) * 3;
    const image = makeImage(width, height, () => [next(), next(), next()]);
    const result = analyseSymmetry(image);
    assert.ok(Number.isInteger(result.total));
    assert.ok(result.total >= 0 && result.total <= 100);
    assert.ok(result.structure >= 0 && result.structure <= 1);
    assert.ok(result.tone >= 0 && result.tone <= 1);
    assert.ok(Number.isFinite(result.detail));
    assert.ok(result.detail >= 0);
    assert.ok(result.bands.length >= 1 && result.bands.length <= 3);
    assert.ok(result.bands.every((band) => band.structure >= 0 && band.structure <= 1));
    assert.ok(result.meanLeft >= 0 && result.meanLeft <= 1);
    assert.ok(result.meanRight >= 0 && result.meanRight <= 1);
    assert.ok(
      result.axisShift === null ||
        (Math.abs(result.axisShift.shift) >= 0.02 &&
          result.axisShift.shift <= 0.08 &&
          result.axisShift.shift >= -0.08 &&
          result.axisShift.structure >= 0.3 &&
          result.axisShift.improvement >= 0.05),
    );
  }
});

check('flipping an image left to right does not change its score', () => {
  let seed = 4711;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return (seed >>> 8) % 256;
  };
  const image = makeImage(12, 5, () => [next(), next(), next()]);
  const original = analyseSymmetry(image);
  const flipped = analyseSymmetry(flipHorizontally(image));
  assert.equal(flipped.total, original.total);
  close(flipped.structure, original.structure, 1e-9);
  close(flipped.toneDiff, original.toneDiff, 1e-9);
  close(flipped.meanLeft, original.meanRight, 1e-9);
  close(flipped.meanRight, original.meanLeft, 1e-9);
});

check('invalid input returns null', () => {
  const bad = [
    undefined,
    null,
    {},
    { width: 4, height: 4 },
    { data: new Uint8ClampedArray(0), width: 4, height: 4 },
    { data: new Uint8ClampedArray(16), width: 1, height: 2 },
    { data: new Uint8ClampedArray(16), width: 0, height: 2 },
    { data: new Uint8ClampedArray(16), width: 2, height: 0 },
    { data: new Uint8ClampedArray(16), width: NaN, height: 2 },
    { data: new Uint8ClampedArray(15), width: 2, height: 2 },
  ];
  for (const image of bad) {
    assert.equal(analyseSymmetry(image), null);
  }
});

check('bands change at 85, 70 and 50', () => {
  assert.match(symmetryBand(100), /Strong/);
  assert.match(symmetryBand(85), /Strong/);
  assert.match(symmetryBand(84), /Clear/);
  assert.match(symmetryBand(70), /Clear/);
  assert.match(symmetryBand(69), /Loose/);
  assert.match(symmetryBand(50), /Loose/);
  assert.match(symmetryBand(49), /asymmetric/);
  assert.match(symmetryBand(0), /asymmetric/);
});

check('breakdown rows and measurement sentence carry the numbers', () => {
  const result = analyseSymmetry(mirroredFromHalf(16, 12, pattern));
  const rows = symmetryBreakdown(result);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((row) => row.part), ['Mirror shapes', 'Tone balance']);
  assert.equal(rows[0].points, '70.0 / 70');
  assert.match(rows[0].reason, /line up at 1\.00 out of 1/);
  assert.equal(rows[1].points, '30.0 / 30');
  assert.match(rows[1].reason, /differ by 0\.0%/);
  const sentence = symmetryMeasurement(result);
  assert.match(sentence, /^Vertical centre axis\./);
  assert.match(sentence, /Mirror match: 1\.00 out of 1\./);
  assert.match(sentence, /Average colour difference between halves: 0\.0%\./);
});

check('tips stay between three and four lines, end with the reminder and never scold', () => {
  const cases = [
    { total: 95, structure: 0.98, tone: 0.88, detail: 0.2 },
    { total: 100, structure: 1, tone: 1, detail: 0.0 },
    { total: 75, structure: 0.62, tone: 0.95, detail: 0.2 },
    { total: 75, structure: 0.95, tone: 0.2, detail: 0.2 },
    { total: 75, structure: 0.8, tone: 0.8, detail: 0.2 },
    { total: 60, structure: 0.4, tone: 0.9, detail: 0.2 },
    { total: 60, structure: 0.6, tone: 0.3, detail: 0.2 },
    { total: 60, structure: 0.8, tone: 0.7, detail: 0.2 },
    { total: 30, structure: 0.2, tone: 0.2, detail: 0.2 },
    { total: 45, structure: 0.4, tone: 0.9, detail: 0.2 },
    { total: 45, structure: 0.8, tone: 0.1, detail: 0.2 },
  ];
  for (const sample of cases) {
    const tips = buildSymmetryTips(sample);
    assert.ok(tips.length >= 3 && tips.length <= 4, `got ${tips.length} tips at ${sample.total}`);
    assert.equal(tips.at(-1), CLOSING_TIP);
    assert.ok(tips.every((tip) => !/you must/i.test(tip)));
    assert.equal(new Set(tips).size, tips.length);
  }
  assert.match(buildSymmetryTips(cases[2])[1], /light already feels (well )?balanced/);
  assert.match(
    buildSymmetryTips(cases[3])[1],
    /^It's a good start, but you could even out the light and colour across the centre line/,
  );
  assert.match(buildSymmetryTips(cases[3])[1], /brighter or differently coloured/);
  assert.match(buildSymmetryTips(cases[5])[2], /Look for a clear centre line/);
  assert.match(buildSymmetryTips(cases[9])[0], /Loose symmetry is often enough/);
  assert.match(buildSymmetryTips(cases[9])[1], /light already feels (well )?balanced/);
});

check('similar brightness but different colour is named in the tone tip', () => {
  const image = makeImage(8, 4, (x) => (x < 4 ? [255, 0, 0] : [0, 76, 0]));
  const result = analyseSymmetry(image);
  assert.equal(result.tips.length, 4);
  assert.match(result.tips[1], /little light or dark detail/);
  assert.match(
    result.tips[2],
    /^It's a good start, but you could match the colour on both sides: the two halves are about as bright as each other but differ in colour/,
  );
  assert.match(result.tips[2], /Adjusting the colour or white balance on one side while editing/);
  assert.equal(result.tips.at(-1), CLOSING_TIP);
});

check('the top, middle and bottom thirds are measured separately', () => {
  const image = makeImage(16, 12, (x, y) => {
    if (y < 8) {
      const mirroredX = x < 8 ? x : 15 - x;
      return pattern(mirroredX, y);
    }
    const v = (x * 97 + y * 53) % 256;
    return [v, (v * 3) % 256, 255 - v];
  });
  const result = analyseSymmetry(image);
  assert.deepEqual(result.bands.map((band) => band.name), ['top', 'middle', 'bottom']);
  close(result.bands[0].structure, 1, 1e-9);
  close(result.bands[1].structure, 1, 1e-9);
  assert.ok(result.bands[2].structure < result.bands[0].structure - 0.15);
  assert.equal(result.axisShift, null);
  assert.match(result.tips[2], /recompose the bottom third or crop toward the top third/);
  assert.match(result.tips[2], /works well in the top third of the picture and least in the bottom third/);
});

check('a shifted mirror line is found, described and flips with the photograph', () => {
  const image = makeImage(64, 12, (x, y) => {
    if (x < 8) {
      const v = 40 + ((x * 29 + y * 11) % 60);
      return [v, v, v];
    }
    const mirroredX = 71 - x; // mirror about column boundary 35.5
    const base = Math.min(x, mirroredX);
    const v = 30 + (((base - 8) * 23 + y * 41) % 200);
    return [v, 255 - v, (v * 2) % 256];
  });
  const result = analyseSymmetry(image);
  assert.ok(result.axisShift);
  assert.equal(result.axisShift.columns, 4);
  close(result.axisShift.shift, 4 / 64, 1e-9);
  close(result.axisShift.structure, 1, 1e-9);
  assert.ok(result.axisShift.improvement >= 0.05);
  assert.match(result.tips[2], /crop a wider strip off the left edge to centre the mirror line/);
  assert.match(result.tips[2], /sits a fair bit to the right of centre/);
  assert.match(result.tips[2], /let the two halves line up better/);

  const flipped = analyseSymmetry(flipHorizontally(image));
  assert.ok(flipped.axisShift);
  assert.equal(flipped.axisShift.columns, -4);
  assert.match(flipped.tips[2], /crop a wider strip off the right edge to centre the mirror line/);
  assert.match(flipped.tips[2], /sits a fair bit to the left of centre/);
});

check('tips change at the same band thresholds as the label', () => {
  const strong = buildSymmetryTips({ total: 85, structure: 0.95, tone: 0.9, detail: 0.2 });
  const clear = buildSymmetryTips({ total: 70, structure: 0.9, tone: 0.5, detail: 0.2 });
  const loose = buildSymmetryTips({ total: 69, structure: 0.9, tone: 0.4, detail: 0.2 });
  const asymmetric = buildSymmetryTips({ total: 49, structure: 0.5, tone: 0.5, detail: 0.2 });
  assert.match(strong[0], /mirror each other closely/);
  assert.match(clear[0], /echo each other well/);
  assert.match(loose[0], /echo each other in part/);
  assert.match(asymmetric[0], /clearly different/);
});

check('the first individual suggestion uses a warm opener chosen by the score band', () => {
  const sample = (total) => buildSymmetryTips({ total, structure: 0.9, tone: 0.4, detail: 0.2 });
  assert.match(sample(85)[1], /^It's a very strong start, but you could still even out the light and colour/);
  assert.match(sample(84)[1], /^It's a good start, but you could even out the light and colour/);
  assert.match(sample(69)[1], /^It's a promising start, but you could even out the light and colour/);
  assert.match(sample(49)[1], /^It's a tricky picture to balance, but you could even out the light and colour/);
  assert.match(sample(85)[2], /^You could also try a small shift of viewpoint/);
});

check('balanced light with a shifted mirror line suggests the crop directly', () => {
  const tips = buildSymmetryTips({
    total: 85,
    structure: 0.9,
    tone: 1,
    detail: 0.2,
    meanLeft: 0.5,
    meanRight: 0.5,
    axisShift: { columns: 2, shift: 0.03, structure: 0.95 },
  });
  assert.match(tips[1], /^The light already feels balanced/);
  assert.match(
    tips[2],
    /^To make the mirror even stronger, you could crop a small sliver off the left edge to centre the mirror line: it sits a tiny bit to the right of centre/,
  );
});

check('the crop suggestion scales its plain wording with the size of the shift', () => {
  const strip = buildSymmetryTips({
    total: 80,
    structure: 0.9,
    tone: 1,
    detail: 0.2,
    axisShift: { columns: 3, shift: 0.04, structure: 0.95 },
  });
  assert.match(strip[2], /crop a strip off the left edge/);
  assert.match(strip[2], /sits a little to the right of centre/);
  const wider = buildSymmetryTips({
    total: 80,
    structure: 0.9,
    tone: 1,
    detail: 0.2,
    axisShift: { columns: 4, shift: 0.065, structure: 0.95 },
  });
  assert.match(wider[2], /crop a wider strip off the left edge/);
  assert.match(wider[2], /sits a fair bit to the right of centre/);
});

check('tips stay plain: no digits, percentages or measurement words', () => {
  const samples = [
    { total: 95, structure: 0.98, tone: 0.88, detail: 0.2 },
    { total: 100, structure: 1, tone: 1, detail: 0.0 },
    { total: 75, structure: 0.62, tone: 0.95, detail: 0.2 },
    { total: 75, structure: 0.95, tone: 0.2, detail: 0.2 },
    { total: 60, structure: 0.4, tone: 0.9, detail: 0.2 },
    { total: 45, structure: 0.8, tone: 0.1, detail: 0.2 },
    {
      total: 90,
      structure: 1,
      tone: 0.857,
      detail: 0.2,
      tonePoints: 25.7,
      meanLeft: 0.24,
      meanRight: 0.82,
    },
    {
      total: 74,
      structure: 0.7,
      tone: 0.133,
      detail: 0.01,
      tonePoints: 4,
      meanLeft: 0.21,
      meanRight: 0.21,
    },
    {
      total: 60,
      structure: 0.5,
      tone: 0.85,
      detail: 0.2,
      tonePoints: 25.5,
      bands: [
        { name: 'top', structure: 1 },
        { name: 'middle', structure: 1 },
        { name: 'bottom', structure: 0.03 },
      ],
    },
    {
      total: 80,
      structure: 0.9,
      tone: 1,
      detail: 0.2,
      axisShift: { columns: 4, shift: 0.065, structure: 0.95 },
    },
  ];
  const images = [
    mirroredFromHalf(16, 8, pattern),
    makeImage(8, 4, () => [128, 128, 128]),
  ];
  // Brighter right half, colour-only halves, and flat white (low detail) through the real maths.
  const brighter = mirroredFromHalf(16, 8, (x, y) => [30 + ((x + y) % 3) * 30, 30 + ((x + y) % 3) * 30, 30 + ((x + y) % 3) * 30]);
  for (let y = 0; y < 8; y += 1) {
    for (let x = 8; x < 16; x += 1) {
      const i = (y * 16 + x) * 4;
      brighter.data[i] += 150;
      brighter.data[i + 1] += 150;
      brighter.data[i + 2] += 150;
    }
  }
  images.push(brighter, makeImage(8, 4, (x) => (x < 4 ? [255, 0, 0] : [0, 76, 0])));
  const allTips = [
    ...samples.flatMap((sample) => buildSymmetryTips(sample)),
    ...images.flatMap((image) => analyseSymmetry(image).tips),
  ];
  for (const tip of allTips) {
    assert.ok(!/\d/.test(tip), `unexpected number in: ${tip}`);
    assert.ok(!/%|tone points|mirror match|out of 1|confidence|you must|this is wrong/i.test(tip), `technical wording in: ${tip}`);
  }
});

console.log(`\n${checks} checks passed.`);
