// Audit experiment (audio): can a script close the loop on a sound it can't hear?
// A parametrised copy of Sound.parry (identical at x = 0, built on Sound._kit), rendered offline through the game's own chain,
// measured with dev/lab/audio-analysis.js, and searched (random search vs CMA-ES) toward a descriptor target.
// ARGS.mode: 'noise' | 'speed' | 'edit' | 'match'   ARGS.budget: renders per optimiser   ARGS.par: renders in flight at once
const AA = await import('/dev/lab/audio-analysis.js');
const K = Sound._kit;
const SECS = 2.6, MODE = ARGS.mode || 'edit', BUDGET = ARGS.budget || 300, PAR = ARGS.par || 10;
// ---- a seeded PRNG for common random numbers (same sparks, same noise offsets for every candidate) ----
const prng = (s) => () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// ---- the parametrised parry: names, log-bounds; value = exp(x) multiplier on the original number ----
const P = [
  ['tilt', 0.6, 1.6],     // upper partials' level: RING_A[i] * tilt^i
  ['ringLen', 0.4, 1.6],  // every partial's decay
  ['hiDamp', 0.5, 1.6],   // extra decay shortening on the upper partials: RING_D[i] * hiDamp^-(i/7)
  ['ringAmp', 0.4, 2.2],
  ['contactG', 0.3, 3],
  ['contactF', 0.5, 2],
  ['shingG', 0.3, 3],
  ['massG', 0.3, 2.5],
  ['wet', 0.2, 1.8],
];
const N = P.length;
const val = (x) => Object.fromEntries(P.map(([n, lo, hi], i) => [n, Math.min(hi, Math.max(lo, Math.exp(x[i])))]));
function ringP(t, f0, amp, dest, p) {
  const bus = K.ctx.createGain(); bus.connect(dest);
  const wet = K.ctx.createGain(); wet.gain.value = 0.55 * p.wet; bus.connect(wet); wet.connect(K.verbSend);
  for (let i = 0; i < K.RING_R.length; i++) {
    const o = K.ctx.createOscillator(), g = K.ctx.createGain(), dl = K.RING_D[i] * p.ringLen * Math.pow(p.hiDamp, -i / 7);
    const f = f0 * K.RING_R[i] * (1 + (Math.random() - 0.5) * 0.012), A = K.RING_A[i] * amp * Math.pow(p.tilt, i);
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.985, t + dl);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.00011, A), t + 0.0016); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.0016 + dl);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dl + 0.06);
  }
}
function parryP(p) { // Sound.parry({ pan: 0, weight: 'light', tier: 0 }) with its pitch jitter fixed at 1 and the knobs above
  const t = K.now() + 0.001, d = K.out('sfx', 0), L = 1.6, f0 = 2040;
  ringP(t, f0, 0.62 * L * p.ringAmp, d, p);
  K.noise({ t, a: 0.0012, d: 0.055, gain: 0.47 * L * p.contactG, dest: d, filter: 'bandpass', f: 4300 * p.contactF, q: 0.85, verbAmt: 0.66 * p.wet });
  K.noise({ t: t + 0.004, a: 0.012, d: 0.16, gain: 0.17 * L * p.shingG, dest: d, filter: 'bandpass', f: 1500, f2: 7200, q: 4.2, fTime: 0.13, verbAmt: 1 * p.wet });
  K.tone({ type: 'sine', f: 165, f2: 58, t, a: 0.002, d: 0.15, gain: 0.3 * L * p.massG, dest: d, fEnd: 0.11 });
  for (let i = 0; i < 9; i++) K.crack({ t: t + rand(0.14, 0.85), gain: rand(0.012, 0.045), dest: K.out('sfx', clamp(rand(-0.4, 0.4), -1, 1)), f: rand(3500, 9000), d: rand(0.002, 0.006) });
}
// ---- render one candidate (seeded), measure it ----
const THIRD = []; for (let k = -16; k <= 13; k++) THIRD.push(1000 * Math.pow(2, k / 3)); // 25 Hz .. 20 kHz centres
function startRender(fn, seed) { const mr = Math.random, ar = window.__audioRnd; if (seed != null) { Math.random = prng(seed); window.__audioRnd = Math.random; } try { return Sound._render(fn, SECS); } finally { Math.random = mr; window.__audioRnd = ar; } } // (the harness rebinds Math.random to __audioRnd inside every Sound call)
function describeBuf(buf) {
  const A = AA.analyse(buf), m = A.m, binHz = A.sr / A.N;
  const spec3 = THIRD.map((fc) => { const lo = Math.floor(fc / Math.pow(2, 1 / 6) / binHz), hi = Math.ceil(fc * Math.pow(2, 1 / 6) / binHz); let s = 0; for (let f = 0; f < A.frames; f++) for (let b = Math.max(1, lo); b <= Math.min(A.bins - 1, hi); b++) s += A.spec[f * A.bins + b]; return 10 * Math.log10(s + 1e-12); });
  const env10 = []; for (let k = 0; k < 120; k++) { const a = A.env[2 * k] || 0, b = A.env[2 * k + 1] || 0; env10.push(20 * Math.log10(Math.sqrt((a * a + b * b) / 2) + 1e-9)); } // 10 ms steps, first 1.2 s
  return { m, spec3, env10 };
}
async function evalMany(xs, seed) { // xs in flight PAR at a time
  const out = new Array(xs.length); let i = 0;
  async function worker() { while (i < xs.length) { const k = i++; const p = val(xs[k]); const buf = await startRender(() => parryP(p), seed); out[k] = describeBuf(buf); } }
  await Promise.all(Array.from({ length: Math.min(PAR, xs.length) }, worker)); return out;
}
// ---- CMA-ES (compact; Hansen's purecma, with a Jacobi eigensolver) ----
function eigSym(Ain) { const n = Ain.length, A = Ain.map((r) => r.slice()), V = A.map((_, i) => A.map((_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) { let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q]; if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(A[p][q]) < 1e-30) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; } } }
  return { d: A.map((r, i) => Math.max(1e-20, r[i])), V }; }
