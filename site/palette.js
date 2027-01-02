// Study 03: reading a photograph's colours (palette, warmth, colour strength, contrast, variety)
// and six preview "looks", as pure functions. No DOM and no model here: the page passes in a small
// RGBA sample and gets back measurements, swatches and plain-language suggestions, and applies the
// looks to the working copy for the live preview and the saved JPEG.
//
// Nothing here is a verdict. Colour is a matter of taste, so the suggestions name a look and a
// reason from the measurements, and say "worth trying".

export const ORIGINAL = { id: 'original', name: 'Original', slug: 'original' };

/** The six looks, in the order the page shows them. */
export const LOOKS = [
  { id: 'black-and-white', name: 'Black and white', slug: 'black-and-white' },
  { id: 'warm', name: 'Warm', slug: 'warm' },
  { id: 'cool', name: 'Cool', slug: 'cool' },
  { id: 'muted', name: 'Muted', slug: 'muted' },
  { id: 'vivid', name: 'Vivid', slug: 'vivid' },
  { id: 'high-contrast', name: 'High contrast', slug: 'high-contrast' },
];

export const PALETTE_REMINDER =
  'Colour is a matter of taste, not a rule: compare a look with the original and keep what suits your eye.';

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
const clamp01 = (value) => clamp(value, 0, 1);
const finite = (value, fallback = 0) => (Number.isFinite(value) ? value : fallback);
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export function lookInfo(id) {
  if (id === ORIGINAL.id) return ORIGINAL;
  return LOOKS.find((look) => look.id === id) ?? null;
}

export function lookName(id) {
  return lookInfo(id)?.name ?? ORIGINAL.name;
}

// ---------------------------------------------------------------------------
// The six looks. Each is a simple, explainable change to the pixels so the reason behind a
// suggestion is easy to see. Values are 0-1 floats; the output is clamped back to 0-255.

function transformPixel(r, g, b, look) {
  switch (look) {
    case 'black-and-white': {
      const y = luma(r, g, b);
      const v = clamp01((y - 0.5) * 1.14 + 0.5);
      return [v, v, v];
    }
    case 'warm':
      return [clamp01(r * 1.09 + 0.025), clamp01(g * 1.02 + 0.005), clamp01(b * 0.88)];
    case 'cool':
      return [clamp01(r * 0.89), clamp01(g * 1.01 + 0.005), clamp01(b * 1.1 + 0.02)];
    case 'muted': {
      const y = luma(r, g, b);
      const out = (c) => clamp01(0.045 + (y + (c - y) * 0.66) * 0.92);
      return [out(r), out(g), out(b)];
    }
    case 'vivid': {
      const y = luma(r, g, b);
      const out = (c) => clamp01((y + (c - y) * 1.42 - 0.5) * 1.05 + 0.5);
      return [out(r), out(g), out(b)];
    }
    case 'high-contrast': {
      const out = (v) =>
        v < 0.5 ? 0.5 * Math.pow(2 * v, 1.45) : 1 - 0.5 * Math.pow(2 * (1 - v), 1.45);
      return [out(r), out(g), out(b)];
    }
    default:
      return [r, g, b];
  }
}

/**
 * A copy of RGBA pixel data with a look applied. `original` or an unknown id returns an unchanged
 * copy; alpha is kept as it is. Input stays untouched.
 * @param {ArrayLike<number>} data
 * @param {string} lookId
 */
