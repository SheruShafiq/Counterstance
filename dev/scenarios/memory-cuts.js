// The montage's cuts (HQ, 2026-11-07, QA's first-hour run: "Each next memory is built at the veil's cut, and the build outlasts the 0.18 s
// cover"): the prologue's watched montage from the birth to the wedding, every frame's work timed on the wall clock, the slow ones kept
// with what they were (the memory, the go's build, the draw, the programs compiled).
//   node dev/tools/run.mjs dev/scenarios/memory-cuts.js --size 1280x720 [--arg hero=vee] [--arg over=40]
// → { split: per memory its enter, join and link ms (and each place's load, streamed or not); cuts: the go's ms and the worst frame in a
//   memory's first second; slow: every frame over `over` ms with its draw, the made-ahead work and the owners of any new program; aheadMax }
const hero = ARGS.hero || 'vee', over = +(ARGS.over || 40), slow = [], cuts = [];
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('pencil', 100); Settings.set('hero', hero); Player.setHero(hero, true);
const info = () => { const i = R.renderer.info; return (i.programs || []).length; }, progNames = (from) => (R.renderer.info.programs || []).slice(from).map((q) => q.name + (q.cacheKey ? ':' + String(q.cacheKey).length : ''));
const owners = (from) => { const P = (R.renderer.info.programs || []).slice(from), out = P.map(() => new Set()), props = R.renderer.properties;
  R.scene.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) { const pr = props.get(m).currentProgram, k = P.indexOf(pr); if (k < 0) continue; let r = o, chain = []; while (r && chain.length < 4) { chain.push(r.name || r.type); r = r.parent; } if (out[k].size < 3) out[k].add((m.type || '') + (m.name ? '/' + m.name : '') + ' ' + (o.geometry ? o.geometry.type : '') + ' < ' + chain.slice(1).join('<')); } });
  return out.map((s, k) => (P[k].name || '?') + ': ' + ([...s].join(' | ') || 'not in the scene (a pass)')); };
let aheadMs = 0, aheadMax = 0; { const a0 = Prologue.ahead.bind(Prologue); Prologue.ahead = function () { const t0 = performance.now(); try { return a0(); } finally { aheadMs = performance.now() - t0; aheadMax = Math.max(aheadMax, aheadMs); } }; }
let drawMs = 0; { const rr = R.renderer, r0 = rr.render.bind(rr); rr.render = function (a, b) { const d0 = performance.now(); try { return r0(a, b); } finally { drawMs += performance.now() - d0; } }; }
let goMs = null; { const g0 = Prologue.go.bind(Prologue); Prologue.go = function (i) { const t0 = performance.now(), d = MEMORIES[i]; const r = g0(i); goMs = { id: d && d.id, ms: +(performance.now() - t0).toFixed(1), pre: Prologue.M && Prologue.M.f.__pre || null }; return r; }; }
const split = {}; { const w0 = World.load.bind(World); World.load = function (L) { const t0 = performance.now(), hit = !!(Streamer.ready && Streamer.ready.def === L); try { return w0(L); } finally { if (Prologue.live && !split['load ' + (L && L.id)]) split['load ' + (L && L.id)] = { ms: +(performance.now() - t0).toFixed(1), streamed: hit }; } }; } { const l0 = Prologue.link.bind(Prologue); Prologue.link = function (M) { const t0 = performance.now(); try { return l0(M); } finally { (split[M.def.id] = split[M.def.id] || {}).link = +(performance.now() - t0).toFixed(1); } }; } { const j0 = Descent.join.bind(Descent); Descent.join = function (M, P) { const t0 = performance.now(), n0 = M.t; const r = j0(M, P); (split[M.def.id] = split[M.def.id] || {}).join = +(performance.now() - t0).toFixed(1); split[M.def.id].simS = +(M.t - n0).toFixed(2); return r; }; }
for (const d of MEMORIES) { const e0 = d.enter; d.enter = function (M, P) { const t0 = performance.now(); const r = e0.call(this, M, P); (split[d.id] = split[d.id] || {}).enter = +(performance.now() - t0).toFixed(1); return r; }; }
let id = null, sinceCut = 0;
{ const f0 = Game.frame.bind(Game); Game.frame = function (t) { const p0 = info(); drawMs = 0; aheadMs = 0; goMs = null; const w0 = performance.now(), r = f0(t), ms = performance.now() - w0;
  const M = Prologue.M, now = M && M.def.id;
  if (now !== id) { id = now; sinceCut = 0; if (now) cuts.push({ id: now, go: goMs, worst: 0, prog: 0 }); }
  sinceCut++; const c = cuts[cuts.length - 1]; if (c && sinceCut <= 60) { c.worst = Math.max(c.worst, +ms.toFixed(1)); c.prog += info() - p0; }
  if (ms > over) slow.push({ id: now, f: sinceCut, ms: +ms.toFixed(1), draw: +drawMs.toFixed(1), prog: info() - p0, ahead: +aheadMs.toFixed(1), names: info() > p0 ? owners(p0) : undefined, go: goMs && goMs.ms });
  return r; }; }
Prologue.start(); Prologue.hero = hero; Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth'));
let g = 0; while (Prologue.live && g++ < 120 * 60) __run(1 / 60);
return { hero, aheadMax: +aheadMax.toFixed(1), split, cuts, slow, programs: info(), errs: (window.__errs || []).slice(0, 3) };
