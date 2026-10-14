// Dev-only: render the trailer's music (music_trailer.js) through the game's synth orchestra, offline, to music.wav.
//   node dev/trailer/render_music.mjs [out.wav]
// js/music.js is read and patched in memory only (a hook to add the song); the repo file is never changed.
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { playwright } from '../headless.mjs';
const pw = playwright(); // (through dev/headless.mjs; offline render, so backstage changes nothing)
const HERE = path.dirname(fileURLToPath(import.meta.url)), JS = (f) => path.join(HERE, '../../js', f);
const out = process.argv[2] || path.join(HERE, 'out', 'music.wav'), SR = 48000, STEP = 12, PRE = 5;
let src = fs.readFileSync(JS('music.js'), 'utf8');
if (src.split('  const mk = {};').length !== 2) throw new Error('music.js changed: update the hook');
src = src.replace('  const mk = {};', '  const mk = {};\n' + fs.readFileSync(path.join(HERE, 'music_trailer.js'), 'utf8'));
const browser = await pw.chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.setContent('<!doctype html><title>m</title>');
await page.addScriptTag({ path: JS('util.js') }); await page.addScriptTag({ content: src });
const len = await page.evaluate(() => Music.song('trailer').len);
const raw = out + '.f32', fd = fs.openSync(raw, 'w');
for (let from = 0; from < len; from += STEP) {
  const pre = Math.min(PRE, from), secs = Math.min(STEP, len - from);
  const b64 = await page.evaluate(async ([from, pre, secs, SR]) => {
    const b = await Music.render('trailer', from - pre, pre + secs, SR), s0 = Math.round(pre * SR), N = Math.round(secs * SR);
    const L = b.getChannelData(0), R = b.getChannelData(1), f = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { f[2 * i] = L[s0 + i] || 0; f[2 * i + 1] = R[s0 + i] || 0; }
    const u8 = new Uint8Array(f.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(bin);
  }, [from, pre, secs, SR]);
  fs.writeSync(fd, Buffer.from(b64, 'base64')); console.log('chunk', from);
}
fs.closeSync(fd); await browser.close();
await new Promise((r) => spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', raw, '-c:a', 'pcm_f32le', out], { stdio: 'inherit' }).on('close', r));
fs.unlinkSync(raw); console.log('wrote', out);
