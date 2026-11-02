#!/usr/bin/env node
// The descent's previs from the title (CS-030, 2026-10-13, the user: "the beginning has to transition from Pluto's position during the
// title screen, so you click new game and the transition begins right into the background"; "the soundtrack and sfx work needs to match
// the ... interstellar feel that we have for the intro slowly fading into the track I selected for the openning section"):
//   1. the real game's title, at its menu, then the title's own camera off the menu and down to 200 km (js/title.js ?devdescent);
//   2. dev/maps/shore.html?v=2&start=title from 200 km to the street, crossfaded in at the first haze layer;
//   3. in through his window into white, and the Birth memory itself (dev/scenarios/descent-birth.js), faded in from the white;
//   4. the score in the title's instruments (shore.html window.score), and music/juvenile affection.mp3 a second into the birth, building
//      slowly (the user, 2026-10-13: "give player like 1 second to settle in and realise they are looking at a child birth and the track
//      slowly builds in").
//   node dev/tools/descent.mjs   →  dev/shots/descent_title.mp4 (+ stills dev/shots/descent_title_*.png)
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { open, playwright } from '../headless.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SHOTS = path.join(ROOT, 'dev', 'shots'), FPS = 24, TC = 1.0, XF = 0.25;
const dir = path.join(SHOTS, 'descent_title'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'a'), { recursive: true }); fs.mkdirSync(path.join(dir, 'b'), { recursive: true }); fs.mkdirSync(path.join(dir, 'c'), { recursive: true });
const frame = (sub, i) => path.join(dir, sub, `f${String(i).padStart(4, '0')}.png`), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const RO = (tt, km, TOT) => { const yr = 7755.42 - 19.72 * Math.min(1, tt / TOT); return `t   = ${yr.toFixed(4)} y\nalt = ${km >= 10 ? km.toFixed(0) : km.toFixed(2)} km\nlat = 11.02 N  lon = 163.40 E`; };

// ── 1. the title ──
const G = await open({ path: '/?devdescent', w: 1600, h: 900, gpu: true }), p = G.page;
await p.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready, null, { timeout: 90000 });
await p.evaluate(() => { WhatsNew.close && WhatsNew.close(); Settings.set('skipIntro', true); });
await p.keyboard.press('KeyK'); await wait(8000); await p.evaluate(() => { const n = document.getElementById('news'); if (n) n.hidden = true; });
await p.evaluate(() => { const d = document.createElement('div'); d.id = 'ro2'; d.style.cssText = 'position:fixed;left:34px;top:28px;z-index:99;font:15px/1.55 ui-monospace,Menlo,monospace;color:#f2f1ec;letter-spacing:.06em;text-shadow:0 0 6px rgba(255,255,255,.35);white-space:pre;opacity:0;pointer-events:none'; document.body.appendChild(d); });
await p.screenshot({ path: frame('a', 0) }); const nMenu = Math.round(TC * FPS); for (let i = 1; i < nMenu; i++) fs.copyFileSync(frame('a', 0), frame('a', i));
const Tt = await p.evaluate(() => window.__TD.start()), TF = Math.log(20000 / 3) / 0.627, TOT = Tt + TF - 1.5, nT = Math.round(Tt * FPS);
for (let i = 0; i <= nT; i++) { const t = i / FPS, r = await p.evaluate((t) => window.__TD.set(t), t);
  await p.evaluate(([txt, op]) => { const d = document.getElementById('ro2'); d.textContent = txt; d.style.opacity = op; }, [RO(t, r.alt_km, TOT), String(Math.max(0, Math.min(1, (t - 0.7) / 0.5)))]);
  await p.screenshot({ path: frame('a', nMenu + i) }); }
const errsA = G.errs.slice(0, 3); await G.close();

