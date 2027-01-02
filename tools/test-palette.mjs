// Checks the colour-palette maths, the six looks and the wording in site/palette.js with synthetic
// images. Run with:  node tools/test-palette.mjs

import assert from 'node:assert/strict';

import {
  LOOKS,
  ORIGINAL,
  PALETTE_REMINDER,
  analysePalette,
  applyLook,
  buildPaletteTips,
  colourName,
  contrastBand,
  lookInfo,
  lookName,
  paletteBreakdown,
  paletteLead,
  strengthBand,
  varietyBand,
  warmthBand,
} from '../site/palette.js';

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

function makeImage(width, height, pixel) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a = 255] = pixel(x, y);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = a;
    }
  }
  return { data, width, height };
}

// A neutral grey ramp from black to white.
const greyRamp = makeImage(16, 8, (x) => {
  const v = x * 17;
  return [v, v, v];
});

// One warm family of colour, rich and coherent: orange to red, strong light.
const warmRich = makeImage(16, 8, (x) => {
  const t = x / 15;
  return [220, 20 + t * 220, 10 + t * 50];
});

// Busy, saturated colours spread around the colour wheel.
const busyColours = makeImage(16, 8, (x, y) => {
  const palette = [
    [230, 30, 40],
    [40, 170, 70],
    [40, 80, 220],
    [240, 210, 30],
  ];
  return palette[(x + y) % 4];
});

// Muted, cool, fairly even light.
const mutedCool = makeImage(16, 8, (x) => {
  const v = 150 + (x % 3) * 12;
  return [v - 35, v - 10, v + 15];
});

// A portrait-like image with warm tones (skin-like pixels) above a dark background.
const skinPortrait = makeImage(16, 8, (x, y) =>
  y < 5 ? [205 + (x % 4) * 3, 158 + (x % 3) * 2, 128] : [70, 80, 100],
);

const validTip = (tip) => {
  assert.ok(!/[{}]/.test(tip), `unfilled placeholder in: ${tip}`);
  assert.ok(!/\d/.test(tip), `unexpected number in: ${tip}`);
  assert.ok(!/%/.test(tip), `unexpected percent sign in: ${tip}`);
  assert.ok(
    !/out of 1|hue concentration|chroma|saturation|pixel|skin|confidence|you must|you should|should|this is wrong/i.test(
      tip,
    ),
    `technical or scolding wording in: ${tip}`,
  );
};

check('the six looks and their names are in the agreed order', () => {
  assert.deepEqual(
    LOOKS.map((look) => look.id),
    ['black-and-white', 'warm', 'cool', 'muted', 'vivid', 'high-contrast'],
  );
  assert.deepEqual(
    LOOKS.map((look) => look.name),
    ['Black and white', 'Warm', 'Cool', 'Muted', 'Vivid', 'High contrast'],
  );
  assert.equal(ORIGINAL.id, 'original');
  assert.equal(lookInfo('warm').name, 'Warm');
  assert.equal(lookInfo('original'), ORIGINAL);
  assert.equal(lookInfo('sepia'), null);
  assert.equal(lookName('high-contrast'), 'High contrast');
  assert.equal(lookName('original'), 'Original');
  assert.equal(lookName('sepia'), 'Original');
  assert.match(PALETTE_REMINDER, /matter of taste, not a rule/);
});

check('invalid input returns null', () => {
  const bad = [
    undefined,
    null,
    {},
    { width: 4, height: 4 },
    { data: new Uint8ClampedArray(0), width: 4, height: 4 },
    { data: new Uint8ClampedArray(4), width: 1, height: 2 },
    { data: new Uint8ClampedArray(16), width: 0, height: 2 },
    { data: new Uint8ClampedArray(16), width: 2, height: 0 },
    { data: new Uint8ClampedArray(16), width: -2, height: 2 },
    { data: new Uint8ClampedArray(16), width: NaN, height: 2 },
    { data: new Uint8ClampedArray(15), width: 2, height: 2 },
  ];
  for (const image of bad) {
    assert.equal(analysePalette(image), null);
  }
});

