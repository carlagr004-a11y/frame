// From the AI Showcase project. Pre- and post-processing for YOLO26 ONNX exports (and older YOLO
// detection exports) with ONNX Runtime Web. Output layouts checked against Ultralytics 8.4:
//
//   detect   (1, 300, 6)     per row: x1, y1, x2, y2, score, class       export with nms=False
//            (1, 4+nc, 8400)  per column: cx, cy, w, h, one score per class (classic head, needs NMS)
//   segment  (1, 300, 38) and (1, 32, 160, 160)   row + 32 mask coefficients, and mask prototypes
//   pose     (1, 300, 57)    row + 17 keypoints as x, y, visibility
//   classify (1, nc)         probability per class
//
//   import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.min.mjs';
//   const session = await ort.InferenceSession.create(modelBytes, { executionProviders: ['webgpu', 'wasm'] });
//   const { pixels, box } = letterbox(imageBitmap, 640);
//   const input = new ort.Tensor('float32', toCHW(pixels), [1, 3, 640, 640]);
//   const out = (await session.run({ [session.inputNames[0]]: input }))[session.outputNames[0]];
//   const detections = decodeDetections(out, box, { conf: 0.25 });   // boxes in picture pixels

/** @typedef {{ size: number, scale: number, padX: number, padY: number, srcW: number, srcH: number }} Letterbox */
/** @typedef {{ x1: number, y1: number, x2: number, y2: number, score: number, cls: number, index?: number, keypoints?: number[] }} Detection */
/** @typedef {{ data: ArrayLike<number>, dims: readonly number[] }} RawTensor */

/**
 * Fit a picture into a size x size square without stretching, with grey bars (letterboxing). The
 * model was trained on undistorted shapes. Works in a worker (OffscreenCanvas).
 * @param {CanvasImageSource & { width: number, height: number }} source
 * @param {number} size
 */
export function letterbox(source, size = 640) {
  const scale = Math.min(size / source.width, size / source.height);
  const w = Math.round(source.width * scale);
  const h = Math.round(source.height * scale);
  /** @type {Letterbox} */
  const box = { size, scale, padX: Math.floor((size - w) / 2), padY: Math.floor((size - h) / 2), srcW: source.width, srcH: source.height };
  const ctx = /** @type {OffscreenCanvasRenderingContext2D} */ (new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true }));
  ctx.fillStyle = 'rgb(114 114 114)'; // the grey Ultralytics pads with
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(source, box.padX, box.padY, w, h);
  return { pixels: ctx.getImageData(0, 0, size, size), box };
}

/** Classifiers want the centre square instead of bars. @param {CanvasImageSource & { width: number, height: number }} source @param {number} size */
export function centerCrop(source, size = 224) {
  const side = Math.min(source.width, source.height);
  const ctx = /** @type {OffscreenCanvasRenderingContext2D} */ (new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true }));
  ctx.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, size, size);
  return ctx.getImageData(0, 0, size, size);
}

/**
 * RGBA bytes to the model's input: values 0 to 1, all red values, then green, then blue ("CHW").
 * @param {ImageData} pixels
 */
export function toCHW(pixels) {
  const { data, width, height } = pixels;
  const plane = width * height;
  const out = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    out[i] = data[i * 4] / 255;
    out[plane + i] = data[i * 4 + 1] / 255;
    out[2 * plane + i] = data[i * 4 + 2] / 255;
  }
  return out;
}

/** How much two boxes overlap, 0 to 1. @param {Detection} a @param {Detection} b */
export function iou(a, b) {
  const w = Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1));
  const h = Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
  const inter = w * h;
  const union = (a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - inter;
  return union > 0 ? inter / union : 0;
}

/**
 * Non-maximum suppression: keep the best box, drop boxes of the same class that overlap it more
 * than the threshold, repeat. Only the classic head needs it.
 * @param {Detection[]} boxes @param {number} [threshold]
 */
export function nms(boxes, threshold = 0.7) {
  const kept = [];
  for (const box of [...boxes].sort((a, b) => b.score - a.score)) {
    if (kept.every((k) => k.cls !== box.cls || iou(k, box) <= threshold)) kept.push(box);
  }
  return kept;
}

/** Undo the letterbox for one point. @param {number} x @param {number} y @param {Letterbox} lb */
export const toPicture = (x, y, lb) => [(x - lb.padX) / lb.scale, (y - lb.padY) / lb.scale];

/** @param {Detection} d @param {Letterbox} lb */
function boxToPicture(d, lb) {
  const [x1, y1] = toPicture(d.x1, d.y1, lb);
  const [x2, y2] = toPicture(d.x2, d.y2, lb);
  const cx = (/** @type {number} */ v) => Math.min(Math.max(v, 0), lb.srcW);
  const cy = (/** @type {number} */ v) => Math.min(Math.max(v, 0), lb.srcH);
  return { ...d, x1: cx(x1), y1: cy(y1), x2: cx(x2), y2: cy(y2) };
}

