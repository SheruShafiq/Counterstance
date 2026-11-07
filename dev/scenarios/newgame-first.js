// New Game's first frames (HQ, 2026-11-07: "QA pinned the 2 s freeze on New Game: the dive's first draw takes 1942 ms, 1934 of it inside
// renderer.render, compiling 78 programs and uploading 56 textures and 113 geometries"): the title held a while (the launch's burn run as a
// player's browser runs it, unless --arg burn=0), then New Game the way the QA route presses it; each of the first frames timed (gl.finish)
// with what it compiled and uploaded, and the draw's own share.
//   node dev/tools/run.mjs dev/scenarios/newgame-first.js [--arg burn=0] [--arg idle=6] [--arg hero=vee] [--arg early=N: New Game N frames into the
//   dive's warm, not waiting for it] [--arg who=1|2: the materials behind each new program, and how their keys differ] [--arg prof=1]
await import('/dev/drive.js');
if (typeof Variant !== 'undefined') for (const [id, d] of Object.entries(Variant.defs)) if (d && d.dev) delete Variant.v[id];
Settings.v.partner = false; const hero = ARGS.hero || 'vee';
Sound.init(); Sound.setVolume(0); // (the title's own first key press starts the sound before anyone reaches New Game: main.js)
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('hero', hero); Player.setHero(hero, true);
const r = R.renderer, gl = r.getContext(), inf = () => ({ prog: (r.info.programs || []).length, tex: r.info.memory.textures, geo: r.info.memory.geometries });
const out = { state0: `${Game.mode}/${Game.state}`, burn: null, idle: [] };
// the title's idle: what a player's browser does while the shot holds (Gfx.launch skips the burn under automation; here it's run by hand)
const t0 = performance.now(); if (typeof Descent !== 'undefined') Descent.prepare(); out.prepareMs = Math.round(performance.now() - t0);
if (ARGS.burn !== 0 && Gfx.burnOn()) { const b = Gfx.burn(); for (let i = 0; i < 4000 && !Gfx.last; i++) { const a = performance.now(); __run(1 / 60); gl.finish(); out.idle.push(performance.now() - a); await Gfx.tick(); } out.burn = Gfx.last; await b; }
for (let i = 0; i < (ARGS.early ?? 4000) && (Descent.warming || !Descent.warmed); i++) { const a = performance.now(); __run(1 / 60); gl.finish(); out.idle.push(performance.now() - a); const g = performance.now(); await Gfx.tick(); gl.finish(); (out.gaps = out.gaps || []).push(performance.now() - g); }
if (out.gaps) { const g = out.gaps.slice().sort((x, y) => y - x); out.gaps = { n: g.length, worst: g.slice(0, 6).map((v) => +v.toFixed(1)) }; } out.warmed = Descent.warmed; out.laps = (Descent.warmLaps || []).filter((l) => l[1] > 8);
for (let i = 0; i < (ARGS.early != null ? 0 : (ARGS.idle ?? 3) * 60); i++) { const a = performance.now(); __run(1 / 60); gl.finish(); out.idle.push(performance.now() - a); }
const idleS = out.idle.slice().sort((a, b) => a - b); out.idle = { n: idleS.length, p50: +(idleS[idleS.length >> 1] || 0).toFixed(1), worst: +(idleS[idleS.length - 1] || 0).toFixed(1) };
out.warmAtPress = { warming: !!Descent.warming, warmed: Descent.warmed, pre: !!Descent.pre };
// New Game (the QA route's own press: dev/playthrough.js)
let drawMs = 0; const r0 = r.render; r.render = function () { const a = performance.now(); try { return r0.apply(this, arguments); } finally { drawMs += performance.now() - a; } };
const lights = () => { const L = []; R.scene.traverseVisible((o) => { if (o.isLight) L.push(`${o.type}${o.name ? '#' + o.name : ''}<${o.parent && (o.parent.name || o.parent.type)}`); }); return L; }; out.lightsTitle = lights();
const prof = out.prof = {}; if (ARGS.prof) for (const [o, k, nm] of [[Prologue, 'go', 'Prologue.go'], [Prologue, 'start', 'Prologue.start'], [Descent, 'build', 'Descent.build'], [Descent, 'street', 'Descent.street'], [Descent, 'join', 'Descent.join'], [IntroSound, 'start', 'IntroSound.start'], [Pencil, 'warm', 'Pencil.warm'], [Campaign, 'start', 'Campaign.start'], [Menu, 'close', 'Menu.close'], [ProUI, 'show', 'ProUI.show'], [Game, 'frame', 'Game.frame'], [Title, 'release', 'Title.release'], [Descent, 'tick', 'Descent.tick'], [Prologue, 'sim', 'Prologue.sim'], [Sound, 'init', 'Sound.init'], [Enemies, 'reset', 'Enemies.reset'], [Threats, 'reset', 'Threats.reset'], [FX, 'reset', 'FX.reset'], [Input, 'lock', 'Input.lock'], [ProUI, 'fade', 'ProUI.fade'], [ProUI, 'set', 'ProUI.set'], [Prologue, 'leave', 'Prologue.leave'], [Music, 'stop', 'Music.stop']]) { if (!o || typeof o[k] !== 'function') continue; const f0 = o[k]; o[k] = function () { const a = performance.now(); try { return f0.apply(this, arguments); } finally { const ms = performance.now() - a; if (ms > 2) (prof[nm] = prof[nm] || []).push(+ms.toFixed(1)); } }; }
const frames = []; let base = inf();
if (Descent.on()) setTimeout(() => Campaign.start(), 30); else Campaign.start();
for (let f = 0; f < 240; f++) {
  drawMs = 0; const a = performance.now(); __run(1 / 60); gl.finish(); const ms = performance.now() - a, n = inf();
  const M = typeof Prologue !== 'undefined' && Prologue.M;
  frames.push({ f, ms: +ms.toFixed(1), draw: +drawMs.toFixed(1), prog: n.prog - base.prog, tex: n.tex - base.tex, geo: n.geo - base.geo, mem: M ? M.def.id : '', pencil: typeof Pencil !== 'undefined' && !!Pencil.live, cover: typeof Title !== 'undefined' && Title.covers ? !!Title.covers() : null, rt: R.composer ? R.composer.renderTarget1.width + 'x' + R.composer.renderTarget1.height + (R.composer.renderTarget1.depthTexture ? 'd' : '') : '', passes: R.composer ? R.composer.passes.filter((q) => q.enabled).length : 0, ready: M && M.f.dv ? M.f.dv.ready : null, t: M ? +M.t.toFixed(2) : null });
  if (n.prog > base.prog && ARGS.who) { const fresh = new Set((r.info.programs || []).slice(base.prog)), who = []; const seen = (o, m) => { const pg = r.properties.get(m).currentProgram; if (pg && fresh.has(pg)) { let q = o, path = []; while (q && path.length < 4) { path.push(q.name || q.type); q = q.parent; } who.push(`${m.type}${m.name ? '#' + m.name : ''} @ ${path.join('<')}${o.visible ? '' : ' (hidden)'}`); fresh.delete(pg); } };
    for (const sc of [R.scene, ...(ARGS.who > 1 ? [] : [])]) sc.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) seen(o, m); }); if (R.composer) for (const [pi, ps] of R.composer.passes.entries()) for (const [k2, v] of Object.entries(ps)) for (const m of [].concat(v || [])) if (m && m.isMaterial) seen({ name: `pass${pi}:${ps.constructor.name}.${k2}`, visible: ps.enabled }, m); for (const k of Object.keys(window)) { const v = window[k]; if (v && typeof v === 'object' && !v.isObject3D) for (const kk of Object.keys(v)) { const m = v[kk]; if (m && m.isMaterial) seen({ name: k + '.' + kk, visible: true }, m); } }
    if (ARGS.who > 1) { const all = r.info.programs || [], nw = all.slice(base.prog); frames[frames.length - 1].keys = nw.slice(0, 3).map((q) => { const k = q.cacheKey.split(','), twin = all.slice(0, base.prog).map((o) => o.cacheKey.split(',')).filter((o) => o.length === k.length).map((o) => [o.reduce((n, v, i) => n + (v !== k[i]), 0), o]).sort((x, y) => x[0] - y[0])[0]; return { n: k.length, diff: twin ? twin[1].map((v, i) => v !== k[i] ? `${i}: warm ${v} / frame ${k[i]}` : null).filter(Boolean) : 'no twin' }; }); }
    frames[frames.length - 1].who = who; frames[frames.length - 1].left = fresh.size; }
  if (n.prog > base.prog) frames[frames.length - 1].names = (r.info.programs || []).slice(base.prog).map((q) => q.name + (q.cacheKey ? ':' + String(q.cacheKey).length : ''));
  if (f === 2) out.lightsDive = lights();
  base = n; do await Gfx.tick(); while (performance.now() - a < 1000 / 60); // (paced to real time, as a browser at 60 Hz: the hold's work runs in the frame's idle)
}
r.render = r0;
const big = frames.filter((x) => x.ms > 50 || x.prog || x.tex > 2 || x.geo > 5);
return { ...out, worst: Math.max(...frames.map((x) => x.ms)), over100: frames.filter((x) => x.ms > 100).length, big: big.slice(0, 20), firstReady: (frames.find((x) => x.ready) || {}).f, errs: __errs.slice(0, 5) };