check('a flat white image has one white swatch, no contrast, and three gentle tips', () => {
  const result = analysePalette(makeImage(8, 8, () => [250, 250, 250]));
  assert.ok(result);
  assert.equal(result.pixels, 64);
  close(result.warmth, 0, 1e-9);
  close(result.chroma, 0, 1e-9);
  close(result.contrast, 0, 1e-9);
  close(result.hueConcentration, 0, 1e-9);
  close(result.chromaticShare, 0, 1e-9);
  close(result.skinShare, 0, 1e-9);
  assert.equal(result.lead, 'Nearly neutral, with soft contrast.');
  assert.equal(result.swatches.length, 1);
  assert.equal(result.swatches[0].hex, '#fafafa');
  assert.equal(result.swatches[0].percent, 100);
  assert.equal(result.swatches[0].name, 'white');
  assert.equal(result.tips.length, 3);
  assert.match(result.tips[0], /near-neutral tones keep the picture quiet/);
  assert.match(result.tips[1], /almost no light or dark variation/);
  assert.match(result.tips[1], /looks would change very little/);
  assert.equal(result.tips[2], PALETTE_REMINDER);
  assert.equal(result.breakdown.length, 4);
  assert.deepEqual(result.breakdown.map((row) => row.part), [
    'Warmth',
    'Colour strength',
    'Contrast',
    'Colour range',
  ]);
  assert.match(result.breakdown[3].reason, /^Fewer than 1% of the pixels carry noticeable colour/);
  assert.doesNotMatch(result.breakdown[3].reason, /Only 0%/);
});

check('a grey ramp is neutral, very strong in contrast, and suggests warm or cool', () => {
  const result = analysePalette(greyRamp);
  close(result.warmth, 0, 1e-9);
  close(result.chroma, 0, 1e-9);
  close(result.contrast, 1, 1e-9);
  assert.equal(result.hueConcentration, 0);
  assert.equal(result.chromaticShare, 0);
  assert.equal(result.lead, 'Nearly neutral, with very strong contrast.');
  assert.equal(result.tips.length, 4);
  assert.match(result.tips[0], /strong light and shadow give it depth/);
  assert.match(result.tips[1], /^The light is fairly neutral, so the warm look could add a gentle golden glow\. Worth trying\.$/);
  assert.match(result.tips[2], /^You could also try the Cool look: the light is fairly neutral, so it could give the picture a fresh, calm cast\.$/);
  assert.equal(result.tips[3], PALETTE_REMINDER);
  assert.ok(result.swatches.length <= 5);
  assert.equal(result.swatches.reduce((sum, swatch) => sum + swatch.percent, 0), 100);
});

check('a rich one-family colour photograph is not told to go black and white', () => {
  const result = analysePalette(warmRich);
  assert.ok(result.chroma > 0.6, `chroma ${result.chroma}`);
  assert.ok(result.warmth > 0.6, `warmth ${result.warmth}`);
  assert.ok(result.hueConcentration > 0.9, `concentration ${result.hueConcentration}`);
  assert.match(result.lead, /^Warm and vivid, with one main colour and strong contrast\.$/);
  assert.equal(result.tips.length, 4);
  assert.match(result.tips[1], /^The colours are strong and lively, so the muted look could soften them for a quieter, film-like feel\. Worth trying\.$/);
  assert.match(result.tips[2], /^You could also try the Warm look: the photo already leans warm, so it could lean into that golden, glowing feel\.$/);
  assert.ok(result.tips.every((tip) => !/black and white/i.test(tip)));
  assert.equal(result.tips[3], PALETTE_REMINDER);
});

