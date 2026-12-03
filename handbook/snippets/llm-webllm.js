// From the AI Showcase project. A chat model on the graphics card with WebLLM, inside a Web Worker.
// WebLLM's API copies OpenAI's chat completions, so the same code shape works with Ollama and cloud
// services. Needs WebGPU. Model list: https://github.com/mlc-ai/web-llm (prebuiltAppConfig).
//
// This file needs a second, three-line file next to it, llm-webllm-worker.js:
//   import { WebWorkerMLCEngineHandler } from 'https://esm.run/@mlc-ai/web-llm@0.2.89';
//   const handler = new WebWorkerMLCEngineHandler();
//   self.onmessage = (event) => handler.onmessage(event);
//
//   const llm = await createWebLLMChat('Qwen3.5-2B-q4f16_1-MLC', (p) => status.textContent = p.text);
//   const text = await llm.chat({ messages, onToken: (piece) => out.textContent += piece });

import { CreateWebWorkerMLCEngine, prebuiltAppConfig } from 'https://esm.run/@mlc-ai/web-llm@0.2.89';

/**
 * q4f16 builds need the WebGPU feature "shader-f16". Without it, use the q4f32 build of the same
 * model (more memory) when one exists.
 * @param {string} id
 * @param {boolean} hasF16
 */
export function chooseBuild(id, hasF16) {
  if (hasF16) return id;
  const f32 = id.replace('q4f16_1', 'q4f32_1');
  return prebuiltAppConfig.model_list.some((m) => m.model_id === f32) ? f32 : id;
}

/**
 * @param {string} modelId  e.g. 'Qwen3.5-0.8B-q4f16_1-MLC', 'Qwen3.5-2B-q4f16_1-MLC', 'gemma-4-E2B-it-q4f16_1-MLC'
 * @param {(p: { progress: number, text: string }) => void} [onProgress]  progress 0 to 1 while downloading and compiling
 * @param {{ temperature?: number, maxTokens?: number, thinking?: boolean, seed?: number }} [options]
 */
export async function createWebLLMChat(modelId, onProgress, options = {}) {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw new Error('This browser has no WebGPU, which WebLLM needs.');
  const id = chooseBuild(modelId, adapter.features.has('shader-f16'));
  const worker = new Worker(new URL('./llm-webllm-worker.js', import.meta.url), { type: 'module' });
  const engine = await CreateWebWorkerMLCEngine(worker, id, { initProgressCallback: (r) => onProgress?.({ progress: r.progress, text: r.text }) });
  const { temperature = 0.7, maxTokens = 1024, thinking = false, seed } = options;

  return {
    engine,
    /**
     * @param {{ messages: { role: string, content: string }[], onToken?: (piece: string) => void, signal?: AbortSignal }} request
     * @returns {Promise<string>} the full reply
     */
    async chat({ messages, onToken, signal }) {
      const stop = () => engine.interruptGenerate();
      signal?.addEventListener('abort', stop, { once: true });
      try {
        const stream = await engine.chat.completions.create({
          messages: /** @type {any} */ (messages),
          stream: true,
          temperature,
          max_tokens: maxTokens,
          ...(seed !== undefined ? { seed } : {}),
          // Qwen3 and Qwen3.5 read this switch; with false they skip the thinking step.
          extra_body: { enable_thinking: thinking },
        });
        let text = '';
        for await (const chunk of stream) {
          const piece = chunk.choices[0]?.delta?.content ?? '';
          text += piece;
          if (piece) onToken?.(piece);
        }
        return text;
      } finally {
        signal?.removeEventListener('abort', stop);
      }
    },
    unload: () => engine.unload(),
  };
}
