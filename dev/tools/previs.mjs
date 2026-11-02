#!/usr/bin/env node
// A dev page's animated shot rendered frame by frame, headless, then cut into a video (CS-030, the descent, 2026-10-12): serves the
// repo, opens the page, calls window.frame(t) at 24 fps to window.DUR, screenshots the page (its HTML readouts included), and ffmpeg
// makes dev/shots/<name>.mp4.   node dev/tools/previs.mjs dev/maps/shore.html [--q v=2] [--name shore_descent2] [--fps 24] [--stills 0,4.5]
// (stills: PNGs at those times; a page with window.soundtrack() gets its sound rendered too, an OfflineAudioContext's take, in the mp4)
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { playwright } from '../headless.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SHOTS = path.join(ROOT, 'dev', 'shots');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const rel = args.find((a) => !a.startsWith('--') && a.endsWith('.html')) || 'dev/maps/shore.html', name = opt('--name', path.basename(rel, '.html') + '_descent'), q = opt('--q', ''), fps = +opt('--fps', 24);
const stills = String(opt('--stills', '')).split(',').filter(Boolean).map(Number), dir = path.join(SHOTS, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; res.end(); return; }
  res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const pw = playwright(); // (through dev/headless.mjs: queued, muted, headless, out of the Dock, backstage while the user plays)
const br = await pw.chromium.launch({ headless: true, args: ['--disable-features=AudioServiceOutOfProcess', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] }), pg = await br.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(`http://127.0.0.1:${server.address().port}/${rel}${q ? '?' + q : ''}`); await pg.waitForFunction(() => window.__ready && window.frame, null, { timeout: 90000 });
const dur = await pg.evaluate(() => window.DUR), n = Math.round(dur * fps) + 1;
for (let i = 0; i < n; i++) { await pg.evaluate((t) => window.frame(t), i / fps); await pg.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.png`) }); }
for (const t of stills) { await pg.evaluate((t) => window.frame(t), t); await pg.screenshot({ path: path.join(SHOTS, `${name}_t${t}.png`) }); }
let wav = null; if (await pg.evaluate(() => !!window.SOUND)) { const r = await pg.evaluate(() => window.soundtrack()), pcm = Buffer.from(r.b64, 'base64'), hd = Buffer.alloc(44);
  hd.write('RIFF', 0); hd.writeUInt32LE(36 + pcm.length, 4); hd.write('WAVEfmt ', 8); hd.writeUInt32LE(16, 16); hd.writeUInt16LE(1, 20); hd.writeUInt16LE(2, 22); hd.writeUInt32LE(r.sr, 24); hd.writeUInt32LE(r.sr * 4, 28); hd.writeUInt16LE(4, 32); hd.writeUInt16LE(16, 34); hd.write('data', 36); hd.writeUInt32LE(pcm.length, 40);
  wav = path.join(dir, 'sound.wav'); fs.writeFileSync(wav, Buffer.concat([hd, pcm])); }
await br.close(); server.close();
const mp4 = path.join(SHOTS, name + '.mp4'), ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%04d.png'), ...(wav ? ['-i', wav, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4], { encoding: 'utf8' });
console.log(JSON.stringify({ frames: n, seconds: dur, video: ff.status === 0 ? path.relative(ROOT, mp4) : 'ffmpeg failed: ' + ff.stderr.slice(0, 300), stills: stills.map((t) => `dev/shots/${name}_t${t}.png`), errs: errs.slice(0, 5) }, null, 1));