check('busy colours suggest muting them and trying black and white', () => {
  const result = analysePalette(busyColours);
  assert.ok(result.chroma > 0.5, `chroma ${result.chroma}`);
  assert.ok(result.chromaticShare > 0.9, `share ${result.chromaticShare}`);
  assert.ok(result.hueConcentration < 0.4, `concentration ${result.hueConcentration}`);
  assert.equal(result.tips.length, 4);
  assert.match(result.tips[1], /^There are lots of strong colours in the frame, so the muted look could calm them and let the shapes come forward\. Worth trying\.$/);
  assert.match(result.tips[2], /^You could also try the Black and white look: many colours compete for attention, so it could quieten them and let the shapes and light lead\.$/);
  assert.ok(result.swatches.length >= 2 && result.swatches.length <= 5);
});

check('muted cool colours suggest black and white first and high contrast second', () => {
  const result = analysePalette(mutedCool);
  assert.ok(result.warmth < -0.15, `warmth ${result.warmth}`);
  assert.ok(result.chroma > 0.17 && result.chroma < 0.22, `chroma ${result.chroma}`);
  assert.ok(result.contrast < 0.24, `contrast ${result.contrast}`);
  assert.equal(result.tips.length, 4);
  assert.match(result.tips[1], /^Nearly all the colour sits in one family, so the black and white look would lose little and could make the shapes and light stand out\. Worth trying\.$/);
  assert.match(result.tips[2], /^You could also try the High contrast look: the light is very soft and even, so it could give the picture more depth and punch\.$/);
  assert.equal(result.tips[3], PALETTE_REMINDER);
});

check('a portrait with warm tones gets warm colour advice and no cool push', () => {
  const result = analysePalette(skinPortrait);
  assert.ok(result.skinShare > 0.1, `skin share ${result.skinShare}`);
  assert.ok(result.warmth > 0.05, `warmth ${result.warmth}`);
  assert.ok(result.chroma > 0.17, `chroma ${result.chroma}`);
  assert.equal(result.tips.length, 4);
  assert.match(result.tips[1], /^The photo already leans warm, so the warm look could lean into that golden, glowing feel\. Worth trying\.$/);
  assert.doesNotMatch(result.tips[2], /Cool look/);
  assert.equal(result.tips[3], PALETTE_REMINDER);
});

check('gentle colour with warm tones gets a careful vivid suggestion', () => {
  const tips = buildPaletteTips({
    contrast: 0.4,
    chroma: 0.1,
    warmth: 0,
    hueConcentration: 0.6,
    chromaticShare: 0.5,
    skinShare: 0.2,
    meanLuma: 0.5,
  });
  assert.equal(tips.length, 4);
  assert.match(tips[1], /^The light is fairly neutral, so the warm look could add a gentle golden glow\. Worth trying\.$/);
  assert.match(tips[2], /^You could also try the Vivid look: the colours are quiet and there are warm tones in the frame, so it could lift them gently without overdoing it\.$/);
  assert.equal(tips[3], PALETTE_REMINDER);
});

check('a neutral picture with gentle light suggests warming and cooling at equal strength', () => {
  const tips = buildPaletteTips({
    contrast: 0.4,
    chroma: 0.03,
    warmth: 0,
    hueConcentration: 0.5,
    chromaticShare: 0.2,
    skinShare: 0,
    meanLuma: 0.5,
  });
  assert.equal(tips.length, 4);
  assert.match(tips[1], /warm look could add a gentle golden glow\. Worth trying\.$/);
  assert.match(tips[2], /^You could also try the Cool look: the light is fairly neutral, so it could give the picture a fresh, calm cast\.$/);
});

