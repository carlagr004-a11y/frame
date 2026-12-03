// From the AI Showcase project. Retrieval-augmented generation (RAG): answers from your own texts.
//
//   1. Split the documents into chunks short enough that a few fit into a small model's prompt.
//   2. Turn every chunk into a vector (an embedding model, or the bag of words below without a model).
//   3. Turn the question into a vector the same way; pick the chunks with the most similar vectors.
//   4. Put those chunks into the prompt with an instruction to answer from them only.
//   5. The language model writes the answer. It can still miss or misread a passage, so show the
//      passages next to the answer.
//
//   const chunks = textChunks(documentText);
//   const vectors = (await embed(chunks.map((c) => c.text), { pooling: 'mean', normalize: true })).tolist();
//   const [q] = (await embed([question], { pooling: 'mean', normalize: true })).tolist();
//   const found = mostSimilar(vectors, q, 3).map((hit) => chunks[hit.index]);
//   const answer = await llm.chat({ messages: ragMessages('Answer from these passages only. If they do not say, say that you do not know.', found, question) });

/** @typedef {{ id: string, title: string, text: string }} Chunk */

/**
 * Split text at blank lines, and long paragraphs at sentence ends.
 * @param {string} text @param {number} [max] characters per chunk (600 is about 150 tokens)
 * @returns {Chunk[]}
 */
export function textChunks(text, max = 600) {
  const pieces = [];
  for (const paragraph of text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean)) {
    if (paragraph.length <= max) {
      pieces.push(paragraph);
      continue;
    }
    let current = '';
    for (const sentence of paragraph.match(/[^.!?]+[.!?]*\s*/g) ?? [paragraph]) {
      if (current && current.length + sentence.length > max) {
        pieces.push(current.trim());
        current = '';
      }
      current += sentence;
    }
    if (current.trim()) pieces.push(current.trim());
  }
  return pieces.map((p, i) => ({ id: `part-${i + 1}`, title: `${i + 1}`, text: p }));
}

/**
 * A "bag of words" (how often each word of three letters or more appears): retrieval without a model,
 * as a baseline. It finds shared words, not shared meaning.
 * @param {string} text
 */
export function wordCounts(text) {
  const counts = new Map();
  for (const word of text.toLowerCase().match(/\p{L}{3,}/gu) ?? []) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
}

/** Cosine similarity of two bags of words. @param {Map<string, number>} a @param {Map<string, number>} b */
export function wordSimilarity(a, b) {
  let dot = 0;
  for (const [word, n] of a) dot += n * (b.get(word) ?? 0);
  const length = (/** @type {Map<string, number>} */ m) => Math.sqrt([...m.values()].reduce((sum, n) => sum + n * n, 0));
  return dot / (length(a) * length(b) || 1);
}

/**
 * The messages for an answer from retrieved chunks.
 * @param {string} instructions @param {Chunk[]} chunks @param {string} question
 */
export function ragMessages(instructions, chunks, question) {
  const passages = chunks.map((c, i) => `[${i + 1}] ${c.text}`).join('\n\n');
  return [
    { role: 'system', content: `${instructions.trim()}\n\n${passages}` },
    { role: 'user', content: question },
  ];
}
