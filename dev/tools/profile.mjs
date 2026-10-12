#!/usr/bin/env node
// Where the frame goes (CS-139, the performance pass, 2026-10-12: the user, "about 30 something FPS" on an M4 Air). Dev only.
//
//   node dev/tools/profile.mjs [--scene dojo|fight|town|club] [--hero vee|clyde] [--frames 300] [--size 1470x956] [--pr 1.5] [--top 30]
//                              [--json]   the numbers as JSON (for a script or the digest)
//
// Boots the game headless on the real GPU (Metal through ANGLE), puts it in a scene, and drives frames by hand (Game.frame with a
// fixed 60 Hz clock; a headless page's requestAnimationFrame is throttled). Three readings of the same frames:
//   1. the time of each part of a frame (the singletons' own calls: the simulation, the hero's loft, the scene, the HUD), CPU only;
//   2. the GPU's time per post pass (gl.finish around each, a separate run: finish serialises, so it never mixes with 1);
//   3. Chrome's sampling profiler (CDP Profiler) over the same frames: the functions with the most self time, three.js's included,
//      and the bytes allocated per frame (garbage: the stutters).
// Why (2026-10-12): the F3 overlay says how long a frame takes, not why; guessing cost a day once (CS-183's sound).
import { open } from '../headless.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SCENE = opt('--scene', 'dojo'), HERO = opt('--hero', 'vee'), FRAMES = +opt('--frames', 300), TOP = +opt('--top', 30), PR = +opt('--pr', 1.5);
const [W, H] = opt('--size', '1470x956').split('x').map(Number), JSON_OUT = args.includes('--json');

