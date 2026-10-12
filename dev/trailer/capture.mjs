// Dev-only: record one trailer shot, frame-locked, with the game's own sound.
//   node dev/trailer/capture.mjs dev/trailer/shots/<shot>.js [outDir]
// The game is stepped on a fake clock at 60 fps while its WebAudio graph renders into an
// OfflineAudioContext that is suspended at every frame, so each frame's sounds land on that frame.
// Frames are piped to ffmpeg (x264, near-lossless); the sound is written as a 48 kHz float WAV.
// Needs: the dev server (python dev/serve.py 8767), Playwright (PLAYWRIGHT_DIR), FFMPEG.
import { createRequire } from 'module';
import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const pw = createRequire((process.env.PLAYWRIGHT_DIR || '') + '/')('playwright');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const shotFile = process.argv[2], name = path.basename(shotFile, '.js');
const outDir = process.argv[3] || path.join(HERE, 'out', 'raw');
fs.mkdirSync(outDir, { recursive: true });
const W = +(process.env.W || 1920), H = +(process.env.H || 1080), PORT = 8790 + Math.floor(Math.random() * 100);

let ff = null, frames = 0, audio = null;
const startFF = () => {
  // the Mac's hardware encoder (2026-10-12: libx264 here ran ~16 fps and held every frame up); X264=1 for the software one
  ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-',
    ...(process.env.X264 ? ['-c:v', 'libx264', '-preset', 'medium', '-crf', '12'] : ['-c:v', 'h264_videotoolbox', '-b:v', '45M']), '-pix_fmt', 'yuv420p', path.join(outDir, name + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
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
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await pw.chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('pageerror', e.message));
page.on('console', (m) => { if (['error', 'log', 'warning'].includes(m.type())) console.log('page:', m.text().slice(0, 400)); });
// a clean profile every time: the settings a trailer wants (no hints, full effects), nothing the user saved
await page.addInitScript(() => {
  localStorage.clear();
  localStorage.setItem('cs3_settings_v1', JSON.stringify({ _m2: 1, hints: false, rain: 0, cinematic: true })); // rain 0: no rain/wind bed in a shot's sound (one ambience runs under the whole cut)
});
await page.goto('http://localhost:8767/');
await page.waitForFunction(() => typeof Game !== 'undefined' && typeof Touch !== 'undefined' && typeof R !== 'undefined', null, { timeout: 60000 });
await page.evaluate(async (port) => { window.__CAP = 'http://127.0.0.1:' + port; await import('/dev/trailer/lib.js?v=' + Date.now()); }, PORT);
await page.addScriptTag({ content: fs.readFileSync(shotFile, 'utf8') });
const t0 = Date.now();
const res = await page.evaluate(() => window.__record(window.SHOT));
console.log(name, JSON.stringify(res), `${frames} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
await browser.close();
server.close();
if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
if (audio) { // float32 interleaved stereo 48 kHz → WAV
  const raw = path.join(outDir, name + '.f32');
  fs.writeFileSync(raw, audio);
  await new Promise((r) => spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', raw, '-c:a', 'pcm_f32le', path.join(outDir, name + '.wav')], { stdio: 'inherit' }).on('close', r));
  fs.unlinkSync(raw);
}
