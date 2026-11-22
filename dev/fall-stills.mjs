// Dev-only: the fall onto Tombaugh (js/webgpu/fall.js) on the WebGPU renderer, headless, as stills at its beats. One short run.
//   node dev/fall-stills.mjs [out dir] [times, comma-separated]   -> PNGs fall-<t>.png, errors, PASS / FAIL
import fs from 'fs';
import path from 'path';
import { open } from './headless.mjs';

const OUT = process.argv[2] || 'dev/shots', TIMES = (process.argv[3] || '0.4,3.5,6,7.5,8.6,10,10.9,11.5,12.1,13.4,15.5').split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });
const H = await open({ path: '/?gpu=1', w: 1280, h: 720, gpu: true });
let bad = 0; const ok = (c, what) => { console.log((c ? 'PASS ' : 'FAIL ') + what); if (!c) bad++; };
try {
  await H.page.evaluate(async () => { await import('/dev/drive.js'); await new Promise((r) => { const t0 = performance.now(), t = () => (window.WGPU && WGPU.ready || performance.now() - t0 > 15000 ? r() : __realTimeout(t, 50)); t(); }); });
  const r = await H.page.evaluate(() => { window.__descent = true; Settings.set('storyPrologue', true); Prologue.start(); __run(0.2); const M = Prologue.M; return { on: Descent.on(), fall: !!(M && M.f.dv && M.f.dv.fall), id: M && M.def.id, errs: __errs.slice(0, 4) }; });
  ok(r.on && r.fall, 'the fall is built on the WebGPU renderer (' + JSON.stringify(r) + ')');
  for (const t of TIMES) {
    const shot = await H.page.evaluate(async (t) => {
      const M = Prologue.M; M.t = t; const t0 = performance.now(); Descent.tick(M, t, 1 / 60);
      const c = Cam.cine, cam = R.camera; cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.fov = 58 + c.fovAdd; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      R.render(); cam.position.copy(c.pos); cam.lookAt(c.look); cam.fov = 58 + c.fovAdd; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const png = await WGPU.still(R); return { png, ms: Math.round(performance.now() - t0), alt: Math.round(c.pos.y - M.O.y) };
    }, t);
    fs.writeFileSync(path.join(OUT, `fall-${String(t).replace('.', '_')}.png`), Buffer.from(shot.png.split(',')[1], 'base64'));
    console.log(`t ${t}: alt ${shot.alt} m, ${shot.ms} ms`);
  }
  const errs = [...H.errs, ...(await H.page.evaluate(() => __errs.slice(0, 6)))];
  ok(!errs.length, 'no errors' + (errs.length ? ': ' + JSON.stringify(errs.slice(0, 4)) : ''));
} finally { await H.close(); }
console.log(bad ? `${bad} FAILED` : 'ALL PASS');
process.exit(bad ? 1 : 0);
