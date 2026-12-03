// From the AI Showcase project. Small helpers for text that language models write.

/**
 * Reasoning models (Qwen3, Qwen3.5) write their thoughts between <think> and </think> before the
 * answer. Split a reply, also an unfinished one while it streams, into thinking and answer, so the
 * page can show the thinking folded away.
 * @param {string} text
 */
export function splitThinking(text) {
  const start = text.indexOf('<think>');
  if (start === -1) return { thinking: '', answer: text, thinkingDone: true };
  const end = text.indexOf('</think>', start);
  if (end === -1) return { thinking: text.slice(start + 7).trim(), answer: '', thinkingDone: false };
  return { thinking: text.slice(start + 7, end).trim(), answer: (text.slice(0, start) + text.slice(end + 8)).trim(), thinkingDone: true };
}

/**
 * The answer alone. Qwen models write an empty "<think></think>" even with thinking switched off,
 * and a reply cut off by the token limit can end inside the thinking.
 * @param {string} text
 */
export function answerOnly(text) {
  const closed = text.lastIndexOf('</think>');
  if (closed !== -1) return text.slice(closed + 8).trim();
  const open = text.indexOf('<think>');
  return (open === -1 ? text : text.slice(0, open)).trim();
}

/**
 * The code inside the first ``` fence of a reply (or the whole reply when there is none). Models
 * asked for code usually wrap it in a fence with some explanation around it.
 * @param {string} text
 * @param {string} [language] e.g. 'html', 'json'
 */
export function codeBlock(text, language = '') {
  const match = text.match(new RegExp('```(?:' + language + ')?\\s*\\n([\\s\\S]*?)(```|$)'));
  return (match ? match[1] : text).trim();
}

/**
 * JSON from a model's reply, for prompts like "answer with a JSON object with the keys ...".
 * Small models add text around it or use single quotes; this finds the object and forgives that.
 * Returns null when nothing readable is there, so the page can ask again or show an error.
 * @param {string} text
 */
export function jsonFromReply(text) {
  const source = codeBlock(answerOnly(text), 'json');
  const start = source.search(/[[{]/);
  if (start < 0) return null;
  const end = Math.max(source.lastIndexOf('}'), source.lastIndexOf(']'));
  const candidate = source.slice(start, end + 1);
  try {
    return JSON.parse(candidate);
  } catch {
    try {
      return JSON.parse(candidate.replace(/'([^'\\]*)'/g, '"$1"').replace(/,\s*([}\]])/g, '$1'));
    } catch {
      return null;
    }
  }
}
