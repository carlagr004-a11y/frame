// From the AI Showcase project. Run code that a model wrote, without letting it touch your site.
//
//   previewHtml(iframe, htmlFromModel);                 // show a web page a model wrote
//   const { ok, result, logs } = await runSandboxedJs('[3, 1, 2].sort()');   // a tool for an agent
//
// Both use an iframe with sandbox="allow-scripts" and without "allow-same-origin": the code gets an
// origin of its own, so it cannot read this site's storage, cookies or downloaded models. A
// Content-Security-Policy inside blocks all network requests, so it cannot send data anywhere.

/**
 * Show an HTML page that a model wrote in an iframe on your page.
 * @param {HTMLIFrameElement} frame
 * @param {string} html
 */
export function previewHtml(frame, html) {
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:";
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">${html}`;
}

const CSP = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'";

// Inside the iframe: start a worker for the code (so an endless loop cannot freeze the page) and pass
// its answer to the parent.
const FRAME_SCRIPT = `
const workerSource = \`
  const logs = [];
  console.log = (...a) => logs.push(a.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
  onmessage = async (e) => {
    try {
      const value = await (0, eval)(e.data);
      postMessage({ ok: true, result: value === undefined ? null : typeof value === 'string' ? value : JSON.stringify(value), logs });
    } catch (err) {
      postMessage({ ok: false, error: String(err), logs });
    }
  };\`;
onmessage = (event) => {
  const worker = new Worker(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })));
  worker.onmessage = (e) => parent.postMessage({ source: 'sandboxed-js', ...e.data }, '*');
  worker.postMessage(event.data);
};`;

/**
 * Run JavaScript and return the value of its last expression and what it printed. Stops after
 * timeoutMs by removing the iframe, which also ends the worker.
 * @param {string} code
 * @param {number} [timeoutMs]
 * @returns {Promise<{ ok: boolean, result?: string | null, error?: string, logs?: string[] }>}
 */
export function runSandboxedJs(code, timeoutMs = 3000) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.hidden = true;
  frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>${FRAME_SCRIPT}</script>`;
  return new Promise((resolve) => {
    const finish = (/** @type {any} */ outcome) => {
      clearTimeout(timer);
      window.removeEventListener('message', listener);
      frame.remove();
      resolve(outcome);
    };
    const listener = (/** @type {MessageEvent} */ event) => {
      if (event.source !== frame.contentWindow || event.data?.source !== 'sandboxed-js') return;
      const { ok, result, error, logs } = event.data;
      finish({ ok, result, error, logs });
    };
    const timer = setTimeout(() => finish({ ok: false, error: `Stopped after ${timeoutMs} ms` }), timeoutMs);
    window.addEventListener('message', listener);
    frame.addEventListener('load', () => frame.contentWindow?.postMessage(code, '*'), { once: true });
    document.body.append(frame);
  });
}