// ── 2. the shore, from 200 km (a quarter second early, for the crossfade) ──
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; res.end(); return; } res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const pw = playwright(); // (through dev/headless.mjs: queued, muted, headless, out of the Dock, backstage while the user plays)
const br = await pw.chromium.launch({ headless: true, args: ['--disable-features=AudioServiceOutOfProcess', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] }), pg = await br.newPage({ viewport: { width: 1600, height: 900 } }); const errsB = []; pg.on('pageerror', (e) => errsB.push(e.message));
await pg.goto(`http://127.0.0.1:${server.address().port}/dev/maps/shore.html?v=2&start=title&toff=${Tt}`); await pg.waitForFunction(() => window.__ready && window.frame2, null, { timeout: 90000 });
const TM = await pg.evaluate(() => window.TIMES()), nB = Math.round((TM.DUR2 + XF) * FPS);
for (let i = 0; i <= nB; i++) { await pg.evaluate((t) => window.frame(t), i / FPS - XF); await pg.screenshot({ path: frame('b', i) }); }
// ── 3. the score ──
const th = TC + Tt, T = th + TM.DUR2, sc = await pg.evaluate((o) => window.score(o), { tc: TC, th, td: th + TM.T_DOME, tl: TM.HAZE_T.filter((x) => x >= 0).map((x) => th + x), T });
await br.close(); server.close();
// ── the birth, from the game itself ──
const BIRTH = 9, rb = spawnSync('node', [path.join(ROOT, 'dev/tools/run.mjs'), path.join(ROOT, 'dev/scenarios/descent-birth.js'), '--size', '1600x900', '--arg', 'sec=' + BIRTH], { encoding: 'utf8', cwd: ROOT });
if (!/"errs": \[\]/.test(rb.stdout)) throw new Error('the birth failed: ' + rb.stdout.slice(0, 600));
for (let i = 0; i < BIRTH * 24; i++) fs.renameSync(path.join(SHOTS, `descent_birth_${String(i).padStart(4, '0')}.png`), frame('c', i));
const pcm = Buffer.from(sc.b64, 'base64'), hd = Buffer.alloc(44); hd.write('RIFF', 0); hd.writeUInt32LE(36 + pcm.length, 4); hd.write('WAVEfmt ', 8); hd.writeUInt32LE(16, 16); hd.writeUInt16LE(1, 20); hd.writeUInt16LE(2, 22); hd.writeUInt32LE(sc.sr, 24); hd.writeUInt32LE(sc.sr * 4, 28); hd.writeUInt16LE(4, 32); hd.writeUInt16LE(16, 34); hd.write('data', 36); hd.writeUInt32LE(pcm.length, 40);
const wav = path.join(dir, 'score.wav'); fs.writeFileSync(wav, Buffer.concat([hd, pcm]));
// ── 4. cut: the two clips crossfaded at the hand-over; the score, and the song from the glass ──
const ff = (a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.slice(0, 400)); };
const A = path.join(dir, 'a.mp4'), B = path.join(dir, 'b.mp4'), V = path.join(dir, 'v.mp4'), out = path.join(SHOTS, 'descent_title.mp4'), durA = (nMenu + nT + 1) / FPS;
ff(['-framerate', String(FPS), '-i', path.join(dir, 'a', 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', A]);
ff(['-framerate', String(FPS), '-i', path.join(dir, 'b', 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', B]);
const C = path.join(dir, 'c.mp4'), AB = path.join(dir, 'ab.mp4');
ff(['-framerate', String(FPS), '-i', path.join(dir, 'c', 'f%04d.png'), '-vf', 'fade=t=in:st=0:d=0.8:color=0xf6f3ec', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', C]);
ff(['-i', A, '-i', B, '-filter_complex', `[0][1]xfade=transition=fade:duration=${XF}:offset=${(durA - XF).toFixed(3)}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', AB]);
ff(['-i', AB, '-i', C, '-filter_complex', '[0][1]concat=n=2:v=1:a=0', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', V]);
const song = path.join(ROOT, 'music', 'juvenile affection.mp3'), sd = Math.round((T + 1.0) * 1000); // (the birth starts at T; the song a second in)
ff(['-i', V, '-i', wav, '-i', song, '-filter_complex', `[1]volume=0dB[s];[2]adelay=${sd}|${sd},afade=t=in:st=${(sd / 1000).toFixed(2)}:d=6,volume=2dB[m];[s]apad[sp];[sp][m]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.9[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', out]);
for (const [k, t] of [['menu', 0.5], ['click', TC + 0.6], ['fall', TC + Tt * 0.5], ['handover', th], ['gate', th + 3], ['town', th + 7], ['glass', th + TM.T_DOME], ['street', T - 3.2], ['window', T - 0.6], ['birth1', T + 1], ['birth5', T + 5]]) ff(['-ss', t.toFixed(2), '-i', out, '-frames:v', '1', path.join(SHOTS, `descent_title_${k}.png`)]);
console.log(JSON.stringify({ video: path.relative(ROOT, out), title_s: +Tt.toFixed(2), total_s: +T.toFixed(2), glass_s: +(th + TM.T_DOME).toFixed(2), birth_s: +T.toFixed(2), song_s: +(T + 1).toFixed(2), errs: [...errsA, ...errsB] }, null, 1));
