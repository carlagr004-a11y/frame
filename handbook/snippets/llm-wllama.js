// From the AI Showcase project. Any GGUF language model in the browser with wllama (llama.cpp in
// WebAssembly, with WebGPU when available), optionally with a LoRA adapter, also a GGUF file.
// This is the route for a model you fine-tuned yourself (handbook/training/language-models.md).
// GitHub Pages cannot enable multi-threading, so without WebGPU it runs on one processor thread:
// fine for models up to about 1.5 GB.
//
//   import { fetchCachedBlob } from './download-cache.js';
//   const model = await fetchCachedBlob('https://huggingface.co/<user>/<repo>/resolve/<commit>/model-Q4_K_M.gguf', onProgress);
//   const llm = await createWllamaChat(model, { loras: [{ blob: adapterBlob, scale: 1 }] });
//   const text = await llm.chat({ messages, onToken });
//   const without = await llm.chat({ messages, loraScales: [0] });   // the same model with the LoRA off

import { Wllama } from 'https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/esm/index.js';

const WASM = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/esm/wasm/wllama.wasm';

/**
 * End-of-turn markers that some GGUF files do not mark as end tokens; they then arrive as text
 * (Kanana 1.5 wrote "<|eot_id|>"). The answer is cut there.
 */
const END_MARKERS = ['<|eot_id|>', '<|im_end|>', '<|end_of_text|>', '<|endoftext|>', '<end_of_turn>'];
const withoutEndMarkers = (/** @type {string} */ text) => {
  const at = Math.min(...END_MARKERS.map((m) => text.indexOf(m)).filter((i) => i >= 0));
  return Number.isFinite(at) ? text.slice(0, at).trimEnd() : text;
};

/**
 * Keep the newest messages that fit a small context window (oldest dropped first, the system
 * message kept). Characters are a rough stand-in for tokens.
 * @param {{ role: string, content: string }[]} messages @param {number} maxChars
 */
export function fitMessages(messages, maxChars) {
  const system = messages.filter((m) => m.role === 'system');
  const rest = messages.filter((m) => m.role !== 'system');
  const kept = [];
  let used = system.reduce((n, m) => n + m.content.length, 0);
  for (let i = rest.length - 1; i >= 0; i--) {
    if (used + rest[i].content.length > maxChars) {
      if (!kept.length) kept.unshift({ ...rest[i], content: rest[i].content.slice(-(maxChars - used)) });
      break;
    }
    kept.unshift(rest[i]);
    used += rest[i].content.length;
  }
  return [...system, ...kept];
}

/**
 * @param {Blob} modelBlob  the GGUF file
 * @param {{ loras?: { blob: Blob, scale: number }[], contextSize?: number, temperature?: number, maxTokens?: number }} [options]
 */
export async function createWllamaChat(modelBlob, { loras = [], contextSize = 4096, temperature = 0.7, maxTokens = 512 } = {}) {
  const wllama = new Wllama({ default: WASM }, { suppressNativeLog: true });
  await wllama.loadModel([modelBlob], { n_ctx: contextSize, ...(loras.length ? { lora_adapters: loras } : {}) });
  // llama.cpp may give a smaller window than asked for (at most what the model was trained on).
  const n_ctx = wllama.getLoadedContextInfo().n_ctx || contextSize;
  const hasTemplate = Boolean(wllama.getChatTemplate());

  return {
    wllama,
    hasTemplate,
    /**
     * @param {{ messages: { role: string, content: string }[], onToken?: (piece: string) => void, signal?: AbortSignal, seed?: number, loraScales?: number[] }} request
     * @returns {Promise<string>}
     */
    async chat({ messages, onToken, signal, seed, loraScales }) {
      let text = '';
      const max_tokens = Math.min(maxTokens, Math.floor(n_ctx / 2));
      const common = {
        max_tokens,
        temperature,
        stream: /** @type {const} */ (true),
        abortSignal: signal,
        // A fixed seed gives the same answer to the same prompt; the prompt is then processed anew,
        // because a reused prompt cache changes the numbers slightly.
        ...(seed !== undefined ? { seed, cache_prompt: false } : {}),
        // Strength of each loaded LoRA for this request only: 0 switches it off, 1 is full strength.
        ...(loraScales && loras.length ? { lora: loraScales.map((scale, id) => ({ id, scale })) } : {}),
      };
      const fitted = fitMessages(messages, (n_ctx - max_tokens) * 2);
      try {
        if (hasTemplate) {
          await wllama.createChatCompletion({
            ...common,
            chat_template_kwargs: { enable_thinking: false }, // Qwen3 templates think aloud otherwise
            messages: /** @type {any} */ (fitted),
            onData: (chunk) => {
              const piece = chunk.choices[0]?.delta?.content ?? '';
              if (!piece || END_MARKERS.includes(piece.trim())) return;
              text += piece;
              onToken?.(piece);
            },
          });
        } else {
          // A base model without a chat template continues a plain-text transcript.
          const prompt = `${fitted.map((m) => `${m.role.toUpperCase()}:\n${m.content.trim()}\n`).join('\n')}\nASSISTANT:\n`;
          await wllama.createCompletion({
            ...common,
            prompt,
            stop: ['\nUSER:', '\nSYSTEM:'],
            onData: (chunk) => {
              const piece = chunk.choices[0]?.text ?? '';
              text += piece;
              if (piece) onToken?.(piece);
            },
          });
        }
      } catch (error) {
        if (!(error instanceof Error && error.name === 'AbortError')) throw error;
      }
      return withoutEndMarkers(text);
    },
    unload: () => wllama.exit(),
  };
}
