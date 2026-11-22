// Pictures of the game, played, on our engine core and on three.js's renderer, from the same camera: headless Chromium on the real
// GPU (the game's own harness, dev/headless.mjs: muted, never the user's focus), the club started and run a few seconds.
//   node engine/live/shoot.mjs [--view=corner] [--out=folder] [--seconds=3]
//   -> <out>/live-core-<view>.png, live-three-<view>.png, and what each page said (errors, the core's adapter)
import fs from 'node:fs';
import path from 'node:path';
import { playwright } from '../../dev/headless.mjs';
import { liveServer, ROOT } from './serve.mjs';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const VIEWS = { corner: [[14, 1.7, 8], [-4, 2.4, -20]], floor: [[-3, 1.6, 11], [2, 2.6, -22]], bar: [[-2, 1.7, 12], [0.5, 3, -40]], overview: [[15, 10, 23], [0, 1, -14]] };
const view = arg('view', 'corner'), out = path.resolve(arg('out', path.join(ROOT, 'engine', 'live', 'shots'))), seconds = +arg('seconds', 3);
fs.mkdirSync(out, { recursive: true });

const server = liveServer();
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;
const pw = playwright();
const browser = await pw.chromium.launch({ headless: true, channel: 'chromium', args: ['--enable-gpu', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
try {
  for (const which of ['core', 'three']) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const said = [];
    page.on('console', (m) => { if (m.type() === 'error' || /\[core\]|\[gpu\]/.test(m.text())) said.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
    page.on('pageerror', (e) => said.push('pageerror: ' + e.message.slice(0, 300)));
    await page.goto(`http://127.0.0.1:${port}/?gpu=1${which === 'core' ? '&core=1' : ''}${which === 'core' && process.argv.includes('--style') ? '&style=1' : ''}`, { timeout: 120000 });
    await page.waitForFunction(() => typeof Game !== 'undefined' && typeof R !== 'undefined' && R.renderer && window.WGPU, null, { timeout: 120000 });
    if (process.argv.includes('--play')) {
      // the game's own loop, free running: the club for 8 s, each frame's time in R.render (the game's whole draw) and between frames
      const m = await page.evaluate(async () => {
        await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 20000 ? ok() : setTimeout(t, 50)); t(); });
        Campaign.start(null, 'club');
        await new Promise((ok) => setTimeout(ok, 3000));
        const draw = [], gap = []; let last = 0; const render = R.render.bind(R);
        R.render = (...a) => { const t = performance.now(); if (last) gap.push(t - last); last = t; render(...a); draw.push(performance.now() - t); };
        const bridge = [], wasm = [], rr = R.renderer;
        if (rr.draw) { const b = rr.render.bind(rr), d = rr.draw.bind(rr); rr.render = (...a) => { const t = performance.now(); b(...a); bridge.push(performance.now() - t); }; rr.draw = () => { const t = performance.now(); d(); wasm.push(performance.now() - t); }; window.__split = { bridge, wasm }; }
        await new Promise((ok) => setTimeout(ok, 8000));
        R.render = render;
        const med = (x) => { const s = [...x].sort((a, b) => a - b); return +s[s.length >> 1].toFixed(2); }, p99 = (x) => { const s = [...x].sort((a, b) => a - b); return +s[Math.floor(s.length * 0.99)].toFixed(2); };
        const sp = window.__split ? { bridgeMed: med(window.__split.bridge), wasmMed: med(window.__split.wasm) } : {};
        return { ...sp, frames: gap.length, fps: +(1000 / (gap.reduce((a, b) => a + b, 0) / gap.length)).toFixed(1), drawMed: med(draw), drawP99: p99(draw), gapP99: p99(gap) };
      });
      await page.screenshot({ path: path.join(out, `play-${which}.png`) });
      console.log(`${which} in play: ${JSON.stringify(m)}`);
      for (const l of said.slice(0, 8)) console.log('   ' + l);
      await page.close(); continue;
    }
    await page.evaluate(async () => { await import('/dev/drive.js'); });
    await page.evaluate(async () => { await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 20000 ? ok() : __realTimeout(t, 50)); t(); }); });
    const t0 = Date.now();
    await page.evaluate(async ([pos, look, s]) => { Campaign.start(null, 'club'); __run(s); __cam(pos, look); __run(0.25); }, [...VIEWS[view], seconds]);
    const ms = Date.now() - t0;
    const info = await page.evaluate(() => {
      const r = R.renderer, o = { backend: WGPU.backend, ready: WGPU.ready, frames: WGPU.frames };
      if (r.lightBlock) { const L = r.lightBlock, n = r.f32[63]; let spots = 0, lit = 0; for (let i = 0; i < n; i++) { if (L[i * 16 + 14] > 0.5) spots++; if (L[i * 16 + 4] + L[i * 16 + 5] + L[i * 16 + 6] > 0) lit++; } Object.assign(o, { lights: n, spots, lit, haze: r.haze, skinned: r.skinned }); }
      let pl = 0, sp = 0, vis = 0; R.scene.traverse((x) => { if (x.isPointLight) pl++; if (x.isSpotLight) sp++; }); R.scene.traverseVisible((x) => { if ((x.isPointLight || x.isSpotLight) && x.intensity > 0 && x.layers.test(R.camera.layers)) vis++; });
      Object.assign(o, { scenePoint: pl, sceneSpot: sp, visibleLit: vis, camLayers: R.camera.layers.mask, f63: r.f32 && r.f32[63], frame: r.frame, target: !!r.target });
      return o;
    });
    await page.screenshot({ path: path.join(out, `live-${which}${which === 'core' && process.argv.includes('--style') ? '-style' : ''}-${view}.png`) });
    console.log(`${which}: ${JSON.stringify(info)}, the club and ${seconds} s run in ${ms} ms`);
    for (const l of said.slice(0, 12)) console.log('   ' + l);
    await page.close();
  }
} finally { await browser.close(); server.close(); }
