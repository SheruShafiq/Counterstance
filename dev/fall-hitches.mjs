// Dev-only: every frame's time through New Game's opening on the WebGPU renderer (the fall, Pod Row's street, the window chosen, into
// the birth), the GPU waited on after each frame, so a pipeline compiling shows as a long frame. One short run.
//   node dev/fall-hitches.mjs   -> each frame over 50 ms: which memory, its clock, how long; PASS / FAIL on hitches after the hold
// It also lists every GPU pipeline made after the hold (what drew it, in which pass): a compile this PC does in 30 ms can take seconds on
// a Mac (the user's, 2026-11-23: a 5 s freeze at the fall's start that never showed here), so none should be made once the fall runs.
import { open } from './headless.mjs';

const Q = ((process.argv.find((a) => a.startsWith('--q=')) || '').slice(4)); // (--q=fall=2: the page's switches)
const H = await open({ path: '/?gpu=1' + (Q ? '&' + Q : ''), w: 960, h: 540, gpu: true });
let bad = 0; const ok = (c, what) => { console.log((c ? 'PASS ' : 'FAIL ') + what); if (!c) bad++; };
try {
  await H.page.evaluate(async () => { await import('/dev/drive.js'); await new Promise((r) => { const t0 = performance.now(), t = () => (window.WGPU && WGPU.ready && typeof CastFigure !== 'undefined' && typeof Prologue !== 'undefined' && Input.binds || performance.now() - t0 > 30000 ? r() : __realTimeout(t, 50)); t(); }); });
  const r = await H.page.evaluate(async () => {
    window.__descent = true; Settings.set('storyPrologue', true); if (!Input.binds) Input.loadBinds(); __run(0.2); // (the game's own start first; its key bindings, which a page with no menu shown never loads)
    const dev = R.renderer.backend && R.renderer.backend.device, out = [], frames = [], made = []; let picked = false, phase = 'start';
    // every pipeline the GPU is asked to make: when, for what object and material, into which target
    { const P = R.renderer._pipelines, g0 = P.getForRender.bind(P); let ro = null; P.getForRender = (r, pr) => { ro = r; try { return g0(r, pr); } finally { ro = null; } };
      for (const k of ['createRenderPipeline', 'createComputePipeline']) { const f = dev[k].bind(dev); dev[k] = (d) => { const t0 = performance.now(), res = f(d), M = Prologue.M;
        made.push({ phase, t: M ? +M.t.toFixed(2) : 0, ms: +(performance.now() - t0).toFixed(1), what: ro ? [ro.object.name || ro.object.type, ro.material.name || ro.material.type, ro.renderTarget ? (ro.renderTarget.name || 'target ' + ro.renderTarget.width + 'x' + ro.renderTarget.height) : 'screen', ro.object.layers.mask, ro.object.parent && (ro.object.parent.name || ro.object.parent.type)].join(' | ') : k + ' ' + (d.label || '') }); return res; }; } }
    const step = async () => { const t0 = performance.now(); window.__t += 1000 / 60; Game.frame(window.__t); window.__fireTimers(); if (dev) await dev.queue.onSubmittedWorkDone(); return performance.now() - t0; };
    const t0 = performance.now(); Prologue.start(); out.push(['start()', Math.round(performance.now() - t0), 'build']);
    const wall0 = performance.now(); for (let i = 0; i < 60 * 80 && performance.now() - wall0 < 300000; i++) { // (four minutes of wall clock at most)
      const ms = await step(), M = Prologue.M, id = M && M.def.id, D = M && M.f.dv, ph = !M ? 'none' : id !== 'windows' ? id : D && D.warm ? 'hold' : D && !D.ended ? 'fall' : 'street';
      if (ph !== phase) { out.push(['→ ' + ph, M ? Math.round(M.t * 100) / 100 : 0, '']); phase = ph; } // (the phase is the one the next frame's pipelines are counted in)
      frames.push([ph, ms]); if (ms > 50) out.push([ph, M ? +M.t.toFixed(2) : 0, Math.round(ms)]);
      if (ph === 'street' && !picked && M.t > (M.f.diveT || 0) + 1.5) { picked = true; Input.press('attack'); out.push(['pick', +M.t.toFixed(2), '']); }
      if (picked && id === 'birth' && M.t > 3) break;
    }
    const after = frames.filter(([p]) => p !== 'hold' && p !== 'start'), worst = Math.max(...after.map(([, m]) => m));
    return { out, made, worst: Math.round(worst), n: frames.length, over: after.filter(([, m]) => m > 50).length, errs: __errs.slice(0, 3) };
  });
  for (const [a, b, c] of r.out) console.log(String(a).padEnd(10), String(b).padStart(8), String(c).padStart(7));
  console.log('frames', r.n, 'worst after the hold', r.worst, 'ms;', r.over, 'over 50 ms');
  const byPhase = {}; for (const m of r.made) byPhase[m.phase] = (byPhase[m.phase] || 0) + 1; console.log('pipelines made, by phase:', JSON.stringify(byPhase));
  const late = r.made.filter((m) => m.phase === 'fall' || m.phase === 'street'); for (const m of late.slice(0, 60)) console.log('  late', m.phase, m.t, m.ms + ' ms', m.what);
  ok(!r.made.filter((m) => m.phase === 'fall').length, 'no pipeline made during the fall (' + r.made.filter((m) => m.phase === 'fall').length + ')');
  ok(r.worst < 120, 'no frame after the hold takes over 120 ms (' + r.worst + ')');
  ok(!r.errs.filter((e) => !/yard\.js/.test(e)).length, 'no errors ' + JSON.stringify(r.errs).slice(0, 300));
} finally { await H.close(); }
console.log(bad ? `${bad} FAILED` : 'ALL PASS');
process.exit(bad ? 1 : 0);
