// The game served as it is, with one script added to its page when the address asks for our engine core (?core=1): the game, played,
// drawn by the core (engine/live/hook.js). Nothing of the game changes; without ?core=1 the page is the game's own.
//   node engine/live/serve.mjs [port]        then   http://localhost:8790/?gpu=1&core=1
// Build the core for the browser first: bash engine/core/build-web.sh
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bin': 'application/octet-stream' };
const HOOK = '<script type="module" src="/engine/live/hook.js"></script>';

export function liveServer() {
  return http.createServer((req, res) => {
    // isolated, as the live site (vercel.json): the game's worker threads share memory
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cache-Control', 'no-store');
    const url = new URL(req.url, 'http://x');
    let p = path.join(ROOT, decodeURIComponent(url.pathname));
    if (p.endsWith('/') || p.endsWith(path.sep)) p = path.join(p, 'index.html');
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; res.end(); return; }
    res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream');
    if (p === path.join(ROOT, 'index.html') && url.searchParams.get('core') === '1') {
      // after the import map (a module may only load once the map is in), before the game's boot
      const html = fs.readFileSync(p, 'utf8');
      if (!html.includes('<!--BOOT-->')) console.warn('[live] the game\'s page has no <!--BOOT--> mark: the core is not put in');
      res.end(html.replace('<!--BOOT-->', '<!--BOOT-->\n' + HOOK)); return;
    }
    fs.createReadStream(p).pipe(res);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = +(process.argv[2] || 8790);
  liveServer().listen(port, () => console.log(`the game on our core: http://localhost:${port}/?gpu=1&core=1   (the game as it is: http://localhost:${port}/?gpu=1)`));
}
