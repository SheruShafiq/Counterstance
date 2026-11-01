// The arena's cost (CS-029, the places lane): the render alone for the two rooftops (Variant arena A and B, interleaved so a busy Mac weighs
// on both alike). Timed as play runs it, frames back to back: a lone frame between two gl.finish lets the Apple GPU clock down, so its
// median swung 0.5 to 5 ms for the same frame (2026-11-01). `ms`: 60 renders then one gl.finish, per frame (median of 5 bursts); `cpu`:
// the render call alone (median of the 300); `calls`/`tris` what the renderer drew; `world` the world's meshes by material.
//   node dev/tools/run.mjs dev/scenarios/_cost.js --size 1280x720 [--arg only=B] [--arg hide=world|actors]
await import('/dev/drive.js');
const P = Player; Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true; Settings.set('perfHud', false);
const gl = () => R.renderer.getContext(), info = R.renderer.info, med = (c) => { c.sort((a, b) => a - b); return +c[c.length >> 1].toFixed(3); };
const burst = () => { const b = [], c = []; for (let k = 0; k < 6; k++) { gl().finish(); const t0 = performance.now(); for (let i = 0; i < 60; i++) { const t1 = performance.now(); R.render(); c.push(performance.now() - t1); } gl().finish(); if (k) b.push((performance.now() - t0) / 60); } return { ms: med(b), cpu: med(c) }; };
const count = () => { info.autoReset = false; info.reset(); R.render(); const r = { calls: info.render.calls, tris: info.render.triangles }; info.autoReset = true; return r; };
const tally = () => { const by = {}; let meshes = 0; World.G.traverse((o) => { if (!o.isMesh) return; meshes++; const k = o.material.type + (o.isInstancedMesh ? '·inst' : ''); by[k] = (by[k] || 0) + 1; }); return { meshes, by }; };
const vs = ARGS.only ? [ARGS.only, ARGS.only, ARGS.only] : ['A', 'B', 'A', 'B', 'A', 'B'], out = {};
for (const v of vs) { Variant.v.arena = v; World.layout = null; Game.start(5); __run(2); Game.banner = null; P.x = 0; P.z = 6; P.yaw = Math.PI; Cam.yaw = 0; __run(0.5);
  if (ARGS.hide === 'world') World.G.visible = false; if (ARGS.hide === 'actors') R.actors.visible = false;
  const o = out[v] || (out[v] = { ms: [], cpu: [] }), s = burst(); o.ms.push(s.ms); o.cpu.push(s.cpu); Object.assign(o, count()); if (!o.world) o.world = tally(); World.G.visible = true; R.actors.visible = true; }
Variant.v.arena = undefined; return { out, errs: __errs.slice(0, 5) };
