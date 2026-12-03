// From the AI Showcase project. A chat model on the visitor's own computer, through Ollama or
// LM Studio, which both offer the OpenAI-compatible endpoint /v1/chat/completions. Use it when the
// browser is too small: the page stays the same, a much larger model answers.
//
// The server must allow requests from your website (CORS):
//   Ollama (macOS, Linux):        OLLAMA_ORIGINS="https://<user>.github.io" ollama serve
//   Ollama (Windows PowerShell):  $env:OLLAMA_ORIGINS="https://<user>.github.io"; ollama serve
//   LM Studio:                    Developer tab, server settings, enable CORS
// Browsers treat http://localhost as secure, so an https page may call it; Chrome asks the visitor
// once for permission to reach devices on the local network.
//
//   const llm = createServerChat({ baseUrl: 'http://localhost:11434/v1', model: 'qwen3.5:9b' });
//   const text = await llm.chat({ messages, onToken });

/**
 * Read a streamed answer in the "server-sent events" format: lines "data: {json}", ending with
 * "data: [DONE]".
 * @param {ReadableStream<Uint8Array>} body
 */
export async function* readServerSentEvents(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    // stream: true keeps a character that is split across two chunks intact.
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const data = line.startsWith('data:') ? line.slice(5).trim() : '';
      if (data && data !== '[DONE]') yield JSON.parse(data);
    }
  }
}

/** The models a local server offers. @param {string} baseUrl e.g. "http://localhost:11434/v1" */
export async function listServerModels(baseUrl) {
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/models`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return ((await response.json()).data ?? []).map((/** @type {{ id: string }} */ m) => m.id);
}

/** @param {{ baseUrl: string, model: string, temperature?: number, maxTokens?: number }} options */
export function createServerChat({ baseUrl, model, temperature = 0.7, maxTokens = 1024 }) {
  const base = baseUrl.replace(/\/$/, '');
  return {
    /**
     * @param {{ messages: { role: string, content: string }[], onToken?: (piece: string) => void, signal?: AbortSignal }} request
     * @returns {Promise<string>}
     */
    async chat({ messages, onToken, signal }) {
      const response = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, stream: true, temperature, max_tokens: maxTokens }),
        signal,
      });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status} from ${base}`);
      let text = '';
      try {
        for await (const chunk of readServerSentEvents(response.body)) {
          const piece = chunk.choices?.[0]?.delta?.content ?? '';
          text += piece;
          if (piece) onToken?.(piece);
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
      }
      return text;
    },
  };
}