check('a very soft picture makes high contrast strong and is not pushed to mute', () => {
  const tips = buildPaletteTips({
    contrast: 0.1,
    chroma: 0.09,
    warmth: 0.01,
    hueConcentration: 0.9,
    chromaticShare: 0.4,
    skinShare: 0,
    meanLuma: 0.5,
  });
  // very soft light → high contrast is the strongest reading; black and white follows.
  assert.match(tips[1], /^The light is very soft and even, so the high contrast look could give the picture more depth and punch\. Worth trying\.$/);
  assert.match(tips[2], /^You could also try the Black and white look: /);
  assert.ok(tips.every((tip) => !/muted look/i.test(tip)));
  assert.equal(tips.at(-1), PALETTE_REMINDER);
});

check('a picture with almost no contrast returns three tips about trying another photo first', () => {
  const tips = buildPaletteTips({
    contrast: 0.02,
    chroma: 0.5,
    warmth: 0.4,
    hueConcentration: 0.9,
    chromaticShare: 0.9,
    skinShare: 0,
    meanLuma: 0.6,
  });
  assert.equal(tips.length, 3);
  assert.match(tips[1], /almost no light or dark variation/);
  assert.equal(tips[2], PALETTE_REMINDER);
});

check('every suggestion is distinct, warm in tone, and set out as agreed', () => {
  const samples = [
    { contrast: 0.02, chroma: 0.5, warmth: 0.4, hueConcentration: 0.9, chromaticShare: 0.9, skinShare: 0 },
    { contrast: 0.3, chroma: 0.02, warmth: 0, hueConcentration: 0, chromaticShare: 0, skinShare: 0 },
    { contrast: 0.5, chroma: 0.3, warmth: 0.2, hueConcentration: 0.3, chromaticShare: 0.5, skinShare: 0.2, meanLuma: 0.3 },
    { contrast: 0.6, chroma: 0.08, warmth: -0.02, hueConcentration: 0.85, chromaticShare: 0.3, skinShare: 0, meanLuma: 0.7 },
    { contrast: 0.2, chroma: 0.12, warmth: 0.02, hueConcentration: 0.55, chromaticShare: 0.2, skinShare: 0, meanLuma: 0.5 },
    { contrast: 0.45, chroma: 0.16, warmth: -0.05, hueConcentration: 0.4, chromaticShare: 0.6, skinShare: 0, meanLuma: 0.5 },
    { contrast: 0.75, chroma: 0.24, warmth: 0.12, hueConcentration: 0.24, chromaticShare: 0.3, skinShare: 0, meanLuma: 0.4 },
    { contrast: 0.9, chroma: 0.02, warmth: 0.04, hueConcentration: 0, chromaticShare: 0, skinShare: 0, meanLuma: 0.5 },
  ];
  for (const sample of samples) {
    const tips = buildPaletteTips(sample);
    assert.ok(tips.length >= 3 && tips.length <= 4, `got ${tips.length} tips`);
    assert.equal(tips.at(-1), PALETTE_REMINDER);
    assert.equal(new Set(tips).size, tips.length);
    if (sample.contrast < 0.03) {
      assert.match(tips[1], /almost no light or dark variation/);
    } else {
      assert.match(tips[1], /\. Worth trying\.$/);
    }
    if (tips.length === 4) {
      if (/^You could also try the /.test(tips[2])) {
        assert.match(tips[2], /^You could also try the .+ look: .+\.$/);
        assert.match(tips[2], /\bit\b/);
      } else {
        assert.match(tips[2], /^You could also compare the original with one of the other looks just to see: /);
      }
    }
    for (const tip of tips) validTip(tip);
  }
  for (const image of [greyRamp, warmRich, busyColours, mutedCool, skinPortrait]) {
    for (const tip of analysePalette(image).tips) validTip(tip);
  }
});

