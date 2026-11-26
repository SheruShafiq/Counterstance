// Dev-only static server, dev/serve.py's twin in Node (2026-10-06, night): the browser pane's preview launches Xcode's python3, which
// macOS won't let read ~/Documents ("Operation not permitted"), so the pane fell back to the deployed site; the user: "Test it local my
// guy". Same behaviour: nothing cached (a stale js/*.js mixed with a fresh one fails in confusing ways), POST /shot?name=x with a data URL
// writes dev/shots/x.png (dev/harness.js __shot), /lab opens the game with the Lab panel.
//   node dev/serve.mjs [port] [--open]     (.claude/launch.json: "counterstance-node"; `npm run dev` = port 8770 + opens the browser;
//   `npm run dev -- 8771` for another port: npm appends it after the script's own 8770, the last number wins, 2026-10-24)
import './tools/hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SHOTS = path.join(ROOT, 'dev', 'shots'), PORT = +(process.argv.slice(2).findLast((a) => /^\d+$/.test(a)) || 8765);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wav': 'audio/wav', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const LAB_TAG = '<script type="module" src="/dev/lab/lab.js"></script>';
fs.mkdirSync(SHOTS, { recursive: true });
// js/defaults.js: { settings, tune } as JSON inside the script; set: a null takes the key out (back to the code's number); fill: only where nothing is yet
const DEFAULTS_JS = path.join(ROOT, 'js', 'defaults.js'), DEFAULTS_RE = /(const SHARED_DEFAULTS = )(\{[\s\S]*\})(;\s*)$/;
function writeDefaults({ set = {}, fill = {} }) {
  const src = fs.readFileSync(DEFAULTS_JS, 'utf8'), m = src.match(DEFAULTS_RE); if (!m) throw new Error('js/defaults.js: no SHARED_DEFAULTS object');
  const cur = JSON.parse(m[2]);
  for (const ns of ['settings', 'tune']) {
    const o = cur[ns] = cur[ns] || {};
    for (const [k, v] of Object.entries(set[ns] || {})) { if (v === null) delete o[k]; else o[k] = v; }
    for (const [k, v] of Object.entries(fill[ns] || {})) if (!(k in o) && v !== null) o[k] = v;
    cur[ns] = Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b))); // (sorted: a quiet git diff)
  }
  const out = src.replace(DEFAULTS_RE, (_, a, __, c) => a + JSON.stringify(cur, null, 2) + c);
  if (out !== src) { fs.writeFileSync(DEFAULTS_JS, out); console.log('js/defaults.js:', JSON.stringify({ ...set, fill: Object.keys(fill.settings || {}).length + Object.keys(fill.tune || {}).length ? fill : undefined })); }
  return cur;
}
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
  if (req.method === 'POST' && url.pathname === '/perf') { // the F3 overlay's report (js/hud.js Perf.copy, CS-139): appended to dev/perf/<date>-<device>.txt, which the digest reads
    const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => { const body = Buffer.concat(ch).toString().slice(0, 20000), dev = (body.match(/^device: (.+)$/m) || [, 'unknown'])[1].replace(/[^\w.@-]+/g, '-'), dir = path.join(ROOT, 'dev', 'perf'); fs.mkdirSync(dir, { recursive: true });
      fs.appendFileSync(path.join(dir, `${new Date().toISOString().slice(0, 10)}-${dev}.txt`), (body.endsWith('\n') ? body : body + '\n') + `load: ${os.loadavg().map((v) => v.toFixed(1)).join(' ')} (the Mac's 1/5/15 min; above ~10 the numbers are noise: memory measure-perf-on-quiet-mac)\n`); res.end('ok'); }); return;
  }
  if (req.method === 'GET' && url.pathname === '/moments') { // the moments saved here, newest first, for the game's own list (js/theatre.js: Pause → Watch a moment)
    const dir = path.join(ROOT, 'dev', 'moments'), out = [];
    try { for (const f of fs.readdirSync(dir)) { if (!f.endsWith('.json')) continue; const st = fs.statSync(path.join(dir, f)); let m = {}; try { m = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { /* unreadable: listed by name */ }
      out.push({ name: f, at: st.mtimeMs, size: st.size, note: m.note || '', hero: m.hero || '', mode: m.mode || '', secs: m.segs ? Math.round(m.segs.reduce((a, g) => { const f = g.f || [], d = f.slice(1).map((r, i) => r[0] - f[i][0]).sort((x, y) => x - y); return a + (d.length ? f.length * d[d.length >> 1] / 1000 : 0); }, 0)) : 0 }); } } catch (e) { /* no folder yet */ } // (secs: the frames times their typical interval: a 120 Hz screen records twice the frames, and the clock runs on through pauses)
    out.sort((a, b) => b.at - a.at); res.setHeader('Content-Type', TYPES['.json']); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(out)); return;
  }
  if (req.method === 'POST' && url.pathname === '/defaults') { // a setting or a Tuning number changed in play on localhost (js/input.js DefaultsSync): into js/defaults.js
    const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => {
      try { res.setHeader('Content-Type', TYPES['.json']); res.end(JSON.stringify(writeDefaults(JSON.parse(Buffer.concat(ch).toString())))); } catch (e) { res.statusCode = 400; res.end(String(e.message)); }
    }); return;
  }
  if (url.pathname === '/lab' || url.pathname === '/lab/') { res.setHeader('Content-Type', TYPES['.html']); res.setHeader('Cache-Control', 'no-store'); res.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('</body>', LAB_TAG + '\n</body>')); return; }
  let p = path.join(ROOT, decodeURIComponent(url.pathname)); if (p.endsWith(path.sep) || p.endsWith('/')) p = path.join(p, 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; res.end(); return; }
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res);
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy (another session's server?): try  npm run dev -- ${PORT + 1}` : e.message); process.exit(1); })
  .listen(PORT, () => { const u = `http://localhost:${PORT}`; console.log(`Counterstance on ${u}  (no cache; /lab for the Lab)`); if (process.argv.includes('--open')) spawn('open', [u], { stdio: 'ignore' }).unref(); });
