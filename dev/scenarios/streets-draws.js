// Where a place's frame goes (CS-029, HQ 2026-11-04; the Long Streets first, then the club and the port): from three fixed play cameras the
// render's CPU and GPU time, draw calls and triangles, and every drawn object grouped (its kind, material, geometry, instances, triangles)
//   node dev/tools/run.mjs dev/scenarios/streets-draws.js --size 1280x720 [--arg place=club] [--arg tag=now] [--arg shots=1] [--arg tallyAt=mid]
await import('/dev/drive.js');
const P = Player, tag = ARGS.tag || 'now'; Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const id = ARGS.place || 'approach', d = TOMBAUGH.find((t) => t.id === id); Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: d.clock }); __run(0.5);
for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(0.5);
const gl = R.renderer.getContext(), info = R.renderer.info, med = (c) => { c.sort((a, b) => a - b); return +c[c.length >> 1].toFixed(3); };
const burst = () => { const b = [], c = []; for (let k = 0; k < 6; k++) { gl.finish(); const t0 = performance.now(); for (let i = 0; i < 60; i++) { const t1 = performance.now(); R.render(); c.push(performance.now() - t1); } gl.finish(); if (k) b.push((performance.now() - t0) / 60); } return { ms: med(b), cpu: med(c) }; };
const count = () => { info.autoReset = false; info.reset(); R.render(); const r = { calls: info.render.calls, tris: info.render.triangles }; info.autoReset = true; return r; };
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const look = (x, z, tx, tz) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = Math.atan2(tx - x, tz - z); Cam.pitch = 0.06;
  for (let i = 0; i < 90; i++) { Cam.yaw += wrap(Math.atan2(tx - Cam.pos.x, tz - Cam.pos.z) - camF()) * 0.3; __run(1 / 60); } Game.banner = null; __run(0.1); };
// the objects: grouped by material type and geometry, with their triangles (instances x per-instance)
const tally = () => { const by = {}; let meshes = 0, tris = 0; R.scene.traverse((o) => { if (!(o.isMesh || o.isLine || o.isLineSegments || o.isPoints) || !o.visible) return; let v = true; for (let p = o.parent; p; p = p.parent) if (!p.visible) { v = false; break; } if (!v) return; meshes++;
  const g = o.geometry, per = g ? (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 : 0, n = o.isInstancedMesh ? o.count : 1, t = Math.round(per * n);
  const k = (o.isInstancedMesh ? 'inst ' : o.isLineSegments ? 'lines ' : o.isPoints ? 'pts ' : '') + (o.material && o.material.type) + ' · ' + (g && g.type) + (o.name ? ' · ' + o.name : '') + (o.userData && o.userData.castFar ? ' · far' : '');
  const e = by[k] || (by[k] = { n: 0, inst: 0, tris: 0 }); e.n++; e.inst += n; e.tris += t; tris += t; });
  return { meshes, tris, top: Object.entries(by).sort((a, b) => b[1].tris - a[1].tris).slice(0, 25).map(([k, v]) => [k, v.n, v.inst, v.tris]), draws: Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 15).map(([k, v]) => [k, v.n]) }; };
const out = {};
const [sx, sz] = d.start, [ex, ez] = d.exit, at = (u) => [sx + (ex - sx) * u, sz + (ez - sz) * u], V = id === 'approach' ? [['start', 0, 245, 0, 200], ['mid', 2, 60, 0, 20], ['club', 0, -200, 0, -245]] : [['start', ...at(.08), ex, ez], ['mid', at(.5)[0] + 3, at(.5)[1], ...at(.15)], ['end', ...at(.85), ex, ez]];
for (const [n, x, z, tx, tz] of V) {
  look(x, z, tx, tz); const s = burst(), s2 = burst(); out[n] = { ms: [s.ms, s2.ms], cpu: [s.cpu, s2.cpu], ...count() }; if (n === (ARGS.tallyAt || 'start')) out.tally = tally();
  if (ARGS.shots) await __shot(`stcost_${id}_${tag}_${n}`); }
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
