// Look D, the lifted floor (HQ, 2026-11-04, FB-1210): every place from the play camera with Town floor at 0 (the game as it ships) and at 1
// (look D), the same frame; one parry's blackout on the Long Streets with D on (rule 3); the GPU cost of D at the Long Streets' start
await import('/dev/drive.js');
const P = Player, out = {}; Settings.set('hero', ARGS.hero || 'vee'); P.setHero(ARGS.hero || 'vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const look = (x, z, tx, tz) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 3); P.vx = P.vz = 0; P.yaw = Math.atan2(tx - x, tz - z); Cam.pitch = 0.06;
  for (let i = 0; i < 90; i++) { Cam.yaw += wrap(Math.atan2(tx - Cam.pos.x, tz - Cam.pos.z) - camF()) * 0.3; __run(1 / 60); } Game.banner = null; __run(0.1); };
const gl = R.renderer.getContext(), med = (c) => { c.sort((a, b) => a - b); return +c[c.length >> 1].toFixed(3); };
const burst = () => { const b = []; for (let k = 0; k < 6; k++) { gl.finish(); const t0 = performance.now(); for (let i = 0; i < 60; i++) R.render(); gl.finish(); if (k) b.push((performance.now() - t0) / 60); } return med(b); };
const places = (ARGS.only ? ARGS.only.split(',') : ['approach', 'podrow', 'club', 'roof', 'strip', 'port', 'line', 'chapel']);
for (const id of places) {
  const d = TOMBAUGH.find((t) => t.id === id); if (!d) { out[id] = 'none'; continue; }
  Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: d.clock }); __run(0.5);
  for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1);
  const [sx, sz] = d.start, [ex, ez] = d.exit, k = 7 / Math.hypot(ex - sx, ez - sz);
  for (const f of [0, 1]) { Settings.set('townFloor', f); look(sx + (ex - sx) * k, sz + (ez - sz) * k, ex, ez); await __shot(`lookD_${id}_${f}`); }
  out[id] = 'ok';
}
if (!ARGS.only) {
  Campaign.start({ v: 1, explore: true, serial: 0, place: 'approach', stage: 0, clock: 86400 }); __run(0.5); for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1);
  look(0, 243, 0, 200); const cost = {}; for (let t = 0; t < 3; t++) for (const f of [0, 1]) { Settings.set('townFloor', f); __run(1 / 60); (cost[f] || (cost[f] = [])).push(burst()); } out.cost = cost;
  // the parry: a heavy parry's light by Vee, 4 frames on, D on (style-frames' recipe)
  Settings.set('townFloor', 1); look(-4.2, 51, -4.2, 40); { const x = P.x - 0.6, z = P.z - 1.6; FX.blackout(0.4); FX.shafts(x, P.y + 1.3, z, 1.2, '#fff2dc'); FX.keyLight(x, P.y + 1.3, z, 1.4, '#fff2dc'); }
  for (let i = 0; i < 4; i++) __run(1 / 60); out.parryLit = +FX.lit.toFixed(3); await __shot('lookD_parry');
}
Settings.set('townFloor', 1);
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