/**
 * Boxes from a detection, segmentation or pose output, in pixels of the original picture.
 * Recognises the head by the output's shape.
 * @param {RawTensor} out
 * @param {Letterbox} lb
 * @param {{ conf?: number, iou?: number }} [options]
 * @returns {Detection[]}
 */
export function decodeDetections(out, lb, { conf = 0.25, iou: iouThreshold = 0.7 } = {}) {
  const d = out.data;
  const [, a, b] = out.dims;
  /** @type {Detection[]} */
  const found = [];
  if (b > a) {
    // Classic head (1, 4 + classes, 8400): stored channel by channel.
    const classes = a - 4;
    for (let i = 0; i < b; i++) {
      let best = 0;
      let cls = 0;
      for (let c = 0; c < classes; c++) {
        const s = d[(4 + c) * b + i];
        if (s > best) [best, cls] = [s, c];
      }
      if (best < conf) continue;
      const [x, y, w, h] = [d[i], d[b + i], d[2 * b + i], d[3 * b + i]];
      found.push({ x1: x - w / 2, y1: y - h / 2, x2: x + w / 2, y2: y + h / 2, score: best, cls });
    }
    return nms(found, iouThreshold).map((box) => boxToPicture(box, lb));
  }
  // End-to-end head (1, 300, 6 + extra): one row per object, no NMS needed.
  for (let r = 0; r < a; r++) {
    const o = r * b;
    const score = d[o + 4];
    // NaN fails every comparison, so "score < conf" alone would accept empty rows. Reject
    // anything that is not a finite probability, and any row with non-finite coordinates.
    if (!Number.isFinite(score) || score < conf || score > 1) continue;
    if (![d[o], d[o + 1], d[o + 2], d[o + 3]].every(Number.isFinite)) continue;
    /** @type {Detection} */
    const det = { x1: d[o], y1: d[o + 1], x2: d[o + 2], y2: d[o + 3], score, cls: d[o + 5], index: r };
    if (b === 57) {
      // Pose: 17 keypoints as x, y, visibility.
      det.keypoints = [];
      for (let k = o + 6; k < o + b; k += 3) det.keypoints.push(...toPicture(d[k], d[k + 1], lb), d[k + 2]);
    }
    found.push(det);
  }
  return found.map((box) => boxToPicture(box, lb));
}

/**
 * Segmentation masks: each object's mask is its 32 coefficients times the 32 prototype masks
 * (160 x 160), positive inside the object, cut to its box. Returns a 160 x 160 label map where
 * pixel value i means object i - 1 and 0 means background. The boxes must be in model pixels:
 *   const inModel = decodeDetections(outs[0], modelPixels(640));
 *   const labels = maskLabels(inModel, outs[0], outs[1]);
 * then draw the label map scaled over the letterboxed area of the picture.
 * @param {Detection[]} detsModelPixels  boxes in 640 pixels, with `index`
 * @param {RawTensor} rows   (1, 300, 38)
 * @param {RawTensor} protos (1, 32, 160, 160)
 * @param {number} inputSize 640
 */
export function maskLabels(detsModelPixels, rows, protos, inputSize = 640) {
  const [, nm, mh, mw] = protos.dims;
  const cols = rows.dims[2];
  const labels = new Uint8Array(mh * mw);
  const f = mw / inputSize;
  const order = detsModelPixels.map((_, i) => i).sort((a, b) => detsModelPixels[a].score - detsModelPixels[b].score);
  for (const i of order) {
    const det = detsModelPixels[i];
    const offset = (det.index ?? 0) * cols + 6;
    for (let y = Math.max(0, Math.floor(det.y1 * f)); y < Math.min(mh, Math.ceil(det.y2 * f)); y++) {
      for (let x = Math.max(0, Math.floor(det.x1 * f)); x < Math.min(mw, Math.ceil(det.x2 * f)); x++) {
        let sum = 0;
        for (let k = 0; k < nm; k++) sum += rows.data[offset + k] * protos.data[k * mh * mw + y * mw + x];
        if (sum > 0) labels[y * mw + x] = Math.min(255, i + 1); // sigmoid(sum) > 0.5 means sum > 0
      }
    }
  }
  return labels;
}

/** The identity letterbox, to decode boxes in model pixels (for maskLabels). @param {number} size */
export const modelPixels = (size = 640) => ({ size, scale: 1, padX: 0, padY: 0, srcW: size, srcH: size });
