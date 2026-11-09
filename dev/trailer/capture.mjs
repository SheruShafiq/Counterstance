// Dev-only: record one trailer shot, frame-locked, with the game's own sound.
//   node dev/trailer/capture.mjs dev/trailer/shots/<shot>.js [outDir]
// The game is stepped on a fake clock at 60 fps while its WebAudio graph renders into an
// OfflineAudioContext that is suspended at every frame, so each frame's sounds land on that frame.
// Frames are piped to ffmpeg (x264, near-lossless); the sound is written as a 48 kHz float WAV.
// Needs: the dev server serving this tree (python dev/serve.py 8767; GAME_PORT for another port), Playwright (PLAYWRIGHT_DIR), FFMPEG.
import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { playwright } from '../headless.mjs';
const pw = playwright(); // (through dev/headless.mjs: muted, headless, out of the Dock, queued; frame-locked, so backstage changes nothing)
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const shotFile = process.argv[2], name = path.basename(shotFile, '.js');
const outDir = process.argv[3] || path.join(HERE, 'out', process.env.DRY ? 'dry' : 'raw'); // a dry run never touches the takes
fs.mkdirSync(outDir, { recursive: true });
const W = +(process.env.W || 1920), H = +(process.env.H || 1080);
// the served tree must be this one (2026-11-09, the prologue lane: 8767 on the PC served another tree, so a take meant for main measured
// -9.8 LUFS against main's -12.9): every js/ file on the server is compared with this tree's before the browser starts. GAME_PORT
// points at another server; ANYTREE=1 takes whatever is served, on purpose
const GPORT = +(process.env.GAME_PORT || 8767), GAME = 'http://localhost:' + GPORT + '/', ROOT = path.resolve(HERE, '..', '..');
if (!process.env.ANYTREE) {
  if (!(await fetch(GAME + 'index.html').then((r) => r.ok, () => false))) { console.error('no game server at ' + GAME + ': python dev/serve.py ' + GPORT + ' ' + ROOT); process.exit(2); }
  const off = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'))) { const t = await fetch(GAME + 'js/' + f).then((r) => (r.ok ? r.text() : null), () => null); if (t !== fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')) off.push(f); }
  if (off.length) { console.error('the server at ' + GAME + ' serves another tree than ' + ROOT + ' (' + off.length + ' js files differ: ' + off.slice(0, 5).join(', ') + '); serve this one (python dev/serve.py ' + GPORT + ' ' + ROOT + '), set GAME_PORT, or ANYTREE=1 to take it anyway'); process.exit(2); }
}
let PORT = 8790 + Math.floor(Math.random() * 100);
// SCALE=2 (v5, 2026-11-06, learned from the p(doom) video's true-4K export): the game's own Ultra preset at its own 2160p resolution on a
// 2× display, a true 3840×2160 frame with the HUD drawn at 2× (hud.js DPR), the layout still 1920×1080; the 1080p cut is then supersampled
const SCALE = Math.max(1, Math.min(2, +(process.env.SCALE || 1)));

const WIN = process.platform === 'win32', NICE = !WIN, ENC = process.env.ENC || (WIN ? 'h264_nvenc' : 'h264_videotoolbox');
let ff = null, frames = 0, audio = null;
const startFF = () => {
  // the Mac's hardware encoder (2026-10-12: libx264 here ran ~16 fps and held every frame up); X264=1 for the software one
  // (Windows: ENC=h264_nvenc by default, no nice; env.sh sets none of this on the Mac, where the defaults are unchanged)
  ff = spawn(NICE ? 'nice' : FFMPEG, [...(NICE ? ['-n', '19', FFMPEG] : []), '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-',
    ...(process.env.X264 ? ['-c:v', 'libx264', '-preset', 'medium', '-crf', '12'] : ['-c:v', ENC, ...(ENC === 'h264_nvenc' ? ['-preset', 'p7', '-tune', 'hq'] : []), '-b:v', SCALE > 1 ? '160M' : '45M']), '-pix_fmt', 'yuv420p', path.join(outDir, name + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
};
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Headers', '*'); res.end(); return; }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    if (req.url.startsWith('/frame')) { if (!ff) startFF(); frames++; ff.stdin.write(body, () => res.end('ok')); return; }
    if (req.url.startsWith('/audio')) { audio = body; res.end('ok'); return; }
    if (req.url.startsWith('/still')) { fs.writeFileSync(path.join(outDir, name + '_' + req.url.split('n=')[1] + '.jpg'), body); res.end('ok'); return; }
    res.end('?');
  });
});
// a port another program holds is passed over (2026-11-06: 8888 was taken and a take died at its first line)
for (let i = 0; ; i++) {
  try { await new Promise((r, j) => { server.once('error', j); server.listen(PORT, '127.0.0.1', () => { server.off('error', j); r(); }); }); break; }
  catch (e) { if (e.code !== 'EADDRINUSE' || i > 20) throw e; PORT = 8790 + Math.floor(Math.random() * 200); }
}

