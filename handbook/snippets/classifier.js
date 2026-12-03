// A small trainable layer on top of embeddings (logistic regression with softmax), in plain
// JavaScript. It trains in well under a second on a few hundred examples, in the browser, so
// visitors can teach the page their own categories. Use it when nearest neighbours (vectors.js)
// confuse categories. Written for this handbook after the "Teach" page of AI Showcase.
//
//   const head = new SoftmaxClassifier(vectorLength, ['gothic', 'modernist']);
//   head.train(examples.map((e) => ({ vector: e.vector, label: head.labels.indexOf(e.label) })), { onEpoch: console.log });
//   const probabilities = head.predict(newVector);     // one number per label, adding up to 1
//   localStorage.setItem('classifier', JSON.stringify(head));   // save; SoftmaxClassifier.fromJSON() loads it

export class SoftmaxClassifier {
  /** @param {number} dim length of the vectors @param {string[]} labels */
  constructor(dim, labels) {
    this.dim = dim;
    this.labels = labels;
    this.weights = new Float32Array(dim * labels.length); // one weight per number and label
    this.bias = new Float32Array(labels.length);
  }

  /** Scores per label, before softmax. @param {ArrayLike<number>} x */
  logits(x) {
    const k = this.labels.length;
    const out = Float32Array.from(this.bias);
    for (let i = 0; i < this.dim; i++) {
      const xi = x[i];
      if (xi === 0) continue;
      for (let c = 0; c < k; c++) out[c] += xi * this.weights[i * k + c];
    }
    return out;
  }

  /** Probability per label. @param {ArrayLike<number>} x */
  predict(x) {
    return softmax(this.logits(x));
  }

  /**
   * Gradient descent on all examples at once. The loss (cross-entropy) falls as the layer learns;
   * accuracy is measured on the training examples, so also test on examples it has not seen.
   * @param {{ vector: ArrayLike<number>, label: number }[]} examples
   * @param {{ epochs?: number, lr?: number, l2?: number, onEpoch?: (e: { epoch: number, loss: number, accuracy: number }) => void }} [options]
   */
  train(examples, { epochs = 100, lr = 0.5, l2 = 0.001, onEpoch } = {}) {
    const k = this.labels.length;
    for (let epoch = 1; epoch <= epochs; epoch++) {
      const gradW = new Float32Array(this.weights.length);
      const gradB = new Float32Array(k);
      let loss = 0;
      let correct = 0;
      for (const { vector, label } of examples) {
        const p = this.predict(vector);
        loss -= Math.log(Math.max(p[label], 1e-9));
        if (argmax(p) === label) correct++;
        // The gradient of cross-entropy after softmax is (probability - 1 for the right label).
        for (let c = 0; c < k; c++) {
          const g = p[c] - (c === label ? 1 : 0);
          gradB[c] += g;
          for (let i = 0; i < this.dim; i++) gradW[i * k + c] += g * vector[i];
        }
      }
      const n = examples.length || 1;
      for (let j = 0; j < this.weights.length; j++) this.weights[j] -= lr * (gradW[j] / n + l2 * this.weights[j]);
      for (let c = 0; c < k; c++) this.bias[c] -= (lr * gradB[c]) / n;
      onEpoch?.({ epoch, loss: loss / n, accuracy: correct / n });
    }
  }

  toJSON() {
    return { dim: this.dim, labels: this.labels, weights: Array.from(this.weights, (v) => Number(v.toPrecision(6))), bias: Array.from(this.bias) };
  }

  /** @param {{ dim: number, labels: string[], weights: number[], bias: number[] }} json */
  static fromJSON(json) {
    const head = new SoftmaxClassifier(json.dim, json.labels);
    head.weights.set(json.weights);
    head.bias.set(json.bias);
    return head;
  }
}

/** @param {ArrayLike<number>} logits */
export function softmax(logits) {
  const max = Math.max(...Array.from(logits));
  const exps = Array.from(logits, (v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

/** @param {ArrayLike<number>} values */
export function argmax(values) {
  let best = 0;
  for (let i = 1; i < values.length; i++) if (values[i] > values[best]) best = i;
  return best;
}
