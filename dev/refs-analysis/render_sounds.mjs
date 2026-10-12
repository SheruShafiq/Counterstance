// Usage: node render_sounds.mjs sounds.json  (writes <name>.f32 per sound, float32 stereo 44.1 kHz)
// Render a list of the game's sounds offline to raw float32 stereo files.
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import fs from 'fs';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = createRequire(process.env.PLAYWRIGHT_DIR || '/opt/node22/lib/node_modules/')('playwright'); }
const { chromium } = pw, JS = (f) => fileURLToPath(new URL(`../../js/${f}`, import.meta.url));
// a copy of audio.js with a _render(fn, seconds) hook beside _measure, which returns the rendered buffer
let audio = fs.readFileSync(JS('audio.js'), 'utf8');
const hook = `  async function _render(fn, seconds = 2) {
    const saved = { ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force };
    ctx = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
    buildGraph(); started = true; force = true;
    fn();
    const buf = await ctx.startRendering();
    ({ ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force } = saved);
    return buf;
  }
`;
if (audio.includes('_render,')) { /* audio.js has its own _render since 2026-10-01: nothing to patch */ }
else if (audio.split('  async function _measure(fn, seconds = 2) {').length !== 2 || audio.split('    init, _force, _measure,').length !== 2) throw new Error('audio.js changed: update the hook');
else audio = audio.replace('  async function _measure(fn, seconds = 2) {', hook + '  async function _measure(fn, seconds = 2) {').replace('    init, _force, _measure,', '    init, _force, _measure, _render,');
const list = JSON.parse(fs.readFileSync(process.argv[2] || 'sounds.json', 'utf8')); // [[name, code, seconds], ...]
const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); page.on('pageerror', (e) => console.log('pageerror', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text()); });
await page.setContent('<!doctype html><title>s</title>');
await page.addScriptTag({ content: "window.Settings = { get: (k) => ({ volume: 1, sfxVol: 1, musicVol: 1 }[k] ?? 1), set() {} };" });
await page.addScriptTag({ path: JS('util.js') });
await page.addScriptTag({ content: audio });
for (const [name, code, secs] of list) {
  const b64 = await page.evaluate(async ([code, secs]) => {
    const b = await Sound._render(() => { (0, eval)(code); }, secs); const n = b.length, L = b.getChannelData(0), R = b.getChannelData(1), f = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { f[2 * i] = L[i]; f[2 * i + 1] = R[i]; }
    const u8 = new Uint8Array(f.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(bin);
  }, [code, secs]);
  fs.writeFileSync(`${name}.f32`, Buffer.from(b64, 'base64')); console.log('rendered', name);
}
await browser.close();
