// From the AI Showcase project. Helpers for embeddings: lists of numbers that describe a text, a
// picture or a sound, made by a model so that similar inputs get similar numbers. Used for search by
// meaning, sorting pictures by examples, finding near duplicates, and drawing collections on a map.
//
//   import { pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
//   const embed = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' });
//   const vectors = (await embed(texts, { pooling: 'mean', normalize: true })).tolist();
//   const best = mostSimilar(vectors, queryVector, 3);
//   const points = project2d(vectors);   // [x, y] per text, for a scatter plot

/** Scale a vector to length 1; then the dot product of two vectors is their cosine similarity. @param {ArrayLike<number>} v */
export function normalize(v) {
  let sum = 0;
  for (let i = 0; i < v.length; i++) sum += v[i] * v[i];
  const length = Math.sqrt(sum) || 1;
  return Float32Array.from(v, (x) => x / length);
}

/** @param {ArrayLike<number>} a @param {ArrayLike<number>} b */
export function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/** Cosine similarity of any two vectors: 1 same direction, 0 unrelated. @param {ArrayLike<number>} a @param {ArrayLike<number>} b */
export function cosine(a, b) {
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b) || 1);
}

/**
 * The k most similar vectors to a query, best first. All vectors normalised.
 * @param {ArrayLike<number>[]} vectors @param {ArrayLike<number>} query @param {number} [k]
 */
export function mostSimilar(vectors, query, k = 5) {
  return vectors
    .map((v, index) => ({ index, similarity: dot(v, query) }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, k);
}

/**
 * k nearest neighbours vote: the label most common among the k most similar examples.
 * @param {{ vector: ArrayLike<number>, label: string }[]} examples  vectors normalised
 * @param {ArrayLike<number>} query  normalised
 * @param {number} [k]
 */
export function nearestLabel(examples, query, k = 3) {
  const neighbours = examples.map((e) => ({ ...e, similarity: dot(e.vector, query) })).sort((a, b) => b.similarity - a.similarity).slice(0, k);
  const votes = new Map();
  for (const n of neighbours) votes.set(n.label, (votes.get(n.label) ?? 0) + 1);
  const [label, count] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  return { label, share: neighbours.length ? count / neighbours.length : 0, neighbours };
}

/**
 * Principal component analysis to two dimensions, for drawing many embeddings on a flat map. It
 * finds the two directions in which the points spread most (by power iteration) and places every
 * vector on them. Close points stay close; some distances get lost.
 * @param {ArrayLike<number>[]} vectors
 */
export function pca2d(vectors) {
  const dim = vectors[0]?.length ?? 0;
  const mean = new Float32Array(dim);
  for (const v of vectors) for (let i = 0; i < dim; i++) mean[i] += v[i] / vectors.length;
  const centred = vectors.map((v) => Float32Array.from({ length: dim }, (_, i) => v[i] - mean[i]));
  /** @type {Float32Array[]} */
  const axes = [];
  for (let c = 0; c < 2; c++) {
    // A fixed start vector, so the map looks the same every time.
    let axis = normalize(Float32Array.from({ length: dim }, (_, i) => Math.sin(i * 12.9898 + c * 78.233)));
    for (let iter = 0; iter < 50; iter++) {
      const next = new Float32Array(dim);
      for (const v of centred) {
        const p = dot(v, axis);
        for (let i = 0; i < dim; i++) next[i] += p * v[i];
      }
      for (const a of axes) {
        const p = dot(next, a);
        for (let i = 0; i < dim; i++) next[i] -= p * a[i];
      }
      axis = normalize(next);
    }
    axes.push(axis);
  }
  /** @param {ArrayLike<number>} v @returns {[number, number]} */
  const project = (v) => {
    const centredV = Float32Array.from({ length: dim }, (_, i) => v[i] - mean[i]);
    return [dot(centredV, axes[0]), dot(centredV, axes[1])];
  };
  return { mean, axes, project };
}

/** [x, y] for each vector. @param {ArrayLike<number>[]} vectors */
export function project2d(vectors) {
  if (!vectors.length) return [];
  const { project } = pca2d(vectors);
  return vectors.map(project);
}
