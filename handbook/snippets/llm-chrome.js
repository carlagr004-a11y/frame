// From the AI Showcase project. The language model built into Chrome (Gemini Nano), through the
// Prompt API. Chrome 148 and newer on desktop (Windows, macOS, Linux, ChromeOS) offer it; Chrome
// downloads the model once for all websites (it needs about 22 GB of free disk). Other browsers and
// phones do not have it, so offer it as an option, never as the only way.
// Docs: https://developer.chrome.com/docs/ai/prompt-api
//
//   if ((await chromeModelStatus()) !== 'unavailable') {
//     const llm = createChromeChat();
//     const text = await llm.chat({ messages, onToken });
//   }

const api = () => /** @type {any} */ (globalThis).LanguageModel;

/** 'unavailable' | 'downloadable' | 'downloading' | 'available' */
export async function chromeModelStatus() {
  if (!api()) return 'unavailable';
  try {
    return await api().availability();
  } catch {
    return 'unavailable';
  }
}

/** @param {{ temperature?: number, onDownload?: (fraction: number) => void }} [options] */
export function createChromeChat({ temperature = 0.7, onDownload } = {}) {
  return {
    /**
     * @param {{ messages: { role: string, content: string }[], onToken?: (piece: string) => void, signal?: AbortSignal }} request
     * @returns {Promise<string>}
     */
    async chat({ messages, onToken, signal }) {
      // The Prompt API keeps a conversation in a session; earlier messages go in as initialPrompts.
      const session = await api().create({
        initialPrompts: messages.slice(0, -1),
        temperature,
        topK: 40,
        signal,
        monitor(/** @type {EventTarget} */ m) {
          m.addEventListener('downloadprogress', (/** @type {any} */ e) => onDownload?.(e.loaded));
        },
      });
      let text = '';
      try {
        for await (const piece of session.promptStreaming(messages[messages.length - 1].content, { signal })) {
          text += piece;
          onToken?.(piece);
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
      } finally {
        session.destroy();
      }
      return text;
    },
  };
}
