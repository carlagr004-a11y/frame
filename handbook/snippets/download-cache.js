// From the AI Showcase project. Downloading your own model files with a progress report, and keeping
// them in the browser's Cache API so a second visit starts without the network.
// Transformers.js, WebLLM and wllama cache their own downloads; use this for files you load yourself
// (an .onnx export, a .gguf file, a JSON of embeddings).
//
//   const bytes = await fetchCached('./models/best.onnx', ({ loaded, total }) => bar.value = loaded / total);
//   const blob  = await fetchCachedBlob('https://huggingface.co/.../model.gguf', onProgress); // for files of 1 GB or more
//
// Two lessons are built in:
// 1. Content-Length is only a hint. GitHub Pages compresses .onnx and .gguf files; the header then gives
//    the compressed size, but the browser hands over the uncompressed bytes. A buffer sized from the
//    header overflows ("offset is out of bounds"). The reader below grows its buffer instead.
// 2. Chromium refuses a single cache entry larger than a share of the site's storage quota (with a
//    4.4 GB quota, 200 MiB went in and 256 MiB failed). Large files are therefore stored in parts of
//    128 MiB, which also lets a broken download continue where it stopped.

/** Name of the cache. Change it per project, so two projects on the same address do not mix. */
export const CACHE = 'project-models';
export const PART_BYTES = 128 * 2 ** 20;

/**
 * Read a download into one Uint8Array, reporting progress.
 * @param {Response} response
 * @param {(p: { loaded: number, total: number }) => void} [progress]  total is 0 when unknown
 */
export async function readResponse(response, progress) {
  if (!response.body) return new Uint8Array(await response.arrayBuffer());
  const header = Number(response.headers.get('content-length')) || 0;
  const compressed = Boolean(response.headers.get('content-encoding'));
  const reader = response.body.getReader();
  let bytes = new Uint8Array(compressed ? 1 << 20 : header || 1 << 20);
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (loaded + value.length > bytes.length) {
      // Double the buffer (at least enough for this piece), so copying stays rare.
      const bigger = new Uint8Array(Math.max(bytes.length * 2, loaded + value.length));
      bigger.set(bytes.subarray(0, loaded));
      bytes = bigger;
    }
    bytes.set(value, loaded);
    loaded += value.length;
    // With a compressed file the bar would pass 100 percent, so the total grows with what arrived.
    progress?.({ loaded, total: header ? Math.max(header, loaded) : 0 });
  }
  return loaded === bytes.length ? bytes : bytes.slice(0, loaded);
}

// A query string marks the parts, because the Cache API ignores "#" fragments when matching.
const partKey = (/** @type {string} */ url, /** @type {number} */ i) => `${url}${url.includes('?') ? '&' : '?'}cache-part=${i}`;
const indexKey = (/** @type {string} */ url) => `${url}${url.includes('?') ? '&' : '?'}cache-parts`;

/** The cached file as a Blob (one entry or its parts), or null. @param {Cache} cache @param {string} url */
async function cachedBlob(cache, url) {
  const whole = await cache.match(url);
  if (whole) return whole.blob();
  const index = await cache.match(indexKey(url));
  if (!index) return null;
  const { parts } = await index.json();
  const blobs = [];
  for (let i = 0; i < parts; i++) {
    const part = await cache.match(partKey(url, i));
    if (!part) return null;
    blobs.push(await part.blob());
  }
  return new Blob(blobs);
}

/** Whether a file is already complete in the cache. @param {string} url */
export async function isCached(url) {
  if (!('caches' in self)) return false;
  const cache = await caches.open(CACHE);
  return Boolean((await cache.match(url)) || (await cache.match(indexKey(url))));
}

/**
 * Small files (up to about 100 MB): from the cache, or downloaded and then cached.
 * @param {string} url
 * @param {(p: { loaded: number, total: number }) => void} [progress]
 */
export async function fetchCached(url, progress) {
  const cache = 'caches' in self ? await caches.open(CACHE) : null;
  const cached = cache ? await cachedBlob(cache, url) : null;
  if (cached) return new Uint8Array(await cached.arrayBuffer());
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  const bytes = await readResponse(response, progress);
  try {
    await cache?.put(url, new Response(bytes));
  } catch (error) {
    // A full disk only means the file downloads again next time.
    console.warn(`Could not keep ${url} in the cache:`, error);
  }
  return bytes;
}

/**
 * Large files: downloaded into the cache in parts (HTTP range requests; Hugging Face and GitHub Pages
 * answer them), returned as a Blob that stays on disk instead of in memory.
 * @param {string} url
 * @param {(p: { loaded: number, total: number }) => void} [progress]
 */
export async function fetchCachedBlob(url, progress) {
  const cache = 'caches' in self ? await caches.open(CACHE) : null;
  if (cache) {
    try {
      const done = await cachedBlob(cache, url);
      if (done) return done;
      await storeInParts(cache, url, progress);
      const blob = await cachedBlob(cache, url);
      if (blob) return blob;
    } catch (error) {
      // The browser may refuse to keep the file; the model can still run from memory.
      console.warn(`Could not keep ${url} in the cache:`, error);
    }
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return new Blob([await readResponse(response, progress)]);
}

/** @param {Cache} cache @param {string} url @param {(p: { loaded: number, total: number }) => void} [progress] */
async function storeInParts(cache, url, progress) {
  const first = await fetch(url, { headers: { Range: `bytes=0-${PART_BYTES - 1}` } });
  if (!first.ok || !first.body) throw new Error(`HTTP ${first.status} for ${url}`);
  const range = /\/(\d+)$/.exec(first.headers.get('content-range') ?? '');
  let loaded = 0;
  const counted = (/** @type {ReadableStream<Uint8Array>} */ body, /** @type {number} */ total) =>
    new Response(body.pipeThrough(new TransformStream({
      transform(chunk, controller) {
        loaded += chunk.byteLength;
        progress?.({ loaded, total });
        controller.enqueue(chunk);
      },
    })));
  if (first.status !== 206 || !range) {
    // The server sends no parts: keep the whole file as one entry.
    await cache.put(url, counted(first.body, 0));
    return;
  }
  const total = Number(range[1]);
  const parts = Math.ceil(total / PART_BYTES);
  for (let i = 0; i < parts; i++) {
    const start = i * PART_BYTES;
    const end = Math.min(total, start + PART_BYTES) - 1;
    if (await cache.match(partKey(url, i))) {
      // Already stored during an earlier, interrupted download.
      if (i === 0) await first.body.cancel();
      loaded += end - start + 1;
      progress?.({ loaded, total });
      continue;
    }
    const response = i === 0 ? first : await fetch(url, { headers: { Range: `bytes=${start}-${end}` } });
    if (response.status !== 206 || !response.body) throw new Error(`HTTP ${response.status} for part ${i + 1} of ${url}`);
    await cache.put(partKey(url, i), counted(response.body, total));
  }
  await cache.put(indexKey(url), new Response(JSON.stringify({ parts, bytes: total })));
}

/** Delete every file this project cached. */
export async function clearCache() {
  if ('caches' in self) await caches.delete(CACHE);
}