const gauss = (() => { let r = prng(777); return () => { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }; })();
async function cmaes(loss, x0, sigma0, budget, seed) {
  const n = x0.length, lam = 4 + Math.floor(3 * Math.log(n)), mu = Math.floor(lam / 2);
  let w = Array.from({ length: mu }, (_, i) => Math.log(mu + 0.5) - Math.log(i + 1)); const sw = w.reduce((a, b) => a + b); w = w.map((v) => v / sw);
  const mueff = 1 / w.reduce((a, b) => a + b * b, 0), cc = (4 + mueff / n) / (n + 4 + 2 * mueff / n), cs = (mueff + 2) / (n + mueff + 5);
  const c1 = 2 / ((n + 1.3) ** 2 + mueff), cmu = Math.min(1 - c1, 2 * (mueff - 2 + 1 / mueff) / ((n + 2) ** 2 + mueff)), damps = 1 + 2 * Math.max(0, Math.sqrt((mueff - 1) / (n + 1)) - 1) + cs;
  const chiN = Math.sqrt(n) * (1 - 1 / (4 * n) + 1 / (21 * n * n));
  let xm = x0.slice(), sigma = sigma0, pc = new Array(n).fill(0), ps = new Array(n).fill(0), C = x0.map((_, i) => x0.map((_, j) => (i === j ? 1 : 0))), B = C.map((r) => r.slice()), D = new Array(n).fill(1);
  let evals = 0, gen = 0, best = { f: Infinity }; const trace = [];
  while (evals + lam <= budget) {
    const zs = [], ys = [], xs = [];
    for (let k = 0; k < lam; k++) { const z = Array.from({ length: n }, gauss), y = B.map((row) => row.reduce((s, b, j) => s + b * D[j] * z[j], 0)); zs.push(z); ys.push(y); xs.push(xm.map((v, i) => v + sigma * y[i])); }
    const ds = await evalMany(xs, seed); evals += lam; gen++;
    const fs = ds.map((d, k) => loss(d, xs[k]));
    const idx = fs.map((f, k) => k).sort((a, b) => fs[a] - fs[b]);
    if (fs[idx[0]] < best.f) best = { f: fs[idx[0]], x: xs[idx[0]], d: ds[idx[0]] };
    trace.push([evals, +best.f.toFixed(3)]);
    const xold = xm.slice(); xm = xm.map((_, i) => idx.slice(0, mu).reduce((s, k, r) => s + w[r] * xs[k][i], 0));
    const yw = xm.map((v, i) => (v - xold[i]) / sigma);
    const Bt_yw = B[0].map((_, j) => B.reduce((s, row, i) => s + row[j] * yw[i], 0)), invsq = B.map((row) => row.reduce((s, b, j) => s + b * Bt_yw[j] / Math.sqrt(D[j] * D[j]), 0)); // C^-1/2 yw (D holds sqrt eigenvalues)
    ps = ps.map((v, i) => (1 - cs) * v + Math.sqrt(cs * (2 - cs) * mueff) * invsq[i]);
    const psn = Math.hypot(...ps), hsig = psn / Math.sqrt(1 - Math.pow(1 - cs, 2 * gen)) / chiN < 1.4 + 2 / (n + 1) ? 1 : 0;
    pc = pc.map((v, i) => (1 - cc) * v + hsig * Math.sqrt(cc * (2 - cc) * mueff) * yw[i]);
    const art = idx.slice(0, mu).map((k) => xs[k].map((v, i) => (v - xold[i]) / sigma));
    C = C.map((row, i) => row.map((c, j) => (1 - c1 - cmu) * c + c1 * (pc[i] * pc[j] + (1 - hsig) * cc * (2 - cc) * c) + cmu * art.reduce((s, a, r) => s + w[r] * a[i] * a[j], 0)));
    sigma *= Math.exp((cs / damps) * (psn / chiN - 1));
    const E = eigSym(C); B = E.V; D = E.d.map(Math.sqrt);
  }
  return { best, evals, gens: gen, sigma, trace };
}
async function randomSearch(loss, x0, spread, budget, seed) {
  const r = prng(4242); const xs = [x0.slice()]; while (xs.length < budget) xs.push(x0.map((v, i) => v + (r() * 2 - 1) * spread));
  const ds = await evalMany(xs, seed); let best = { f: Infinity }; const trace = [];
  ds.forEach((d, k) => { const f = loss(d, xs[k]); if (f < best.f) best = { f, x: xs[k], d }; if ((k + 1) % 20 === 0) trace.push([k + 1, +best.f.toFixed(3)]); });
  return { best, evals: budget, trace };
}
const pick = (d) => ({ cE: Math.round(d.m.centroidEarlyHz), cL: Math.round(d.m.centroidLateHz), len: +d.m.lengthS.toFixed(3), L400: +d.m.loudest400Db.toFixed(2), peak: +d.m.peakDb.toFixed(2), atk: d.m.attackMs, mid: +(d.m.bands.mid * 100).toFixed(1), high: +(d.m.bands.high * 100).toFixed(1), low: +(d.m.bands.low * 100).toFixed(1) });
const fmtP = (x) => Object.fromEntries(Object.entries(val(x)).map(([k, v]) => [k, +v.toFixed(3)]));
const x0 = new Array(N).fill(0), SEED = 9001;
Sound.init(); Sound.setVolume(Settings.get('volume'));