check('every random image gives finite measurements, valid swatches and usable tips', () => {
  let seed = 20270102;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return (seed >>> 8) % 256;
  };
  for (let n = 0; n < 8; n += 1) {
    const width = 3 + (n % 4) * 3;
    const height = 2 + (n % 3) * 4;
    const image = makeImage(width, height, () => [next(), next(), next()]);
    const result = analysePalette(image);
    assert.ok(result);
    for (const key of [
      'warmth',
      'chroma',
      'contrast',
      'p5',
      'p95',
      'meanLuma',
      'lumaStd',
      'hueConcentration',
      'chromaticShare',
      'skinShare',
    ]) {
      assert.ok(Number.isFinite(result[key]), `${key} is not finite`);
    }
    assert.ok(result.warmth >= -1 && result.warmth <= 1);
    for (const key of ['chroma', 'contrast', 'hueConcentration', 'chromaticShare', 'skinShare', 'p5', 'p95']) {
      assert.ok(result[key] >= 0 && result[key] <= 1, `${key} out of range`);
    }
    assert.ok(result.swatches.length >= 1 && result.swatches.length <= 5);
    assert.equal(result.swatches.reduce((sum, swatch) => sum + swatch.percent, 0), 100);
    assert.ok(result.swatches.every((swatch) => /^#[0-9a-f]{6}$/.test(swatch.hex)));
    assert.ok(result.swatches.every((swatch) => typeof swatch.name === 'string' && swatch.name.length > 0));
    for (let i = 1; i < result.swatches.length; i += 1) {
      assert.ok(result.swatches[i - 1].percent >= result.swatches[i].percent || result.swatches[i].percent <= 1);
    }
    close(result.swatches.reduce((sum, swatch) => sum + swatch.share, 0), 1, 1e-9);
    assert.ok(result.lead.length > 10);
    assert.equal(result.breakdown.length, 4);
    assert.ok(result.tips.length >= 3 && result.tips.length <= 4);
    assert.equal(result.tips.at(-1), PALETTE_REMINDER);
    assert.equal(new Set(result.tips).size, result.tips.length);
    for (const tip of result.tips) validTip(tip);
  }
});

check('swatches keep at most five colours and merge repeats', () => {
  const colours = [
    [230, 30, 40],
    [40, 170, 70],
    [40, 80, 220],
    [240, 210, 30],
    [230, 130, 200],
    [120, 200, 240],
    [20, 20, 20],
  ];
  const image = makeImage(21, 7, (x) => colours[x % colours.length]);
  const result = analysePalette(image);
  assert.ok(result.swatches.length >= 2 && result.swatches.length <= 5);
  assert.equal(result.swatches.reduce((sum, swatch) => sum + swatch.percent, 0), 100);
  const repeated = analysePalette(makeImage(8, 8, (x) => (x < 4 ? [200, 40, 40] : [200, 40, 40])));
  assert.equal(repeated.swatches.length, 1);
  assert.equal(repeated.swatches[0].percent, 100);
  close(repeated.swatches[0].share, 1, 1e-9);
});

check('percentages round to whole numbers that add up to 100', () => {
  const image = makeImage(3, 1, (x) => [[255, 0, 0], [0, 0, 255], [0, 160, 0]][x]);
  const result = analysePalette(image);
  assert.ok(result.swatches.every((swatch) => Number.isInteger(swatch.percent)));
  assert.equal(result.swatches.reduce((sum, swatch) => sum + swatch.percent, 0), 100);
  // Three equal thirds cannot be written exactly, but the total must still be 100.
  const counts = result.swatches.map((swatch) => swatch.percent).sort((a, b) => a - b);
  assert.deepEqual(counts, [33, 33, 34]);
});

check('bands change at their stated thresholds', () => {
  assert.equal(warmthBand(0.1).label, 'Warm');
  assert.equal(warmthBand(0.099).label, 'Slightly warm');
  assert.equal(warmthBand(0.035).label, 'Slightly warm');
  assert.equal(warmthBand(0.034).label, 'Neutral');
  assert.equal(warmthBand(-0.034).label, 'Neutral');
  assert.equal(warmthBand(-0.035).label, 'Slightly cool');
  assert.equal(warmthBand(-0.099).label, 'Slightly cool');
  assert.equal(warmthBand(-0.1).label, 'Cool');

  assert.equal(strengthBand(0).label, 'Nearly neutral');
  assert.equal(strengthBand(0.044).label, 'Nearly neutral');
  assert.equal(strengthBand(0.045).label, 'Muted');
  assert.equal(strengthBand(0.099).label, 'Muted');
  assert.equal(strengthBand(0.1).label, 'Gentle');
  assert.equal(strengthBand(0.169).label, 'Gentle');
  assert.equal(strengthBand(0.17).label, 'Lively');
  assert.equal(strengthBand(0.249).label, 'Lively');
  assert.equal(strengthBand(0.25).label, 'Vivid');

  assert.equal(contrastBand(0).label, 'Soft');
  assert.equal(contrastBand(0.239).label, 'Soft');
  assert.equal(contrastBand(0.24).label, 'Gentle');
  assert.equal(contrastBand(0.459).label, 'Gentle');
  assert.equal(contrastBand(0.46).label, 'Strong');
  assert.equal(contrastBand(0.679).label, 'Strong');
  assert.equal(contrastBand(0.68).label, 'Very strong');

  assert.equal(varietyBand(0, 0.059).label, 'Mostly neutral');
  assert.equal(varietyBand(1, 0.06).label, 'One main colour');
  assert.equal(varietyBand(0.78, 0.3).label, 'One main colour');
  assert.equal(varietyBand(0.779, 0.3).label, 'Narrow range');
  assert.equal(varietyBand(0.52, 0.3).label, 'Narrow range');
  assert.equal(varietyBand(0.519, 0.3).label, 'Several colours');
  assert.equal(varietyBand(0.3, 0.3).label, 'Several colours');
  assert.equal(varietyBand(0.299, 0.3).label, 'Wide range');
});

check('leads and breakdown rows read naturally and carry the numbers', () => {
  assert.equal(
    paletteLead({ chroma: 0.3, warmth: 0.2, hueConcentration: 0.9, chromaticShare: 0.8, contrast: 0.75 }),
    'Warm and vivid, with one main colour and very strong contrast.',
  );
  assert.equal(
    paletteLead({ chroma: 0.08, warmth: -0.06, hueConcentration: 0.6, chromaticShare: 0.4, contrast: 0.3 }),
    'Slightly cool and muted, with a narrow range of colours and gentle contrast.',
  );
  assert.equal(
    paletteLead({ chroma: 0.02, warmth: 0.2, hueConcentration: 0, chromaticShare: 0, contrast: 0.1 }),
    'Nearly neutral, with soft contrast.',
  );

  const result = analysePalette(mutedCool);
  const rows = paletteBreakdown(result);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].value, 'Cool');
  assert.match(rows[0].reason, /Red is on average \d\.\d+ weaker than blue \(-\d\.\d+ on a scale from -1, cool, to \+1, warm\)/);
  assert.equal(rows[1].value, 'Lively');
  assert.match(rows[1].reason, /Average colour strength is \d\.\d+ out of 1/);
  assert.match(rows[2].reason, /The middle 90% of light and dark tones span \d\.\d+ out of 1/);
  assert.equal(rows[3].value, 'One main colour');
  assert.match(rows[3].reason, /Hue concentration is 1\.00 out of 1/);
  assert.match(rows[3].reason, /100% of the pixels carry noticeable colour/);
});

