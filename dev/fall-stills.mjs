// Dev-only: the fall onto Tombaugh (js/webgpu/fall.js) on the WebGPU renderer, headless, as stills. One short run.
//   node dev/fall-stills.mjs [out dir] [times | beats | strip:N]   -> PNGs fall-<t>.png, the beats' times, how hard the camera turns, PASS / FAIL
// times: comma-separated seconds; beats (default): a still at each beat of the path; strip:N: N stills evenly through the fall (the move)
import fs from 'fs';
import path from 'path';
import { open } from './headless.mjs';

const OUT = process.argv[2] || 'dev/shots', MODE = process.argv[3] || 'beats', W = MODE.startsWith('strip') ? 640 : 1280, H0 = MODE.startsWith('strip') ? 360 : 720;
fs.mkdirSync(OUT, { recursive: true });
const H = await open({ path: '/?gpu=1', w: W, h: H0, gpu: true });
let bad = 0; const ok = (c, what) => { console.log((c ? 'PASS ' : 'FAIL ') + what); if (!c) bad++; };
try {
  await H.page.evaluate(async () => { await import('/dev/drive.js'); await new Promise((r) => { const t0 = performance.now(), t = () => (window.WGPU && WGPU.ready && typeof CastFigure !== 'undefined' && typeof Prologue !== 'undefined' && Input.binds || performance.now() - t0 > 30000 ? r() : __realTimeout(t, 50)); t(); }); });
  const r = await H.page.evaluate(async () => { window.__descent = true; Settings.set('storyPrologue', true); const t0 = performance.now(); Prologue.start(); __run(0.05); const M = Prologue.M, F = WGPU.Fall;
    if (M && M.f.dv) { M.f.dv.warm = false; WGPU.Fall.restoreCull && WGPU.Fall.restoreCull(M); } if (M && M.f.podRow) { Descent.tick(M, 0, 1 / 60); R.render(); WGPU.Fall.capturePod && WGPU.Fall.capturePod(M); } // (the stills time themselves: no hold; the street's probe taken as the hold would)
    // (a few frames drawn and waited for before the first still: the hold's batches skipped, everything compiles at once, and three draws
    // nothing whose pipeline isn't made yet, so the first stills came out black)
    if (M && M.f.dv) { const dev = R.renderer.backend && R.renderer.backend.device; for (let i = 0; i < 4; i++) { Descent.tick(M, 0, 1 / 60); R.render(); if (dev) await dev.queue.onSubmittedWorkDone(); } }
    return { on: Descent.on(), fall: !!(M && M.f.dv && M.f.dv.fall), id: M && M.def.id, T: F.T, beats: F.S && F.S.beats.map((x) => +x.toFixed(2)), stats: F.S && F.S.path.stats(), buildMs: Math.round(performance.now() - t0), errs: __errs.slice(0, 4) }; });
  ok(r.on && r.fall, 'the fall is built on the WebGPU renderer (' + r.id + ', ' + r.buildMs + ' ms to build)');
  console.log('beats (s):', JSON.stringify(r.beats), ' T', r.T);
  console.log('camera:', JSON.stringify(r.stats), '(turn: fastest °/s; turnChange: hardest change of turn, °/s²; accelRel: speed change / speed, 1/s)');
  ok(r.stats && r.stats.turn < 60, 'the view never turns faster than 60°/s (' + (r.stats && r.stats.turn) + ')');
  let times;
  if (MODE === 'beats') { const b = r.beats; times = [0.3, b[1], b[2] - 0.6, b[2] + 0.1, b[4], b[5], b[6], b[7], b[8], b[9] + 0.3, b[10], b[11], b[12], b[13], r.T - 0.05].map((x) => +x.toFixed(2)); }
  else if (MODE === 'end') times = [16.95];
  else if (MODE.startsWith('strip')) { const n = +MODE.split(':')[1] || 16; times = Array.from({ length: n }, (_, i) => +((i / (n - 1)) * (r.T - 0.05)).toFixed(2)); }
  else times = MODE.split(',').map(Number);
  for (const t of times) {
    const shot = await H.page.evaluate(async (t) => {
      const M = Prologue.M; M.t = t; const t0 = performance.now(); for (const x of M.extras) x.update(1 / 60); Descent.tick(M, t, 1 / 60); if (Descent.tickStreet) Descent.tickStreet(M, t);
      const put = () => { const c = Cam.cine, cam = R.camera; cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll || 0); cam.fov = Settings.get('fov') + c.fovAdd; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
      put(); R.render(); put();
      const png = await WGPU.still(R); return { png, ms: Math.round(performance.now() - t0), alt: Math.round(Cam.cine.pos.y - M.O.y) };
    }, t);
    fs.writeFileSync(path.join(OUT, `fall-${String(t).replace('.', '_')}.png`), Buffer.from(shot.png.split(',')[1], 'base64'));
    console.log(`t ${t}: alt ${shot.alt} m, ${shot.ms} ms`);
  }
  if (MODE === 'end') for (const sx of [-1, 1]) { // (the windows' push: close on each window, as the windows' memory frames it when one is chosen)
    const png = await H.page.evaluate(async (sx) => { const M = Prologue.M, O = M.O, cam = R.camera; for (let i = 0; i < 30; i++) for (const x of M.extras) x.update(1 / 60); Descent.tickStreet(M, 17); const W = M.f.stage.win[sx < 0 ? 0 : 1], P = W.push, put = () => { cam.position.set(O.x + P[0], O.y + P[1], O.z + P[2]); cam.up.set(0, 1, 0); cam.lookAt(O.x + W.look[0], O.y + W.look[1], O.z + W.look[2]); cam.fov = 50; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; put(); Descent.tickStreet(M, 17); R.render(); put(); return WGPU.still(R); }, sx); // (the street ticked again with the camera in place: what it does by the camera's distance)
    fs.writeFileSync(path.join(OUT, `fall-win${sx < 0 ? 'L' : 'R'}.png`), Buffer.from(png.split(',')[1], 'base64')); }
  const errs = [...H.errs, ...(await H.page.evaluate(() => __errs.slice(0, 6)))].filter((e) => !/plans\/yard\.js/.test(String(e)));
  ok(!errs.length, 'no errors' + (errs.length ? ': ' + JSON.stringify(errs.slice(0, 4)) : ''));
} finally { await H.close(); }
console.log(bad ? `${bad} FAILED` : 'ALL PASS');
process.exit(bad ? 1 : 0);