if (MODE === 'noise') { // how much a descriptor moves between two renders of the same sound (the original parry, unseeded and seeded)
  const un = [], se = [];
  for (let k = 0; k < 10; k++) un.push(pick(describeBuf(await startRender(() => Sound.parry({}), null))));
  for (let k = 0; k < 10; k++) se.push(pick(describeBuf(await startRender(() => parryP(val(x0)), SEED))));
  const stat = (arr, key) => { const v = arr.map((o) => o[key]), m = v.reduce((a, b) => a + b) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); return `${m.toFixed(2)} ± ${sd.toFixed(3)}`; };
  return { unseededOriginalParry: Object.fromEntries(Object.keys(un[0]).map((k) => [k, stat(un, k)])), seededCopy: Object.fromEntries(Object.keys(se[0]).map((k) => [k, stat(se, k)])) };
}
if (MODE === 'speed2') { const ts = []; for (let k = 0; k < 30; k++) { const t0 = performance.now(); await startRender(() => parryP(val(x0)), SEED); ts.push(Math.round(performance.now() - t0)); }
  const tq = []; for (let k = 0; k < 10; k++) { const t0 = performance.now(); await Sound._render(() => {}, SECS); tq.push(Math.round(performance.now() - t0)); }
  const tz = []; for (let k = 0; k < 10; k++) { const t0 = performance.now(); const c = new OfflineAudioContext(2, Math.ceil(44100 * SECS), 44100); const o = c.createOscillator(); o.connect(c.destination); o.start(); await c.startRendering(); tz.push(Math.round(performance.now() - t0)); }
  return { parryMs: ts.join(' '), emptyGameChainMs: tq.join(' '), bareContextMs: tz.join(' ') }; }
