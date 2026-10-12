// Usage: node render_song.mjs theEnd theEnd.f32 [chunk seconds]; then music_f32_to_wav.py.
// Render a game song in overlapping chunks (each with a 5 s pre-roll so sustained notes and reverb tails carry over).
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import fs from 'fs';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = createRequire(process.env.PLAYWRIGHT_DIR || '/opt/node22/lib/node_modules/')('playwright'); }
const { chromium } = pw, JS = (f) => fileURLToPath(new URL(`../../js/${f}`, import.meta.url));
const name = process.argv[2] || 'theEnd', out = process.argv[3] || `${name}.f32`, STEP = +(process.argv[4] || 12), PRE = 5, SR = 44100;
const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.setContent('<!doctype html><title>m</title>');
await page.addScriptTag({ path: JS('util.js') });
await page.addScriptTag({ path: JS('music.js') });
const len = await page.evaluate((n) => Music.song(n).len, name);
console.log('song length', len);
const fd = fs.openSync(out, 'w');
for (let from = 0; from < len; from += STEP) {
  const t0 = Date.now(), pre = Math.min(PRE, from), secs = Math.min(STEP, len - from);
  const b64 = await page.evaluate(async ([n, from, pre, secs, SR]) => {
    const b = await Music.render(n, from - pre, pre + secs, SR), s0 = Math.round(pre * SR), N = Math.round(secs * SR);
    const L = b.getChannelData(0), R = b.getChannelData(1), f = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { f[2 * i] = L[s0 + i] || 0; f[2 * i + 1] = R[s0 + i] || 0; }
    const u8 = new Uint8Array(f.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(bin);
  }, [name, from, pre, secs, SR]);
  fs.writeSync(fd, Buffer.from(b64, 'base64')); console.log(`chunk ${from}s done in ${(Date.now() - t0) / 1000}s`);
}
fs.closeSync(fd); console.log('wrote', out); await browser.close();