check('colour names cover the common palette families', () => {
  const cases = [
    [[10, 10, 10], 'black'],
    [[30, 30, 30], 'charcoal'],
    [[250, 250, 250], 'white'],
    [[232, 232, 228], 'off-white'],
    [[90, 90, 90], 'dark grey'],
    [[128, 128, 128], 'grey'],
    [[190, 190, 190], 'light grey'],
    [[228, 220, 210], 'beige'],
    [[150, 132, 115], 'warm grey'],
    [[140, 132, 122], 'grey'],
    [[185, 90, 50], 'terracotta'],
    [[240, 237, 212], 'cream'],
    [[250, 190, 160], 'peach'],
    [[200, 30, 30], 'red'],
    [[240, 150, 170], 'pink'],
    [[110, 70, 40], 'brown'],
    [[95, 72, 58], 'muted brown'],
    [[230, 120, 40], 'orange'],
    [[240, 220, 40], 'yellow'],
    [[110, 130, 50], 'olive'],
    [[60, 160, 70], 'green'],
    [[40, 140, 140], 'teal'],
    [[40, 80, 200], 'blue'],
    [[140, 70, 180], 'purple'],
    [[190, 40, 170], 'magenta'],
    [[20, 40, 120], 'deep blue'],
    [[170, 200, 240], 'pale blue'],
    [[100, 140, 100], 'muted green'],
  ];
  for (const [rgb, expected] of cases) {
    assert.equal(colourName(...rgb), expected, `rgb(${rgb.join(', ')})`);
  }
  assert.equal(colourName(NaN, 0, 0), 'black');
  assert.equal(colourName(999, 999, 999), 'white');
  assert.equal(colourName(-5, -5, -5), 'black');
});

