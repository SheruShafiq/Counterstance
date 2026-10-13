// Dev-only static server, dev/serve.py's twin in Node (2026-10-06, night): the browser pane's preview launches Xcode's python3, which
// macOS won't let read ~/Documents ("Operation not permitted"), so the pane fell back to the deployed site; the user: "Test it local my
// guy". Same behaviour: nothing cached (a stale js/*.js mixed with a fresh one fails in confusing ways), POST /shot?name=x with a data URL
// writes dev/shots/x.png (dev/harness.js __shot), /lab opens the game with the Lab panel.
//   node dev/serve.mjs [port] [--open]     (.claude/launch.json: "counterstance-node"; `npm run dev` = port 8770 + opens the browser)
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SHOTS = path.join(ROOT, 'dev', 'shots'), PORT = +(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 8765);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const LAB_TAG = '<script type="module" src="/dev/lab/lab.js"></script>';
fs.mkdirSync(SHOTS, { recursive: true });
http.createServer((req, res) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp'); // isolated, as the live site (vercel.json): shared memory for the worker threads (js/jobs.js)
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/shot') {
    const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => {
      const body = Buffer.concat(ch).toString(), name = path.basename(url.searchParams.get('name') || 'shot').replace(/\.png$/, '');
      fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(body.slice(body.indexOf(',') + 1), 'base64')); res.end('ok');
    }); return;
  }
  if (req.method === 'POST' && url.pathname === '/moment') { // a moment saved from the game on localhost (js/replay.js, CS-232): straight into dev/moments/
    const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => { const dir = path.join(ROOT, 'dev', 'moments'); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, path.basename(url.searchParams.get('name') || 'cs-moment') + '.json'), Buffer.concat(ch)); res.end('ok'); }); return;
  }
  if (url.pathname === '/lab' || url.pathname === '/lab/') { res.setHeader('Content-Type', TYPES['.html']); res.setHeader('Cache-Control', 'no-store'); res.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('</body>', LAB_TAG + '\n</body>')); return; }
  let p = path.join(ROOT, decodeURIComponent(url.pathname)); if (p.endsWith(path.sep) || p.endsWith('/')) p = path.join(p, 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; res.end(); return; }
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res);
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy (another session's server?): try  npm run dev -- ${PORT + 1}` : e.message); process.exit(1); })
  .listen(PORT, () => { const u = `http://localhost:${PORT}`; console.log(`Counterstance on ${u}  (no cache; /lab for the Lab)`); if (process.argv.includes('--open')) spawn('open', [u], { stdio: 'ignore' }).unref(); });
