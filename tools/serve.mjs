// A small local web server, with no packages to install.
// Run it with:  node tools/serve.mjs                       the site/ folder at http://localhost:8000
//               node tools/serve.mjs handbook/examples     another folder
//               node tools/serve.mjs site 3000             another port
// Browsers block workers, modules and model downloads on pages opened as file://, so the site must
// come from a server, even on your own computer. Stop the server with Ctrl+C.

import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const folder = args.find((a) => !/^\d+$/.test(a)) ?? 'site';
const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)), folder);
const PORT = Number(args.find((a) => /^\d+$/.test(a))) || 8000;

// The type of each file tells the browser what to do with it. Wrong types break modules and wasm.
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.gguf': 'application/octet-stream',
  '.bin': 'application/octet-stream',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', `http://localhost:${PORT}`);
  let path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
  // Refuse paths that try to leave the site folder (for example /../secret.txt).
  if (path !== ROOT && !path.startsWith(ROOT + sep)) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  try {
    if (statSync(path).isDirectory()) path = join(path, 'index.html');
    const size = statSync(path).size;
    response.writeHead(200, {
      'Content-Type': TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': size,
      'Cache-Control': 'no-store', // always serve the newest version while you work
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(path).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end(`Not found: ${url.pathname}`);
  }
});

server.on('error', (error) => {
  if (/** @type {NodeJS.ErrnoException} */ (error).code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is in use. Try another one: node tools/serve.mjs ${folder} ${PORT + 1}`);
  } else {
    console.error(error);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`Serving ${ROOT}`);
  console.log(`Open http://localhost:${PORT} in your browser. Stop with Ctrl+C.`);
});
