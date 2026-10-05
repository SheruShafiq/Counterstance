// Audit (chars): per-frame CPU cost and allocations of the hero figure build. Scratch only.
//   node perf.mjs
import { open } from './headless.mjs';

const H = await open({ w: 1280, h: 720, seed: 1, gpu: true });
const page = H.page;
await page.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
const cdp = await page.context().newCDPSession(page);

const setup = async (hero, ink, moving) => page.evaluate(({ hero, ink, moving }) => {
  Settings.set('inkLook', !!ink); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  Player.setHero(hero, true); place(-95, 7, 0); __run(0.6);
  if (moving) { hold('KeyW', true); __run(0.8); }
  return { state: Player.state, spd: Math.hypot(Player.vx, Player.vz) };
}, { hero, ink, moving });

// time N direct calls of fig.update at a 120 Hz real clock (cloth sees dt = 1/120, as on the phone's target)
const timeUpdate = (N) => page.evaluate((N) => {
  const f = Player.fig, J = Player.J, t0 = performance.now();
  for (let i = 0; i < N; i++) { Time.real += 1 / 120; Player.time += 1 / 120; f.update(J, Player); }
  const ms = (performance.now() - t0) / N;
  const t1 = performance.now(); for (let i = 0; i < N; i++) solveRig(Player, J); const rig = (performance.now() - t1) / N;
  return { msPerUpdate: +ms.toFixed(4), msSolveRig: +rig.toFixed(4) };
}, N);

const census = () => page.evaluate(() => {
  const f = Player.fig; let verts = 0, tris = 0, meshes = 0, dynBytes = 0, dynVerts = 0;
  f.group.traverse((o) => { if (o.isMesh && o.visible && (!o.parent || o.parent.visible !== false)) { let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; if (!vis) return; meshes++; const g = o.geometry; verts += g.attributes.position.count; tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3; } });
  if (f.lofts) for (const l of f.lofts) { dynVerts += l.pos.length / 3; dynBytes += l.pos.byteLength + l.nor.byteLength; }
  const ropes = (f.ropes || []).length + Object.keys(Player.ribbons).length;
  // draw calls: render with and without the hero
  R.renderer.info.autoReset = false; R.renderer.info.reset(); Game.draw(0); const withH = { calls: R.renderer.info.render.calls, tris: R.renderer.info.render.triangles };
  f.setVisible(false); for (const k in Player.ribbons) Player.ribbons[k].mesh.visible = false; Player.smear.mesh.visible = false;
  const vis0 = Player.visible; Player.visible = false; R.renderer.info.reset(); Game.draw(0); const without = { calls: R.renderer.info.render.calls, tris: R.renderer.info.render.triangles };
  Player.visible = vis0; f.setVisible(true); R.renderer.info.autoReset = true;
  return { meshes, verts, tris: Math.round(tris), loftCount: f.lofts ? f.lofts.length : 0, dynVerts, dynBytesPerFrame: dynBytes, ropes, drawCallsHero: withH.calls - without.calls, trisHero: withH.tris - without.tris, sceneCalls: withH.calls };
});

// allocation sampling over N updates (CDP heap sampling: bytes allocated, attributed to the function that allocated)
const allocs = async (N) => {
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 256 });
  await page.evaluate((N) => { const f = Player.fig, J = Player.J; for (let i = 0; i < N; i++) { Time.real += 1 / 120; Player.time += 1 / 120; f.update(J, Player); } }, N);
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  const by = new Map(); let total = 0;
  const walk = (n) => { const self = n.selfSize || 0; if (self) { const cf = n.callFrame, k = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}:${cf.lineNumber + 1}`; by.set(k, (by.get(k) || 0) + self); total += self; } for (const c of n.children || []) walk(c); };
  walk(profile.head);
  // sampled heap = live at stop; use samples' sizes as a proxy of what was allocated (sampling profiler keeps only live samples unless includeObjectsCollectedBy... flags)
  const top = [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => [k, Math.round(v / N) + ' B/update']);
  return { sampledBytesPerUpdate: Math.round(total / N), top };
};

const out = {};
for (const [hero, ink] of [['vee', 0], ['clyde', 0], ['vee', 1]]) {
  for (const moving of [0, 1]) {
    const k = `${hero}${ink ? '_ink' : ''}_${moving ? 'run' : 'idle'}`;
    out[k] = { setup: await setup(hero, ink, moving) };
    await timeUpdate(200); // warm the JIT
    const runs = []; for (let r = 0; r < 5; r++) runs.push(await timeUpdate(400));
    out[k].msPerUpdate_median = runs.map((r) => r.msPerUpdate).sort((a, b) => a - b)[2];
    out[k].msSolveRig_median = runs.map((r) => r.msSolveRig).sort((a, b) => a - b)[2];
    out[k].census = await census();
    if (moving && !ink) {
      // GC pressure: heap growth over N updates with collection forced before (needs no flags: gc via CDP)
      await cdp.send('HeapProfiler.collectGarbage');
      const h0 = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0);
      await page.evaluate(() => { const f = Player.fig, J = Player.J; for (let i = 0; i < 300; i++) { Time.real += 1 / 120; Player.time += 1 / 120; f.update(J, Player); } });
      const h1 = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0);
      out[k].heapGrowthPerUpdate_B = Math.round((h1 - h0) / 300);
      // sampling with collected objects included
      await cdp.send('HeapProfiler.enable');
      await cdp.send('HeapProfiler.startSampling', { samplingInterval: 128, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
      await page.evaluate(() => { const f = Player.fig, J = Player.J; for (let i = 0; i < 300; i++) { Time.real += 1 / 120; Player.time += 1 / 120; f.update(J, Player); } });
      const { profile } = await cdp.send('HeapProfiler.stopSampling');
      const by = new Map(); let total = 0;
      const walk = (n) => { const self = n.selfSize || 0; if (self) { const cf = n.callFrame, kk = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop().split('?')[0]}:${cf.lineNumber + 1}`; by.set(kk, (by.get(kk) || 0) + self); total += self; } for (const c of n.children || []) walk(c); };
      walk(profile.head);
      out[k].allocBytesPerUpdate = Math.round(total / 300);
      out[k].allocTop = [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([kk, v]) => `${kk} ${Math.round(v / 300)} B`);
    }
  }
}
// an enemy's (ink capsule) figure, for scale
out.enemy = await page.evaluate(() => {
  const e = Enemies.spawn('ronin', Player.x, Player.z - 4, { spawn: 'none' }); __run(0.3);
  const t0 = performance.now(); for (let i = 0; i < 2000; i++) e.fig.update(e.J, e); const ms = (performance.now() - t0) / 2000;
  let meshes = 0; e.fig.group.traverse((o) => { if (o.isMesh && o.visible) meshes++; });
  return { msPerUpdate: +ms.toFixed(4), meshes };
});
out.errs = await page.evaluate(() => __errs.slice(0, 3));
console.log(JSON.stringify(out, null, 1));
await H.close();
