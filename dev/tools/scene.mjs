#!/usr/bin/env node
// A dev three.js page's views drawn headless (CS-030: the shore of Tombaugh, 2026-10-12): serves the repo, opens the page, calls its
// window.draw(k) for each of window.VIEWS, saves dev/shots/<name>_v<k>.png.   node dev/tools/scene.mjs dev/maps/shore.html
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwright } from '../headless.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SHOTS = path.join(ROOT, 'dev', 'shots');
const rel = process.argv[2] || 'dev/maps/shore.html', name = path.basename(rel, '.html');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; res.end(); return; }
  res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const pw = playwright(); // (through dev/headless.mjs: queued, muted, headless, out of the Dock, backstage while the user plays)
const br = await pw.chromium.launch({ headless: true, args: ['--disable-features=AudioServiceOutOfProcess', '--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] }), pg = await br.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://127.0.0.1:${server.address().port}/${rel}`); await pg.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const views = await pg.evaluate(() => Object.keys(window.VIEWS)), out = [];
for (const k of views) { const label = await pg.evaluate((k) => window.draw(k), k); const f = path.join(SHOTS, `${name}_v${k}.png`); await (await pg.$('canvas')).screenshot({ path: f }); out.push({ k, label, file: path.relative(ROOT, f) }); }
await br.close(); server.close(); console.log(JSON.stringify({ out, errs: errs.slice(0, 5) }, null, 1));