export function applyLook(data, lookId) {
  const out = new Uint8ClampedArray(data.length);
  const known = LOOKS.some((look) => look.id === lookId);
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (known) {
      const [r, g, b] = transformPixel(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, lookId);
      out[i] = r * 255;
      out[i + 1] = g * 255;
      out[i + 2] = b * 255;
    } else {
      out[i] = data[i];
      out[i + 1] = data[i + 1];
      out[i + 2] = data[i + 2];
    }
    out[i + 3] = data[i + 3];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Colour names for the palette swatches.

function rgbToHsl(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [h, s, l];
}

/** A plain name for a colour, from its red, green and blue values (0-255). */
export function colourName(r, g, b) {
  const [h, s, l] = rgbToHsl(clamp(finite(r), 0, 255) / 255, clamp(finite(g), 0, 255) / 255, clamp(finite(b), 0, 255) / 255);
  if (l <= 0.085) return 'black';
  if (l < 0.17) return 'charcoal';
  if (l >= 0.955 && s < 0.11) return 'white';
  if (s < 0.11) {
    if (l < 0.44) return 'dark grey';
    if (l < 0.68) return 'grey';
    if (l < 0.86) return 'light grey';
    return 'off-white';
  }
  if (s < 0.28 && h >= 10 && h < 55 && l >= 0.38 && l < 0.93) {
    return l >= 0.6 ? 'beige' : 'warm grey';
  }
  let base;
  if (h >= 328 || h < 14) {
    base = l >= 0.72 && s < 0.85 ? 'pink' : 'red';
  } else if (h < 40) {
    if (l < 0.32) base = 'brown';
    else if (l >= 0.78) base = s < 0.6 ? 'cream' : 'peach';
    else if (h < 28 && l < 0.5 && s >= 0.45) base = 'terracotta';
    else base = 'orange';
  } else if (h < 68) {
    base = l >= 0.82 && s < 0.55 ? 'cream' : 'yellow';
  } else if (h < 92) base = 'olive';
  else if (h < 160) base = 'green';
  else if (h < 195) base = 'teal';
  else if (h < 250) base = 'blue';
  else if (h < 295) base = 'purple';
  else base = l >= 0.72 ? 'pink' : 'magenta';
  if (base === 'cream' || base === 'peach' || base === 'pink' || base === 'terracotta') return base;
  if (base === 'brown') return s < 0.45 ? 'muted brown' : 'brown';
  if (l < 0.28) return `deep ${base}`;
  if (l > 0.8) return `pale ${base}`;
  if (s < 0.28) return `muted ${base}`;
  return base;
}

// ---------------------------------------------------------------------------
// Bands: the words the page and the suggestions use for each measurement.

export function warmthBand(warmth) {
  const value = finite(warmth);
  if (value >= 0.1) return { label: 'Warm', word: 'warm', key: 'warm' };
  if (value >= 0.035) return { label: 'Slightly warm', word: 'slightly warm', key: 'slightly-warm' };
  if (value > -0.035) return { label: 'Neutral', word: 'neutral', key: 'neutral' };
  if (value > -0.1) return { label: 'Slightly cool', word: 'slightly cool', key: 'slightly-cool' };
  return { label: 'Cool', word: 'cool', key: 'cool' };
}

export function strengthBand(chroma) {
  const value = finite(chroma);
  if (value < 0.045) return { label: 'Nearly neutral', word: 'nearly neutral', key: 'neutral' };
  if (value < 0.1) return { label: 'Muted', word: 'muted', key: 'muted' };
  if (value < 0.17) return { label: 'Gentle', word: 'gently coloured', key: 'gentle' };
  if (value < 0.25) return { label: 'Lively', word: 'colourful', key: 'lively' };
  return { label: 'Vivid', word: 'vivid', key: 'vivid' };
}

export function contrastBand(contrast) {
  const value = finite(contrast);
  if (value < 0.24) return { label: 'Soft', word: 'soft', key: 'soft' };
  if (value < 0.46) return { label: 'Gentle', word: 'gentle', key: 'gentle' };
  if (value < 0.68) return { label: 'Strong', word: 'strong', key: 'strong' };
  return { label: 'Very strong', word: 'very strong', key: 'very-strong' };
}

export function varietyBand(hueConcentration, chromaticShare) {
  if (finite(chromaticShare) < 0.06) {
    return { label: 'Mostly neutral', word: 'mostly neutral', key: 'neutral' };
  }
  const value = finite(hueConcentration);
  if (value >= 0.78) return { label: 'One main colour', word: 'one main colour', key: 'one' };
  if (value >= 0.52) return { label: 'Narrow range', word: 'a narrow range of colours', key: 'narrow' };
  if (value >= 0.3) return { label: 'Several colours', word: 'several colours', key: 'several' };
  return { label: 'Wide range', word: 'a wide range of colours', key: 'wide' };
}

// ---------------------------------------------------------------------------
// Swatches: at most five dominant colours, found with a small deterministic k-means in RGB.

function buildSwatches(data, count) {
  const BIN = 512;
  const binCount = new Uint32Array(BIN);
  const binR = new Float64Array(BIN);
  const binG = new Float64Array(BIN);
  const binB = new Float64Array(BIN);
  for (let i = 0; i < count; i += 1) {
    const o = i * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    binCount[key] += 1;
    binR[key] += r;
    binG[key] += g;
    binB[key] += b;
  }
  const order = [];
  for (let k = 0; k < BIN; k += 1) if (binCount[k]) order.push(k);
  order.sort((a, b) => binCount[b] - binCount[a] || a - b);

  const centres = [];
  for (const k of order) {
    const r = binR[k] / binCount[k];
    const g = binG[k] / binCount[k];
    const b = binB[k] / binCount[k];
    const far = centres.every((c) => (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2 >= 60 * 60);
    if (far) {
      centres.push([r, g, b]);
      if (centres.length === 5) break;
    }
  }
  if (!centres.length) return [];

  const k = centres.length;
  const sumsR = new Float64Array(k);
  const sumsG = new Float64Array(k);
  const sumsB = new Float64Array(k);
  const counts = new Uint32Array(k);

  for (let iter = 0; iter < 10; iter += 1) {
    sumsR.fill(0);
    sumsG.fill(0);
    sumsB.fill(0);
    counts.fill(0);
    for (let i = 0; i < count; i += 1) {
      const o = i * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c += 1) {
        const dr = r - centres[c][0];
        const dg = g - centres[c][1];
        const db = b - centres[c][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      counts[best] += 1;
      sumsR[best] += r;
      sumsG[best] += g;
      sumsB[best] += b;
    }
    let moved = false;
    for (let c = 0; c < k; c += 1) {
      if (!counts[c]) continue;
      const nr = sumsR[c] / counts[c];
      const ng = sumsG[c] / counts[c];
      const nb = sumsB[c] / counts[c];
      if (Math.abs(nr - centres[c][0]) + Math.abs(ng - centres[c][1]) + Math.abs(nb - centres[c][2]) > 0.5) {
        moved = true;
      }
      centres[c] = [nr, ng, nb];
    }
    if (!moved && iter > 0) break;
  }

  // One last assignment so each cluster's numbers match its final centre.
  sumsR.fill(0);
  sumsG.fill(0);
  sumsB.fill(0);
  counts.fill(0);
  for (let i = 0; i < count; i += 1) {
    const o = i * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < k; c += 1) {
      const dr = r - centres[c][0];
      const dg = g - centres[c][1];
      const db = b - centres[c][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    counts[best] += 1;
    sumsR[best] += r;
    sumsG[best] += g;
    sumsB[best] += b;
  }

  let clusters = [];
  for (let c = 0; c < k; c += 1) {
    if (!counts[c]) continue;
    const r = Math.round(sumsR[c] / counts[c]);
    const g = Math.round(sumsG[c] / counts[c]);
    const b = Math.round(sumsB[c] / counts[c]);
    clusters.push({ r, g, b, count: counts[c] });
  }
  clusters.sort((a, b) => b.count - a.count || a.r - b.r || a.g - b.g || a.b - b.b);
  const largest = clusters[0]?.count ?? 1;
  clusters = clusters.filter((cluster) => cluster.count === largest || cluster.count / count >= 0.02);
  if (!clusters.length) return [];
  const kept = clusters.reduce((sum, cluster) => sum + cluster.count, 0);

  // Whole-number percentages that add up to 100 (largest remainder).
  const exact = clusters.map((cluster) => (cluster.count / kept) * 100);
  const floors = exact.map(Math.floor);
  let remaining = 100 - floors.reduce((sum, value) => sum + value, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < byRemainder.length && remaining > 0; i += 1) {
    floors[byRemainder[i].index] += 1;
    remaining -= 1;
  }

  return clusters.map((cluster, index) => ({
    r: cluster.r,
    g: cluster.g,
    b: cluster.b,
    hex: `#${[cluster.r, cluster.g, cluster.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`,
    share: cluster.count / kept,
    percent: floors[index],
    name: colourName(cluster.r, cluster.g, cluster.b),
  }));
}

// ---------------------------------------------------------------------------
// Text builders.

/** The short italic line under the section heading: the palette's overall character. */
export function paletteLead(result) {
  const strength = strengthBand(result.chroma);
  const variety = varietyBand(result.hueConcentration, result.chromaticShare);
  const contrast = contrastBand(result.contrast);
  const warm = warmthBand(result.warmth);
  let lead = strength.key === 'neutral' ? 'Nearly neutral' : `${capitalise(warm.word)} and ${strength.word}`;
  if (variety.key === 'neutral') lead += `, with ${contrast.word} contrast.`;
  else lead += `, with ${variety.word} and ${contrast.word} contrast.`;
  return lead;
}

const signed = (value, digits = 2) => `${value >= 0 ? '+' : '-'}${Math.abs(value).toFixed(digits)}`;
const percentText = (value) => `${(value * 100).toFixed(0)}%`;

/** The four measurement rows: label, value word and a reason carrying the number. */
export function paletteBreakdown(result) {
  const warm = warmthBand(result.warmth);
  const strength = strengthBand(result.chroma);
  const contrast = contrastBand(result.contrast);
  const variety = varietyBand(result.hueConcentration, result.chromaticShare);
  const warmthAbs = Math.abs(result.warmth);
  const warmthReason =
    warmthAbs < 0.005
      ? 'Red and blue are about equal on average, so the balance is neutral (0.00 on a scale from -1, cool, to +1, warm).'
      : `Red is on average ${warmthAbs.toFixed(2)} ${result.warmth > 0 ? 'stronger' : 'weaker'} than blue (${signed(result.warmth)} on a scale from -1, cool, to +1, warm).`;
  const colourPixels =
    result.chromaticShare < 0.005
      ? 'Fewer than 1% of the pixels'
      : `${capitalise(percentText(result.chromaticShare))} of the pixels`;
  const varietyReason =
    variety.key === 'neutral'
      ? `${colourPixels} carry noticeable colour, so there is no clear hue to compare.`
      : `Hue concentration is ${result.hueConcentration.toFixed(2)} out of 1 (1 is one hue, 0 is spread around the colour wheel); ${colourPixels.replace(/^[A-Z]/, (c) => c.toLowerCase())} carry noticeable colour.`;
  return [
    { part: 'Warmth', value: warm.label, reason: warmthReason },
    {
      part: 'Colour strength',
      value: strength.label,
      reason: `Average colour strength is ${result.chroma.toFixed(2)} out of 1 (0 is grey, 1 is fully saturated).`,
    },
    {
      part: 'Contrast',
      value: contrast.label,
      reason: `The middle 90% of light and dark tones span ${result.contrast.toFixed(2)} out of 1, from ${result.p5.toFixed(2)} in the shadows to ${result.p95.toFixed(2)} in the highlights.`,
    },
    { part: 'Colour range', value: variety.label, reason: varietyReason },
  ];
}

/** A positive, descriptive opening line for the suggestions. */
function paletteHighlight(result) {
  const strength = strengthBand(result.chroma);
  const variety = varietyBand(result.hueConcentration, result.chromaticShare);
  const contrast = contrastBand(result.contrast);
  const warm = warmthBand(result.warmth);

  let colour;
  if (strength.key === 'neutral') {
    colour = 'the near-neutral tones keep the picture quiet and understated';
  } else if (strength.key === 'muted') {
    if (warm.key === 'warm' || warm.key === 'slightly-warm') {
      colour = 'the warm, muted colours give the picture a calm, inviting feel';
    } else if (warm.key === 'cool' || warm.key === 'slightly-cool') {
      colour = 'the cool, muted colours give the picture a calm, still feel';
    } else {
      colour = 'the muted colours give the picture a calm, restrained feel';
    }
  } else if (strength.key === 'vivid' || strength.key === 'lively') {
    if (variety.key === 'one' || variety.key === 'narrow') {
      colour = 'one strong family of colour gives the picture a clear identity';
    } else if (variety.key === 'several' || variety.key === 'wide') {
      colour = 'the rich, varied colours give the picture energy';
    } else {
      colour = 'the strong colours give the picture energy';
    }
  } else if (variety.key === 'several' || variety.key === 'wide') {
    colour = 'the gentle mix of colours gives the picture a soft variety';
  } else if (warm.key === 'warm' || warm.key === 'slightly-warm') {
    colour = 'the warm, gentle colours give the picture a welcoming feel';
  } else if (warm.key === 'cool' || warm.key === 'slightly-cool') {
    colour = 'the cool, gentle colours give the picture a fresh feel';
  } else {
    colour = 'the gentle colours give the picture a soft, easy feel';
  }

  let light = null;
  if (contrast.key === 'strong' || contrast.key === 'very-strong') {
    light = 'the strong light and shadow give it depth';
  } else if (contrast.key === 'soft') {
    light = 'the soft, even light gives it a calm mood';
  }
  return `${capitalise(colour)}${light ? `, and ${light}` : ''}.`;
}

// Each look candidate has a strength (0-1) and a reason clause. `{look}` is replaced by
// "the warm look" in the first suggestion and by "it" in the second ("You could also try ...").

function fillLook(clause, look, pronoun = false) {
  const name = (lookInfo(look)?.name ?? look).toLowerCase();
  return clause.replace('{look}', pronoun ? 'it' : `the ${name} look`);
}

function lookCandidates(result) {
  const warmth = finite(result.warmth);
  const chroma = finite(result.chroma);
  const contrast = finite(result.contrast);
  const hueConcentration = finite(result.hueConcentration);
  const chromaticShare = finite(result.chromaticShare);
  const skinShare = finite(result.skinShare);
  const meanLuma = finite(result.meanLuma, 0.5);
  const strength = strengthBand(chroma);
  const variety = varietyBand(hueConcentration, chromaticShare);

  const list = [];
  const add = (look, value, reason) => {
    if (value > 0 && Number.isFinite(value)) list.push({ look, strength: clamp(value, 0, 1), reason });
  };

  // Black and white: quiet colours, one colour family, competing colours, or strong light.
  if (chroma >= 0.045) {
    let best = null;
    const consider = (value, reason) => {
      if (!best || value > best.strength) best = { strength: value, reason };
    };
    if (chroma < 0.13) {
      const value = 0.25 + ((0.13 - chroma) / 0.13) * 0.75;
      consider(
        value,
        chroma < 0.075
          ? 'the colours are already quiet and close to grey, so {look} could let the shapes and light stand out'
          : 'the colours are soft and subdued, so {look} could give the light and shapes more presence',
      );
    }
    if (variety.key === 'one' && chroma >= 0.075) {
      const value = 0.5 + (hueConcentration - 0.78) * 1.6;
      consider(
        value,
        'nearly all the colour sits in one family, so {look} would lose little and could make the shapes and light stand out',
      );
    }
    if (chroma >= 0.2 && chromaticShare >= 0.25 && hueConcentration < 0.4) {
      const value = 0.62 + (chroma - 0.2) * 0.6;
      consider(
        value,
        'many colours compete for attention, so {look} could quieten them and let the shapes and light lead',
      );
    }
    if (contrast >= 0.46) {
      const value = 0.42 + (contrast - 0.46) * 1.1;
      consider(
        value,
        'the light already has strong darks and lights, so {look} could turn the picture bold and graphic',
      );
    }
    if (best && chroma >= 0.22 && hueConcentration >= 0.38) best = null; // rich, coherent colour: keep it
    if (best) add('black-and-white', best.strength, best.reason);
  }

  // Muted: strong colours, or fairly strong colours with bold light.
  if (chroma >= 0.17) {
    const value = 0.38 + ((chroma - 0.17) / 0.22) * 0.55;
    const busy = chromaticShare >= 0.25 && hueConcentration < 0.42;
    add(
      'muted',
      Math.min(value, 0.95),
      busy
        ? 'there are lots of strong colours in the frame, so {look} could calm them and let the shapes come forward'
        : 'the colours are strong and lively, so {look} could soften them for a quieter, film-like feel',
    );
  } else if (chroma >= 0.13 && contrast >= 0.46) {
    add(
      'muted',
      0.32 + ((chroma - 0.13) / 0.04) * 0.18,
      'the colours are fairly strong and the light is bold, so {look} could soften the palette for a calmer feel',
    );
  }

  // Vivid: quiet or gentle colour, gentler on skin-like warm tones.
  if (chroma >= 0.045 && chroma < 0.17) {
    const room = (0.17 - chroma) / (0.17 - 0.045);
    let value = 0.28 + room * 0.6;
    const skin = skinShare >= 0.1;
    if (skin) value *= 0.75;
    let reason;
    if (skin) {
      reason = 'the colours are quiet and there are warm tones in the frame, so {look} could lift them gently without overdoing it';
    } else if (strength.key === 'muted') {
      reason = 'the colours are quiet, so {look} could wake them up and make them come forward';
    } else {
      reason = 'the palette is gentle, so {look} could add energy and make the colours sing';
    }
    add('vivid', value, reason);
  }

  // High contrast: soft or gentle light.
  if (contrast < 0.46) {
    const value = 0.3 + ((0.46 - contrast) / 0.46) * 0.62;
    const reason =
      contrast < 0.22
        ? 'the light is very soft and even, so {look} could give the picture more depth and punch'
        : 'the light is fairly gentle, so {look} could deepen the shadows and brighten the highlights for more punch';
    add('high-contrast', value, reason);
  }

  // Warm: neutral or already warm photographs.
  if (warmth >= -0.03) {
    if (warmth >= 0.035) {
      let value = 0.52 + Math.min((warmth - 0.035) * 1.6, 0.22);
      if (warmth >= 0.16) value = 0.5; // already very warm: little left to add
      add('warm', value, 'the photo already leans warm, so {look} could lean into that golden, glowing feel');
    } else {
      const value = 0.48 + (skinShare >= 0.1 ? 0.08 : 0) + (meanLuma < 0.42 ? 0.06 : 0);
      add('warm', value, 'the light is fairly neutral, so {look} could add a gentle golden glow');
    }
  }

  // Cool: neutral or already cool photographs, gentler on skin-like warm tones.
  if (warmth <= 0.03) {
    if (warmth <= -0.035) {
      let value = 0.52 + Math.min((-warmth - 0.035) * 1.6, 0.22);
      if (warmth <= -0.16) value = 0.5;
      add('cool', value, 'the photo already leans cool, so {look} could deepen that calm, crisp feel');
    } else {
      const value = 0.48 + (meanLuma > 0.58 ? 0.08 : 0) - (skinShare >= 0.1 ? 0.1 : 0);
      add('cool', value, 'the light is fairly neutral, so {look} could give the picture a fresh, calm cast');
    }
  }

  return list;
}

const LOOK_ORDER = ['black-and-white', 'muted', 'vivid', 'high-contrast', 'warm', 'cool'];

/**
 * Three or four short suggestions in plain words: what the palette already does well, one or two
 * looks worth trying with a reason from the measurements, and the reminder that colour is a matter
 * of taste. Never generated by a model; no numbers or measurement words appear.
 */
export function buildPaletteTips(result) {
  const contrast = finite(result?.contrast);
  const tips = [paletteHighlight(result)];

  if (contrast < 0.03) {
    tips.push(
      'There is almost no light or dark variation in this picture, so the looks would change very little. A photograph with more colour and contrast shows them at their best.',
    );
    tips.push(PALETTE_REMINDER);
    return tips;
  }

  const candidates = lookCandidates(result).sort(
    (a, b) => b.strength - a.strength || LOOK_ORDER.indexOf(a.look) - LOOK_ORDER.indexOf(b.look),
  );
  if (!candidates.length) {
    tips.push(
      'The colours already feel balanced, so the original holds its own. You could still try a look to see how it changes the mood.',
    );
    tips.push(PALETTE_REMINDER);
    return tips;
  }

  const first = candidates[0];
  const firstClause = fillLook(first.reason, first.look);
  tips.push(`${capitalise(firstClause)}. Worth trying.`);

  const second = candidates[1];
  if (second && second.strength >= 0.28) {
    const name = lookInfo(second.look)?.name ?? second.look;
    tips.push(`You could also try the ${name} look: ${fillLook(second.reason, second.look, true)}.`);
  } else {
    tips.push(
      'You could also compare the original with one of the other looks just to see: switching between two versions is the quickest way to learn what suits a photograph.',
    );
  }
  tips.push(PALETTE_REMINDER);
  return tips.slice(0, 4);
}

// ---------------------------------------------------------------------------
// Analysis of a small RGBA sample.

function percentile(hist, count, q) {
  const target = count * q;
  let cumulative = 0;
  for (let v = 0; v < 256; v += 1) {
    cumulative += hist[v];
    if (cumulative >= target) return v / 255;
  }
  return 1;
}

/**
 * Read the palette of a small RGBA image. Returns null when the input is not a usable image.
 * All measurements are on the sample's pixels; the looks are not applied here.
 * @param {{ data: ArrayLike<number>, width: number, height: number }} imageData
 */
export function analysePalette(imageData) {
  const data = imageData?.data;
  const width = Math.floor(finite(imageData?.width));
  const height = Math.floor(finite(imageData?.height));
  const count = width * height;
  if (!data || width < 1 || height < 1 || count < 1 || data.length < count * 4) return null;

  // Work on clean 0-255 values so swatches and transforms both read the same pixels.
  const clean = new Uint8ClampedArray(count * 4);
  for (let i = 0; i < count * 4; i += 4) {
    clean[i] = finite(data[i]);
    clean[i + 1] = finite(data[i + 1]);
    clean[i + 2] = finite(data[i + 2]);
    clean[i + 3] = finite(data[i + 3], 255);
  }

  const hist = new Uint32Array(256);
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumChroma = 0;
  let sumLuma = 0;
  let sumLuma2 = 0;
  let chromaticCount = 0;
  let chromaticWeight = 0;
  let hueCos = 0;
  let hueSin = 0;
  let skinCount = 0;

  for (let i = 0; i < count; i += 1) {
    const o = i * 4;
    const r = clean[o] / 255;
    const g = clean[o + 1] / 255;
    const b = clean[o + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    const y = luma(r, g, b);

    sumR += r;
    sumG += g;
    sumB += b;
    sumChroma += chroma;
    sumLuma += y;
    sumLuma2 += y * y;
    hist[Math.min(255, Math.max(0, Math.round(y * 255)))] += 1;

    if (chroma > 1e-6) {
      let h;
      if (max === r) h = ((g - b) / chroma + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / chroma + 2) * 60;
      else h = ((r - g) / chroma + 4) * 60;
      if (chroma >= 0.1 && max >= 0.06) {
        chromaticCount += 1;
        chromaticWeight += chroma;
        const radians = (h * Math.PI) / 180;
        hueCos += chroma * Math.cos(radians);
        hueSin += chroma * Math.sin(radians);
      }
      const sat = max > 0 ? chroma / max : 0;
      if (h >= 5 && h <= 45 && sat >= 0.12 && sat <= 0.65 && max >= 0.25 && max <= 0.98) {
        skinCount += 1;
      }
    }
  }

  const warmth = (sumR - sumB) / count;
  const chroma = sumChroma / count;
  const p5 = percentile(hist, count, 0.05);
  const p95 = percentile(hist, count, 0.95);
  const contrast = clamp(p95 - p5, 0, 1);
  const meanLuma = sumLuma / count;
  const lumaStd = Math.sqrt(Math.max(0, sumLuma2 / count - meanLuma * meanLuma));
  const chromaticShare = chromaticCount / count;
  const hueConcentration =
    chromaticWeight > 1e-9 && chromaticShare >= 0.02
      ? clamp(Math.hypot(hueCos, hueSin) / chromaticWeight, 0, 1)
      : 0;
  const skinShare = skinCount / count;

  const result = {
    pixels: count,
    width,
    height,
    warmth,
    chroma,
    contrast,
    p5,
    p95,
    meanLuma,
    lumaStd,
    hueConcentration,
    chromaticShare,
    skinShare,
    swatches: buildSwatches(clean, count),
  };
  result.warmthWord = warmthBand(warmth).word;
  result.strengthWord = strengthBand(chroma).word;
  result.contrastWord = contrastBand(contrast).word;
  result.varietyWord = varietyBand(hueConcentration, chromaticShare).word;
  result.lead = paletteLead(result);
  result.breakdown = paletteBreakdown(result);
  result.tips = buildPaletteTips(result);
  return result;
}
