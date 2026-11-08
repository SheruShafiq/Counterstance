// New Game's first frames in co-op (HQ, 2026-11-07: "Prove it with the first frame's time after New Game ... solo and co-op"): two
// browsers linked on the title, each with its launch burn and the dive's warm run as a player's browser runs them (the harness skips the
// burn under automation: run here by hand), then the host's New Game starts both; every frame of both timed (gl.finish), drawn, with what
// it compiled and uploaded. Solo: dev/scenarios/newgame-first.js.
//   node dev/newgame-coop.mjs [--noburn] [--early N: New Game N steps into the warm] [--gpu: the real GPU, not SwiftShader]
// (every frame over 100 ms split by what spent it: the prologue's join, its memory's start and steps, the dive, the draw; 2026-11-08)
import { open } from './headless.mjs';
const gpu = process.argv.includes('--gpu'), H = await open({ gpu }), G = await open({ gpu }), P = [H, G], arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
const noburn = process.argv.includes('--noburn'), early = arg('--early');
try {
  for (const h of P) await h.page.evaluate(async () => { await import('/dev/drive.js'); Net.ICE = []; Net.QUIET_T = 120; Settings.set('perfHud', false); Settings.v.partner = false;
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Sound.init(); Sound.setVolume(0);
    const r = R.renderer, gl = r.getContext(), inf = () => ({ prog: (r.info.programs || []).length, tex: r.info.memory.textures, geo: r.info.memory.geometries });
    const T = {}, wrap = (o, k, tag) => { if (!o || typeof o[k] !== 'function') return; const f = o[k]; o[k] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { T[tag] = (T[tag] || 0) + performance.now() - a; } }; };
    for (const k of ['joinAt', 'joined', 'go', 'sim', 'tick', 'ahead', 'link']) wrap(Prologue, k, 'Prologue.' + k); for (const k of ['join', 'drive', 'street', 'song']) wrap(Descent, k, 'Descent.' + k);
    wrap(World, 'load', 'World.load'); wrap(r, 'render', 'draw'); wrap(Net, 'tick', 'Net.tick'); wrap(Net, 'onData', 'Net.onData'); wrap(Game, 'tick', 'Game.tick'); wrap(Campaign, 'tick', 'Campaign.tick'); window.__T = T;
    { const j0 = Prologue.joinAt; window.__joins = []; Prologue.joinAt = function (m) { const a = performance.now(); try { return j0.apply(this, arguments); } finally { window.__joins.push({ ms: +(performance.now() - a).toFixed(1), i: m.i, mt: +(+m.mt).toFixed(2), inFrame: !!window.__inF }); } }; }
    window.__f = () => { for (const q in T) delete T[q]; const b = inf(), a = performance.now(); window.__inF = true; __run(1 / 60); window.__inF = false; gl.finish(); const ms = performance.now() - a, n = inf(), M = Prologue.M;
      const o = { ms: +ms.toFixed(1), prog: n.prog - b.prog, tex: n.tex - b.tex, geo: n.geo - b.geo, mem: M ? M.def.id : '', ready: M && M.f.dv ? M.f.dv.ready : null }; if (ms > 100) o.split = Object.fromEntries(Object.entries(T).filter(([, v]) => v > 1).map(([k, v]) => [k, +v.toFixed(1)])); return o; };
    window.__yield = () => Gfx.tick(); });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all(P.map((h) => h.page.waitForFunction(() => Net.connected)));
  const state0 = await Promise.all(P.map((h) => h.page.evaluate(() => `${Game.mode}/${Game.state}`)));
  // the title's idle on both: the burn, then the dive's warm (each machine its own)
  const warm = await Promise.all(P.map((h) => h.page.evaluate(async ([noburn, early]) => { const o = {};
    Descent.prepare(); if (!noburn) { const b = Gfx.burn(); for (let i = 0; i < 4000 && !Gfx.last; i++) { __f(); await __yield(); } o.burn = Gfx.last; await b; }
    for (let i = 0; i < (early ?? 4000) && (Descent.warming || !Descent.warmed); i++) { __f(); await __yield(); } o.warmed = Descent.warmed; o.pre = !!Descent.pre; return o; }, [noburn, early == null ? null : +early])));
  // the host's New Game (the QA route's own press); both stepped in turn
  await H.page.evaluate(() => { setTimeout(() => Campaign.start(), 30); });
  const fr = [[], []];
  // (each page paced to real time, as a browser at 60 Hz: the hold's work runs in the frame's idle)
  for (let i = 0; i < 300; i++) { for (let k = 0; k < 2; k++) fr[k].push(await P[k].page.evaluate(async () => { const a = performance.now(), f = __f(); do await __yield(); while (performance.now() - a < 1000 / 60); return f; })); }
  const end = await Promise.all(P.map((h) => h.page.evaluate(() => ({ joins: window.__joins, live: Prologue.live, mem: Prologue.M && Prologue.M.def.id, t: Prologue.M && +Prologue.M.t.toFixed(2), errs: __errs.slice(0, 4) }))));
  const sum = (a) => { const live = a.map((f, i) => ({ i, ...f })).filter((f) => f.mem); return { firstLive: live.length ? live[0].i : -1, firstReady: (live.find((f) => f.ready) || {}).i, worst: Math.max(...live.map((f) => f.ms)), over50: live.filter((f) => f.ms > 50).map((f) => [f.i, f.ms, f.prog, f.tex, f.geo, f.mem, f.split || '']), compiled: live.reduce((n, f) => n + f.prog, 0) }; };
  const out = { state0, warm, host: sum(fr[0]), guest: sum(fr[1]), end };
  console.log(JSON.stringify(out));
  if (end.some((e) => !e.live || e.errs.length)) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 3).join('\n')); process.exitCode = 1; }
finally { for (const h of P) await h.close(); }