check('applyLook copies without changing original or unknown looks, and keeps alpha', () => {
  const source = new Uint8ClampedArray([120, 80, 40, 255, 10, 200, 90, 128, 250, 240, 230, 0]);
  const before = Uint8ClampedArray.from(source);
  const original = applyLook(source, 'original');
  assert.ok(original instanceof Uint8ClampedArray);
  assert.notEqual(original, source);
  assert.deepEqual([...original], [...source]);
  const unknown = applyLook(source, 'sepia');
  assert.deepEqual([...unknown], [...source]);
  assert.deepEqual([...source], [...before]);
  for (const look of LOOKS) {
    const out = applyLook(source, look.id);
    assert.equal(out.length, source.length);
    assert.equal(out[3], 255);
    assert.equal(out[7], 128);
    assert.equal(out[11], 0);
    assert.deepEqual([...source], [...before]);
    assert.deepEqual([...applyLook(source, look.id)], [...out]);
  }
});

check('black and white removes colour, keeps alpha and leaves greys close to grey', () => {
  const source = new Uint8ClampedArray(warmRich.data);
  const out = applyLook(source, 'black-and-white');
  for (let i = 0; i < out.length; i += 4) {
    assert.equal(out[i], out[i + 1]);
    assert.equal(out[i + 1], out[i + 2]);
  }
  const grey = applyLook(new Uint8ClampedArray([128, 128, 128, 200]), 'black-and-white');
  assert.equal(grey[0], grey[1]);
  assert.equal(grey[2], grey[0]);
  assert.ok(Math.abs(grey[0] - 128) <= 3);
  assert.equal(grey[3], 200);
  assert.equal(applyLook(new Uint8ClampedArray([0, 0, 0, 255]), 'black-and-white')[0], 0);
  assert.equal(applyLook(new Uint8ClampedArray([255, 255, 255, 255]), 'black-and-white')[0], 255);
});

