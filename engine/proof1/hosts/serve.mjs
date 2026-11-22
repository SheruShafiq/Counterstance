// A small local server for the proof: serves engine/proof1 (scene, lib, three.js from node_modules) and saves results that a
// host POSTs to /save. Hosts without a file system (a browser tab, Mystral) save through it.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const coreRoot = path.resolve(root, '..', 'core');
const port = +(process.env.PORT || 8790);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };

export function saveResult(name, body) {
  const dir = path.join(root, 'results');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${name.replace(/[^\w.-]/g, '_')}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(file, typeof body === 'string' ? body : JSON.stringify(body, null, 1));
  return file;
}

export function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'POST' && url.pathname === '/save') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => { const f = saveResult(url.searchParams.get('name') || 'result', body); console.log('saved ' + f); res.end('ok'); });
      return;
    }
    // /core/ is the engine core's folder (its JavaScript bridge and its WebAssembly build); everything else is the proof's
    const p = decodeURIComponent(url.pathname);
    const base = p.startsWith('/core/') ? coreRoot : root;
    const file = path.normalize(path.join(base, p.startsWith('/core/') ? p.slice(5) : p));
    if (!file.startsWith(base)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await serve();
  console.log(`proof 1 at http://localhost:${port}/hosts/browser/index.html`);
}
