// Dev-only: every frame's time through New Game's opening on the WebGPU renderer (the fall, Pod Row's street, the window chosen, into
// the birth), the GPU waited on after each frame, so a pipeline compiling shows as a long frame. One short run.
//   node dev/fall-hitches.mjs   -> each frame over 50 ms: which memory, its clock, how long; PASS / FAIL on hitches after the hold
import { open } from './headless.mjs';

const H = await open({ path: '/?gpu=1', w: 960, h: 540, gpu: true });
let bad = 0; const ok = (c, what) => { console.log((c ? 'PASS ' : 'FAIL ') + what); if (!c) bad++; };
try {
  await H.page.evaluate(async () => { await import('/dev/drive.js'); await new Promise((r) => { const t0 = performance.now(), t = () => (window.WGPU && WGPU.ready && typeof CastFigure !== 'undefined' && typeof Prologue !== 'undefined' && Input.binds || performance.now() - t0 > 30000 ? r() : __realTimeout(t, 50)); t(); }); });
  const r = await H.page.evaluate(async () => {
    window.__descent = true; Settings.set('storyPrologue', true); if (!Input.binds) Input.loadBinds(); __run(0.2); // (the game's own start first; its key bindings, which a page with no menu shown never loads)
    const dev = R.renderer.backend && R.renderer.backend.device, out = [], frames = []; let picked = false, phase = 'start';
    const step = async () => { const t0 = performance.now(); window.__t += 1000 / 60; Game.frame(window.__t); window.__fireTimers(); if (dev) await dev.queue.onSubmittedWorkDone(); return performance.now() - t0; };
    const t0 = performance.now(); Prologue.start(); out.push(['start()', Math.round(performance.now() - t0), 'build']);
    const wall0 = performance.now(); for (let i = 0; i < 60 * 40 && performance.now() - wall0 < 240000; i++) { // (four minutes of wall clock at most)
      const ms = await step(), M = Prologue.M, id = M && M.def.id, D = M && M.f.dv, ph = !M ? 'none' : id !== 'windows' ? id : D && D.warm ? 'hold' : D && !D.ended ? 'fall' : 'street';
      if (ph !== phase) { out.push(['→ ' + ph, M ? Math.round(M.t * 100) / 100 : 0, '']); phase = ph; }
      frames.push([ph, ms]); if (ms > 50) out.push([ph, M ? +M.t.toFixed(2) : 0, Math.round(ms)]);
      if (ph === 'street' && !picked && M.t > (M.f.diveT || 0) + 1.5) { picked = true; Input.press('attack'); out.push(['pick', +M.t.toFixed(2), '']); }
      if (picked && id === 'birth' && M.t > 3) break;
    }
    const after = frames.filter(([p]) => p !== 'hold' && p !== 'start'), worst = Math.max(...after.map(([, m]) => m));
    return { out, worst: Math.round(worst), n: frames.length, over: after.filter(([, m]) => m > 50).length, errs: __errs.slice(0, 3) };
  });
  for (const [a, b, c] of r.out) console.log(String(a).padEnd(10), String(b).padStart(8), String(c).padStart(7));
  console.log('frames', r.n, 'worst after the hold', r.worst, 'ms;', r.over, 'over 50 ms');
  ok(r.worst < 120, 'no frame after the hold takes over 120 ms (' + r.worst + ')');
  ok(!r.errs.filter((e) => !/yard\.js/.test(e)).length, 'no errors ' + JSON.stringify(r.errs).slice(0, 300));
} finally { await H.close(); }
console.log(bad ? `${bad} FAILED` : 'ALL PASS');
process.exit(bad ? 1 : 0);
