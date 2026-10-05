// Audit (chars): where the hero figure's time and garbage go, and how much a 3-line fix removes. Scratch only; patches live in the page, never the repo.
import { open } from './headless.mjs';
const H = await open({ w: 960, h: 540, seed: 1, gpu: true });
const page = H.page;
await page.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
const cdp = await page.context().newCDPSession(page);

const setup = (hero, moving) => page.evaluate(({ hero, moving }) => {
  hold('KeyW', false); Settings.set('inkLook', false); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  Player.setHero(hero, true); place(-95, 7, 0); __run(0.8);
  if (moving) { hold('KeyW', true); __run(0.8); }
  return { state: Player.state, spd: +Math.hypot(Player.vx, Player.vz).toFixed(2) };
}, { hero, moving });
const loop = (N) => page.evaluate((N) => { const f = Player.fig, J = Player.J, t0 = performance.now(); for (let i = 0; i < N; i++) { Time.real += 1 / 120; Player.time += 1 / 120; f.update(J, Player); } return (performance.now() - t0) / N; }, N);
const timeMed = async () => { await loop(300); const r = []; for (let i = 0; i < 7; i++) r.push(await loop(400)); r.sort((a, b) => a - b); return +r[3].toFixed(4); };
const alloc = async () => {
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 128, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  await loop(300);
  const { profile } = await cdp.send('HeapProfiler.stopSampling'); let total = 0; const walk = (n) => { total += n.selfSize || 0; for (const c of n.children || []) walk(c); }; walk(profile.head);
  return Math.round(total / 300);
};
const cpu = async () => {
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 50 }); await cdp.send('Profiler.start');
  await loop(3000);
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n])); const dts = profile.timeDeltas; let tot = 0;
  profile.samples.forEach((id, i) => { const n = byId.get(id), cf = n.callFrame, k = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop().split('?')[0]}:${cf.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + (dts[i] || 0)); tot += dts[i] || 0; });
  return [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${(100 * v / tot).toFixed(1)}% ${k}`);
};

const out = {};
await setup('vee', 1); out.vee_run_cpu = await cpu();
// the experiment: three allocation fixes, patched into the page (not the repo)
await page.evaluate(() => {
  window.__orig = { commit: Loft.prototype.commit, follow: HeroFigure.prototype.follow }; window.__patch = {};
  window.__patch.commit = function () { // Math.hypot(nx, ny, nz) → Math.sqrt: V8 boxes a variadic builtin's double arguments
    const P = this.pos, N = this.nor, R = this.R, C = this.C, cl = this.closed;
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      let jm = j - 1, jp = j + 1; if (cl) { if (jm < 0) jm = C - 2; if (jp >= C) jp = 1; } else { jm = Math.max(0, jm); jp = Math.min(C - 1, jp); }
      const im = Math.max(0, i - 1), ip = Math.min(R - 1, i + 1), a = (i * C + jm) * 3, b = (i * C + jp) * 3, c = (im * C + j) * 3, d = (ip * C + j) * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, k = (i * C + j) * 3; N[k] = nx / L; N[k + 1] = ny / L; N[k + 2] = nz / L;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  };
  window.__patch.follow = function (p, i, C, w, dt) { // the same spring, no [[q, tg]] arrays per sub-step
    const S = p.sim, k = i * 3, X = p.sp, V = p.sv, vel = this.vel;
    if (!p.warm || Math.abs(X[k] - C.x) + Math.abs(X[k + 1] - C.y) + Math.abs(X[k + 2] - C.z) > 1.5) { X[k] = C.x; X[k + 1] = C.y; X[k + 2] = C.z; V[k] = V[k + 1] = V[k + 2] = 0; }
    const K = lerp(S.k0, S.k1, w), D = 2 * Math.sqrt(K) * S.d, tx = C.x - vel.x * S.drag * w, ty = C.y + Math.abs(vel.y) * S.drag * w * 0.3, tz = C.z - vel.z * S.drag * w;
    for (let t = dt; t > 1e-5; t -= 1 / 240) { const h = Math.min(t, 1 / 240);
      V[k] += (K * (tx - X[k]) - D * V[k]) * h; X[k] += V[k] * h; V[k + 1] += (K * (ty - X[k + 1]) - D * V[k + 1]) * h; X[k + 1] += V[k + 1] * h; V[k + 2] += (K * (tz - X[k + 2]) - D * V[k + 2]) * h; X[k + 2] += V[k + 2] * h; }
    let ox = X[k] - C.x, oy = X[k + 1] - C.y, oz = X[k + 2] - C.z; const L = Math.sqrt(ox * ox + oy * oy + oz * oz), mx = S.max * w;
    if (L > mx && L > 0) { const f = mx / L; ox *= f; oy *= f; oz *= f; X[k] = C.x + ox; X[k + 1] = C.y + oy; X[k + 2] = C.z + oz; }
    C.set(X[k], X[k + 1], X[k + 2]);
  };
});
const use = (which) => page.evaluate((w) => { const o = w ? window.__patch : window.__orig; Loft.prototype.commit = o.commit; HeroFigure.prototype.follow = o.follow; }, which);
const minOf = async () => { await loop(300); let m = 1e9; for (let i = 0; i < 9; i++) m = Math.min(m, await loop(300)); return +m.toFixed(4); };
for (const hero of ['vee', 'clyde']) for (const moving of [0, 1]) {
  await setup(hero, moving); const k = hero + (moving ? '_run' : '_idle') + '_AB'; const A = [], B = [];
  for (let r = 0; r < 4; r++) { await use(0); A.push(await minOf()); await use(1); B.push(await minOf()); }
  await use(0); const aA = await alloc(); await use(1); const aB = await alloc();
  out[k] = { baseMinMs: Math.min(...A), patchedMinMs: Math.min(...B), baseAll: A, patchedAll: B, allocBase: aA, allocPatched: aB };
}
await use(1); await setup('vee', 1); out.vee_run_patched_cpu = await cpu();
// is the patched figure the same shape? compare vertex buffers after one identical update from a fresh state
out.errs = await page.evaluate(() => __errs.slice(0, 3));
console.log(JSON.stringify(out, null, 1));
await H.close();