// one recording at a time on this machine (2026-10-12: parallel runs and orphaned browsers made the user's Mac unusable): a lock file
// with this process's pid; a stale lock (its process gone) is taken over
const LOCK = path.join(HERE, 'out', '.capture.lock');
try { const old = +fs.readFileSync(LOCK, 'utf8'); if (old && old !== process.pid) { try { process.kill(old, 0); console.log(`another recording is running (pid ${old}); not starting`); process.exit(2); } catch (e) { /* stale */ } } } catch (e) { /* no lock */ }
fs.writeFileSync(LOCK, String(process.pid));
const browser = await pw.chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-angle=' + (process.env.ANGLE || (WIN ? 'd3d11' : 'metal')), '--enable-gpu', '--ignore-gpu-blocklist'] });
// the browser never outlives this process: closed on any exit, a kill, a timeout's SIGTERM, or a crash; a watchdog ends a run that hangs
let closing = false;
const shutdown = async (code = 1) => { if (closing) return; closing = true; try { fs.unlinkSync(LOCK); } catch (e) {} try { await browser.close(); } catch (e) {} try { browser.process && browser.process() && browser.process().kill('SIGKILL'); } catch (e) {} if (ff) try { ff.kill('SIGKILL'); } catch (e) {} process.exit(code); };
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => shutdown(130));
process.on('uncaughtException', (e) => { console.log('fatal', e && e.message); shutdown(1); });
process.on('unhandledRejection', (e) => { console.log('fatal', e && e.message); shutdown(1); });
setTimeout(() => { console.log('watchdog: over ' + (process.env.MAXMIN || 20) + ' min, stopping'); shutdown(3); }, (+process.env.MAXMIN || 20) * 60000).unref();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
page.on('pageerror', (e) => console.log('pageerror', e.message));
page.on('console', (m) => { if (['error', 'log', 'warning'].includes(m.type())) console.log('page:', m.text().slice(0, 400)); });
// a clean profile every time: the settings a trailer wants (no hints, full effects), nothing the user saved
await page.addInitScript((scale) => {
  localStorage.clear();
  // at SCALE 2 the graphics are pinned (gfx.js: Ultra, what the first launch picks on this PC's GPU, and 2160p): without a chosen preset
  // the first launch sets 1440p, a 2560×1440 canvas on the 2× page
  const gfx = scale > 1 ? { gfxPreset: 3, aa: 2, bloomQ: 2, clothSim: true, bodies: 20, rubble: 1200, decals: 1.25, resH: 6 } : {};
  // rain 0: no rain/wind bed in a shot's sound (one ambience runs under the whole cut); newsAtLaunch off: no What's new panel over the title
  // (_m3 and _m5 too since 2026-11-06: without the marks, input.js's DefaultsSync.load drops every shared key here, so hints and rain
  // came back on; partner off: the solo campaign's stand-in would join every take in a place)
  localStorage.setItem('cs3_settings_v1', JSON.stringify({ _m2: 1, _m3: 1, _m5: 1, hints: false, rain: 0, cinematic: true, newsAtLaunch: false, partner: false, ...gfx }));
  // requestAnimationFrame from the first script on: callbacks wait for the recorder's clock (lib.js runs them each step), so a loop
  // that started at load (the title's) is still alive when recording begins
  window.__rafQ = []; window.requestAnimationFrame = (f) => { window.__rafQ.push(f); return window.__rafQ.length; };
}, SCALE);
// a whole-page frame (the title's HTML over its canvas)
await page.exposeFunction('__screen', async () => { const b = await page.screenshot({ type: 'jpeg', quality: 93 }); if (!ff) startFF(); frames++; await new Promise((r) => ff.stdin.write(b, r)); });
// ?shared: the user's defaults (js/defaults.js, what the live site plays: the town's light, the parry's glow, the hit-stop, the fov...);
// the harness skips them under Playwright unless asked (input.js DefaultsSync.init), so takes before 2026-11-06 played the code's numbers
const URL0 = GAME + (process.env.NOSHARED ? '' : '?shared');
await page.goto(URL0);
await page.waitForFunction(() => typeof Game !== 'undefined' && typeof Touch !== 'undefined' && typeof R !== 'undefined', null, { timeout: 60000 });
await page.evaluate(async (port) => { window.__CAP = 'http://127.0.0.1:' + port; await import('/dev/trailer/lib.js?v=' + Date.now()); }, PORT);
// PLAYER=1, as the player sees it (the QA reel, HQ 2026-11-07: week 1's reel took the 3D canvas alone, so the birth was grey mannequins
// and the title black): every frame is the whole page (the composer's output with the pencil, the title's own canvas, the HTML over them),
// and navigator.webdriver is unset once the game has booted, as the music lane's mu_* shots do, so what the harness skips plays: the
// descent's montage and its pencil (descent.js on()), the title's, the club's, the fight's, the story's music. The shared defaults never
// write from here (input.js DefaultsSync: a lazy writer on localhost once webdriver is off)
const PLAYER = !!process.env.PLAYER;
if (PLAYER) await page.evaluate(() => { DefaultsSync.on = false; Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false }); });
await page.addScriptTag({ content: fs.readFileSync(shotFile, 'utf8') });
if (PLAYER) console.log('player view', JSON.stringify(await page.evaluate(() => { const was = window.SHOT.hud; window.SHOT.hud = 'screen'; return { hud: was + ' -> screen', webdriver: navigator.webdriver }; })));
// the frame's real size and the graphics it ran at, in every log (a capture that fell back to a smaller canvas says so)
console.log('frame', JSON.stringify(await page.evaluate(() => { const g = document.getElementById('gl'), h = document.getElementById('hud'); return { gl: g.width + 'x' + g.height, hud: h.width + 'x' + h.height, pr: R.renderer.getPixelRatio(), resH: Settings.get('resH'), preset: Settings.get('gfxPreset'), aa: Settings.get('aa') }; })));
// co-op (SHOT.coop): a second page plays the partner, linked through the game's own Net (no matchmaker: the offer and answer are handed
// across here, as dev/town-coop.mjs does), and stepped one frame per recorded frame (window.__guestStep), so both clocks stay in lockstep
let guest = null;
if (await page.evaluate(() => !!(window.SHOT && window.SHOT.coop))) {
  guest = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  guest.on('pageerror', (e) => console.log('guest pageerror', e.message));
  guest.on('console', (m) => { if (['error', 'log'].includes(m.type())) console.log('guest:', m.text().slice(0, 300)); });
  await guest.goto(URL0);
  await guest.waitForFunction(() => typeof Game !== 'undefined' && typeof Touch !== 'undefined' && typeof R !== 'undefined', null, { timeout: 60000 });
  await guest.evaluate(async () => { window.__CAP = ''; await import('/dev/trailer/lib.js?v=' + Date.now()); R.render = () => {}; });
  await guest.addScriptTag({ content: fs.readFileSync(shotFile, 'utf8') });
  for (const p of [page, guest]) await p.evaluate(() => { Net.ICE = []; });
  const offer = await page.evaluate(() => Net.host()); const answer = await guest.evaluate((o) => Net.join(o), offer); await page.evaluate((a) => Net.accept(a), answer);
  // polled from here, not waitForFunction (its rAF polling never fires: the page's requestAnimationFrame is the recorder's queue)
  const st = (p) => p.evaluate(() => [Net.connected, Net.pc && Net.pc.connectionState, Net.status]);
  for (let i = 0; ; i++) { const s = [await st(page), await st(guest)]; if (s[0][0] && s[1][0]) break; if (i > 60) { console.log('link', JSON.stringify(s)); throw new Error('co-op link timed out'); } await new Promise((r) => setTimeout(r, 500)); }
  console.log('co-op linked');
  await page.exposeFunction('__guestSetup', () => guest.evaluate(() => { SHOT.guestSetup && SHOT.guestSetup(); }));
  await page.exposeFunction('__guestStep', (k, t, rate) => guest.evaluate(([k, t, rate]) => { window.__rate = rate || 1; try { SHOT.guestEach && SHOT.guestEach(k, t); } catch (e) { __errs.push('guest ' + e); } window.__step(); }, [k, t, rate]));
}
const t0 = Date.now();
await page.evaluate(([d, n]) => { window.__dry = d; window.__stillEvery = n; }, [!!process.env.DRY, +(process.env.STILLS || 0)]);
const res = await page.evaluate(() => window.__record(window.SHOT));
console.log(name, JSON.stringify(res), `${frames} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (guest) console.log('guest errs', JSON.stringify(await guest.evaluate(() => __errs.slice(0, 5))));
closing = true; await browser.close(); try { fs.unlinkSync(LOCK); } catch (e) {}
server.close();
if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
if (audio) { // float32 interleaved stereo 48 kHz → WAV
  const raw = path.join(outDir, name + '.f32');
  fs.writeFileSync(raw, audio);
  await new Promise((r) => spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', raw, '-c:a', 'pcm_f32le', path.join(outDir, name + '.wav')], { stdio: 'inherit' }).on('close', r));
  fs.unlinkSync(raw);
}