check('warm and cool shift the colour balance in opposite directions', () => {
  const pixel = new Uint8ClampedArray([150, 120, 110, 255]);
  const warm = applyLook(pixel, 'warm');
  const cool = applyLook(pixel, 'cool');
  assert.ok(warm[0] > pixel[0] && warm[2] < pixel[2]);
  assert.ok(cool[0] < pixel[0] && cool[2] > pixel[2]);
  assert.ok(warm[0] - warm[2] > pixel[0] - pixel[2]);
  assert.ok(cool[0] - cool[2] < pixel[0] - pixel[2]);
  // At the extremes the values stay inside 0-255 and the tint still leans the right way.
  const warmWhite = applyLook(new Uint8ClampedArray([255, 255, 255, 255]), 'warm');
  const coolWhite = applyLook(new Uint8ClampedArray([255, 255, 255, 255]), 'cool');
  assert.deepEqual([...warmWhite], [255, 255, 224, 255]);
  assert.ok(coolWhite[0] < 255 && coolWhite[2] === 255);
  for (const look of ['warm', 'cool']) {
    const white = applyLook(new Uint8ClampedArray([255, 255, 255, 255]), look);
    const black = applyLook(new Uint8ClampedArray([0, 0, 0, 255]), look);
    assert.ok([...white].every((value) => value >= 0 && value <= 255));
    assert.ok([...black].every((value) => value >= 0 && value <= 255));
    assert.equal(white[3], 255);
    assert.equal(black[3], 255);
  }
});

check('muted reduces colour strength and vivid raises it', () => {
  const pixel = new Uint8ClampedArray([170, 110, 80, 255]);
  const spread = (rgb) => Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]);
  const muted = applyLook(pixel, 'muted');
  const vivid = applyLook(pixel, 'vivid');
  assert.ok(spread(muted) < spread(pixel), `muted ${spread(muted)} vs ${spread(pixel)}`);
  assert.ok(spread(vivid) > spread(pixel), `vivid ${spread(vivid)} vs ${spread(pixel)}`);
  // Greys stay grey under muted and vivid.
  for (const look of ['muted', 'vivid']) {
    const grey = applyLook(new Uint8ClampedArray([128, 128, 128, 255]), look);
    assert.equal(grey[0], grey[1]);
    assert.equal(grey[1], grey[2]);
  }
});

check('high contrast darkens darks, lightens lights and keeps the ends fixed', () => {
  const dark = applyLook(new Uint8ClampedArray([80, 80, 80, 255]), 'high-contrast');
  const mid = applyLook(new Uint8ClampedArray([128, 128, 128, 255]), 'high-contrast');
  const light = applyLook(new Uint8ClampedArray([180, 180, 180, 255]), 'high-contrast');
  assert.ok(dark[0] < 80, `dark ${dark[0]}`);
  assert.ok(Math.abs(mid[0] - 128) <= 1, `mid ${mid[0]}`);
  assert.ok(light[0] > 180, `light ${light[0]}`);
  const black = applyLook(new Uint8ClampedArray([0, 0, 0, 255]), 'high-contrast');
  const white = applyLook(new Uint8ClampedArray([255, 255, 255, 255]), 'high-contrast');
  assert.equal(black[0], 0);
  assert.equal(white[0], 255);

  const before = analysePalette(greyRamp).contrast;
  const image = greyRamp;
  const out = applyLook(image.data, 'high-contrast');
  const after = analysePalette({ data: out, width: image.width, height: image.height }).contrast;
  assert.ok(after >= before);
});

check('each look changes a colour photograph in a different way', () => {
  const source = warmRich.data;
  const outputs = LOOKS.map((look) => applyLook(source, look.id));
  for (let a = 0; a < outputs.length; a += 1) {
    for (let b = a + 1; b < outputs.length; b += 1) {
      let differs = false;
      for (let i = 0; i < outputs[a].length; i += 1) {
        if (outputs[a][i] !== outputs[b][i]) {
          differs = true;
          break;
        }
      }
      assert.ok(differs, `${LOOKS[a].id} and ${LOOKS[b].id} gave the same result`);
    }
  }
});

check('suggesting a look does not change the original measurements', () => {
  const image = makeImage(12, 8, (x, y) => [80 + x * 12, 60 + y * 10, 200 - x * 8]);
  const first = analysePalette(image);
  const copy = new Uint8ClampedArray(image.data);
  applyLook(image.data, 'warm');
  applyLook(image.data, 'black-and-white');
  const second = analysePalette({ ...image, data: copy });
  assert.deepEqual(second, first);
});

console.log(`\n${checks} checks passed.`);
