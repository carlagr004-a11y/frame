// The worker side of llm-webllm.js: WebLLM's handler answers the page's requests, so the model work
// stays off the page's main thread. Keep this file next to llm-webllm.js.
import { WebWorkerMLCEngineHandler } from 'https://esm.run/@mlc-ai/web-llm@0.2.89';

const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (event) => handler.onmessage(event);