const h = await open({ w: W, h: H, gpu: true });
try {
  await h.page.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
  // the scene
  const info = await h.page.evaluate(async ({ SCENE, HERO, PR }) => {
    if (SCENE === 'town' || SCENE === 'club') Campaign.start(null, SCENE === 'town' ? 'approach' : 'club');
    else Game.startPlayground(9);
    Player.setHero(HERO, true);
    if (SCENE === 'fight') { for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; const P = Player;
      for (const [type, dx, dz] of [['ronin', -2, -6], ['ronin', 2, -7], ['brute', 0, -10], ['dancer', -4, -9], ['caster', 3, -8], ['gunner', 5, -14]]) { const e = Enemies.spawn(type, P.x + dx, P.z + dz, {}); e.hp = e.maxHp = e.maxHp * 50; }
      window.__auto = true; }
    R.renderer.setPixelRatio(PR); R.composer.setPixelRatio(PR); R.resize();
    window.__T = performance.now() + 1e5; window.__step = (n) => { for (let i = 0; i < n; i++) { __T += 1000 / 60; Game.frame(__T); } };
    __step(90); R.renderer.getContext().finish();
    const g = R.renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info');
    return { gpu: d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?', canvas: `${R.renderer.domElement.width}x${R.renderer.domElement.height}` };
  }, { SCENE, HERO, PR });

  // 1. the parts of a frame (CPU)
  const parts = await h.page.evaluate((N) => {
    const ct = {}, undo = [];
    const wrap = (o, n, k) => { if (!o || typeof o[n] !== 'function') return; const f = o[n]; o[n] = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { ct[k] = (ct[k] || 0) + performance.now() - t0; } }; undo.push(() => { o[n] = f; }); };
    for (const [o, n, k] of [[Game, 'tick', 'tick (simulation, camera, sound)'], [Game, 'simulate', ' simulate'], [Player, 'update', '  Player.update'], [Enemies, 'update', '  Enemies.update'], [FX, 'update', '  FX.update'], [World, 'update', '  World.update'],
      [Game, 'drawScene', 'drawScene'], [Player, 'render', ' Player.render (the loft)'], [Partner, 'render', ' Partner.render'], [Enemies, 'render', ' Enemies.render'], [FX, 'sync', ' FX.sync'], [R, 'render', ' R.render (the scene, the post)'], [HUD, 'draw', ' HUD.draw'],
      [Touch, 'tick', 'Touch.tick'], [Net, 'tick', 'Net.tick'], [typeof Campaign !== 'undefined' ? Campaign : null, 'tick', 'Campaign.tick']]) wrap(o, n, k);
    const fr = []; for (let i = 0; i < N; i++) { const t0 = performance.now(); __step(1); fr.push(performance.now() - t0); }
    R.renderer.getContext().finish(); undo.forEach((u) => u());
    fr.sort((a, b) => a - b); const out = { 'frame (CPU)': { avg: fr.reduce((a, b) => a + b, 0) / N, p50: fr[N >> 1], p95: fr[Math.floor(N * 0.95)], max: fr[N - 1] } };
    for (const k in ct) out[k] = { avg: ct[k] / N }; return out;
  }, FRAMES);

  // 2. the GPU per pass (finish around each pass: serialised, a run of its own)
  const gpu = await h.page.evaluate((N) => {
    const g = R.renderer.getContext(), acc = {}, undo = [];
    R.composer.passes.forEach((p, i) => { const k = `${i} ${p.constructor.name}`, f = p.render; p.render = function (...a) { g.finish(); const t0 = performance.now(); try { return f.apply(this, a); } finally { g.finish(); acc[k] = (acc[k] || 0) + performance.now() - t0; } }; undo.push(() => { p.render = f; }); });
    R.renderer.info.autoReset = false; R.renderer.info.reset(); __step(N); const calls = R.renderer.info.render.calls / N, tris = R.renderer.info.render.triangles / N; R.renderer.info.autoReset = true;
    undo.forEach((u) => u()); const out = {}; for (const k in acc) out[k] = acc[k] / N; return { passes: out, calls, tris };
  }, Math.min(FRAMES, 120));

  // 3. the sampling profiler, and the garbage
  const cdp = await h.page.context().newCDPSession(h.page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096 });
  await cdp.send('Profiler.start');
  await h.page.evaluate((N) => { __step(N); R.renderer.getContext().finish(); }, FRAMES);
  const { profile } = await cdp.send('Profiler.stop');
  const { profile: heap } = await cdp.send('HeapProfiler.stopSampling');
  // self time per function (url:line), from the sample counts
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map(), dts = profile.timeDeltas; let total = 0;
  profile.samples.forEach((id, i) => { const n = byId.get(id), dt = (dts[i + 1] ?? dts[i]) / 1000; total += dt; const c = n.callFrame; const key = `${c.functionName || '(anon)'}  ${(c.url || '').replace(/^.*\/(js|build|jsm)\//, '$1/').replace(/^https?:\/\/[^/]+\//, '')}:${c.lineNumber + 1}`; self.set(key, (self.get(key) || 0) + dt); });
  const top = [...self].filter(([k]) => !/^\((idle|program|garbage collector)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, TOP).map(([k, ms]) => ({ fn: k, msPerFrame: ms / FRAMES }));
  const gc = (self.get('(garbage collector)  :0') || 0) / FRAMES;
  // allocations per frame, by function (the sampling heap profile: bytes still sampled at stop are those of the last frames; the
  // totals per frame are an estimate)
  const allocBy = new Map(); let allocTotal = 0;
  const walk = (n) => { const c = n.callFrame, b = n.selfSize || 0; if (b) { const key = `${c.functionName || '(anon)'}  ${(c.url || '').replace(/^.*\/(js|build|jsm)\//, '$1/')}:${c.lineNumber + 1}`; allocBy.set(key, (allocBy.get(key) || 0) + b); allocTotal += b; } (n.children || []).forEach(walk); };
  walk(heap.head);
  const allocTop = [...allocBy].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, b]) => ({ fn: k, kbLive: Math.round(b / 1024) }));

  const out = { scene: SCENE, hero: HERO, ...info, pr: PR, frames: FRAMES, parts, gpu, profiledMsPerFrame: total / FRAMES, gcMsPerFrame: gc, top, allocTop, allocLiveKB: Math.round(allocTotal / 1024) };
  if (JSON_OUT) console.log(JSON.stringify(out, null, 1));
  else {
    const f = (x) => (x ?? 0).toFixed(2).padStart(7);
    console.log(`${SCENE} · ${HERO} · ${info.canvas} (pr ${PR}) · ${info.gpu} · ${FRAMES} frames\n\nThe parts of a frame (CPU ms, average):`);
    for (const [k, v] of Object.entries(parts)) console.log(`  ${f(v.avg)}  ${k}${v.p95 != null ? `   (p50 ${v.p50.toFixed(2)}, p95 ${v.p95.toFixed(2)}, max ${v.max.toFixed(2)})` : ''}`);
    console.log(`\nThe GPU per pass (ms, finish-timed): ${Object.entries(gpu.passes).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' · ')} · ${Math.round(gpu.calls)} draw calls, ${Math.round(gpu.tris / 1000)}k triangles`);
    console.log(`\nThe profiler: ${(total / FRAMES).toFixed(2)} ms sampled a frame, the garbage collector ${gc.toFixed(2)}. Self time, ms a frame:`);
    for (const t of top) console.log(`  ${f(t.msPerFrame)}  ${t.fn}`);
    console.log(`\nWhere the memory still sampled at the end was allocated (KB; the garbage's sources):`);
    for (const t of allocTop) console.log(`  ${String(t.kbLive).padStart(7)}  ${t.fn}`);
  }
  if (h.errs.length) console.error('errors:', h.errs.slice(0, 5));
} finally { await h.close(); }