if (MODE === 'speed') { // renders per minute: render alone, analysis alone, sequential vs in flight together
  const t0 = performance.now(); const bufs = []; for (let k = 0; k < 20; k++) bufs.push(await startRender(() => parryP(val(x0)), SEED)); const tR = performance.now() - t0;
  const t1 = performance.now(); for (const b of bufs) describeBuf(b); const tA = performance.now() - t1;
  const xs = Array.from({ length: 40 }, () => x0.slice()); const out = {};
  for (const par of [1, 4, 10]) { const save = PAR; const t2 = performance.now(); let i = 0; await Promise.all(Array.from({ length: par }, async () => { while (i < xs.length) { i++; describeBuf(await startRender(() => parryP(val(x0)), SEED)); } })); out['par' + par + '_perMin'] = Math.round(40 / ((performance.now() - t2) / 60000)); }
  return { renderMsEach: +(tR / 20).toFixed(1), analyseMsEach: +(tA / 20).toFixed(1), secondsOfAudio: SECS, ...out, cores: navigator.hardwareConcurrency };
}
const base = (await evalMany([x0], SEED))[0];
if (MODE === 'edit') { // "the same parry, 20% brighter at the strike, a 25% shorter tail, the same loudness": minimal change
  const T = { cE: base.m.centroidEarlyHz * 1.2, len: base.m.lengthS * 0.75, L400: base.m.loudest400Db };
  const loss = (d, x) => ((d.m.centroidEarlyHz / T.cE - 1) / 0.03) ** 2 + ((d.m.lengthS / T.len - 1) / 0.05) ** 2 + ((d.m.loudest400Db - T.L400) / 0.5) ** 2 + 0.5 * x.reduce((s, v) => s + v * v, 0);
  const t0 = performance.now(); const rs = await randomSearch(loss, x0, 0.7, BUDGET, SEED); const tRS = performance.now() - t0;
  const t1 = performance.now(); const cm = await cmaes(loss, x0, 0.3, BUDGET, SEED); const tCM = performance.now() - t1;
  // the winner, re-rendered with other dice: does the edit hold when the sparks and noise fall differently?
  const holds = []; for (const s of [11, 22, 33]) holds.push(pick((await evalMany([cm.best.x], s))[0]));
  return { target: { cE: Math.round(T.cE), len: +T.len.toFixed(3), L400: +T.L400.toFixed(2) }, base: pick(base),
    random: { loss: +rs.best.f.toFixed(3), got: pick(rs.best.d), params: fmtP(rs.best.x), sec: +(tRS / 1000).toFixed(1), trace: rs.trace },
    cmaes: { loss: +cm.best.f.toFixed(3), got: pick(cm.best.d), params: fmtP(cm.best.x), gens: cm.gens, sec: +(tCM / 1000).toFixed(1), trace: cm.trace },
    winnerOtherDice: holds };
}
if (MODE === 'match') { // a "reference" made by hidden knobs: can the loop find a parry that matches its spectrum and envelope?
  const r = prng(ARGS.ref || 5); const xh = P.map(([, lo, hi]) => Math.log(lo) + r() * (Math.log(hi) - Math.log(lo)));
  const ref = (await evalMany([xh], 31337))[0]; // other dice than the search's: the reference is never exactly reproducible, as a real clip wouldn't be
  const dist = (d) => { let s = 0; for (let i = 0; i < THIRD.length; i++) { const a = Math.max(d.spec3[i], ref.spec3[i] - 60), b = Math.max(ref.spec3[i], ref.spec3[i] - 60); s += ((a - b) / 3) ** 2; } let e = 0; for (let i = 0; i < 120; i++) { const a = Math.max(-70, d.env10[i]), b = Math.max(-70, ref.env10[i]); e += ((a - b) / 3) ** 2; } return s / THIRD.length + e / 120; };
  const loss = (d) => dist(d);
  const t1 = performance.now(); const cm = await cmaes(loss, x0, 0.4, BUDGET, SEED); const tCM = performance.now() - t1;
  const t0 = performance.now(); const rs = await randomSearch(loss, x0, 1.0, BUDGET, SEED); const tRS = performance.now() - t0;
  const pe = (x) => +Math.sqrt(x.reduce((s, v, i) => s + (Math.log(val([...x])[P[i][0]]) - Math.log(val(xh)[P[i][0]])) ** 2, 0) / N).toFixed(3);
  const specErr = (d) => +Math.sqrt(THIRD.reduce((s, _, i) => s + (Math.max(d.spec3[i], ref.spec3[i] - 60) - ref.spec3[i]) ** 2, 0) / THIRD.length).toFixed(2);
  const envErr = (d) => +Math.sqrt(ref.env10.reduce((s, v, i) => s + (Math.max(-70, d.env10[i]) - Math.max(-70, v)) ** 2, 0) / 120).toFixed(2);
  return { hidden: fmtP(xh), ref: pick(ref), start: { loss: +loss(base).toFixed(2), specRmsDb: specErr(base), envRmsDb: envErr(base), paramLogRms: pe(x0) },
    cmaes: { loss: +cm.best.f.toFixed(3), specRmsDb: specErr(cm.best.d), envRmsDb: envErr(cm.best.d), found: fmtP(cm.best.x), paramLogRms: pe(cm.best.x), got: pick(cm.best.d), sec: +(tCM / 1000).toFixed(1), trace: cm.trace.filter((_, i) => i % 3 === 0) },
    random: { loss: +rs.best.f.toFixed(3), specRmsDb: specErr(rs.best.d), envRmsDb: envErr(rs.best.d), paramLogRms: pe(rs.best.x), sec: +(tRS / 1000).toFixed(1) } };
}
