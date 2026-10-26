// The impact system on walls: the gate sheets (CS-239, js/impact.js Impact.wall). Part "shapes": each wall shape by Impact.wall itself on
// the Playground's climbing wall (station 5), from the play camera and at 0.7 m, at 0.1 s, 3 s and 20 s, a row each: a thrust's pock, a
// level cut's gash, an overhead cut's, a blast's scatter of pocks, a body's crater, a heavy crater with its fissures; then a row of a crater
// on the wall's corner (it must stop at the edge, never wrap round). Part "moves": the real blows into the wall (Vee's cut, Clyde's blast,
// a body flung into it). Part "fight": 30 s of a fight beside the wall (the bot of impact-sheet.js), then the wall from the play camera.
//   node dev/tools/run.mjs dev/scenarios/impact-walls.js --arg part=shapes   → dev/shots/impact_walls.png
//   node dev/tools/run.mjs dev/scenarios/impact-walls.js --arg part=moves    → dev/shots/impact_walls_moves.png
//   node dev/tools/run.mjs dev/scenarios/impact-walls.js --arg part=fight    → dev/shots/impact_walls_fight.png (+ _off with --arg off=1)
const P = Player, PART = ARGS.part || 'shapes', out = { errs: [] };
// the wall: from the station, the nearest upright face in eight directions at chest height
const fresh = (hero) => {
  __reseed(7); Game.startPlayground(4); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero(hero, true); __run(0.6); P.hp = P.maxHp; FX.reset(); Breakables.chunks.length = 0; Breakables.dirty = true; Decals.clear(); Destruct.reset();
  let best = null; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, h = World.raycast(P.x, P.y + 1.3, P.z, Math.sin(a), 0, Math.cos(a), 30); if (h && h.box && Math.abs(h.ny) < 0.1 && (!best || h.d < best.d)) best = h; }
  if (!best) throw Error('no wall near the station');
  return best;
};
// stand d m out from the wall at h, facing it; the play camera behind
const stand = (W, d, along = 0) => { const tx = -W.nz, tz = W.nx; place(W.x + W.nx * d + tx * along, W.z + W.nz * d + tz * along, Math.atan2(-W.nx, -W.nz)); P.yaw = Math.atan2(-W.nx, -W.nz); P.vx = P.vz = 0; Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.12; __run(0.5); Cam.yaw = P.yaw + Math.PI; };
const play = (label, p) => { Game.draw(0); __cell(label, p[0], p[1], p[2], 620); };
const close = (label, p, W) => { const c = R.camera; c.position.set(p[0] + W.nx * 0.7, p[1] + 0.1, p[2] + W.nz * 0.7); c.lookAt(p[0], p[1], p[2]); c.updateMatrixWorld(); Game.draw(0); __cell(label, p[0], p[1], p[2], 560); };
// the near-white share of a frame (HQ: "never above today's"): pixels with luma over 235
const white = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 235) n++; return +(n / (d.length / 4) * 100).toFixed(3); };
const SHAPES = [
  { key: 'thrust', fire: (p, W) => Impact.wall(4, 'point', p, [W.nx, 0, W.nz], [-W.nx, 0, -W.nz]) },
  { key: 'cut level', fire: (p, W) => Impact.wall(4, 'line', p, [W.nx, 0, W.nz], [-W.nz, -0.25, W.nx]) },
  { key: 'cut overhead', fire: (p, W) => Impact.wall(6, 'line', p, [W.nx, 0, W.nz], [0, -1, 0]) },
  { key: 'scatter', fire: (p, W) => { for (let i = 0; i < 9; i++) { const a = i * 2.39996, r = 0.12 + 0.07 * i; Impact.wall(2, 'point', [p[0] - W.nz * Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + W.nx * Math.cos(a) * r], [W.nx, 0, W.nz], [-W.nx, 0, -W.nz]); } } },
  { key: 'body', fire: (p, W) => Impact.wall(9, 'disc', p, [W.nx, 0, W.nz], null) },
  { key: 'crater heavy', fire: (p, W) => Impact.wall(30, 'disc', p, [W.nx, 0, W.nz], null) },
];
async function shapes() {
  for (const S of SHAPES) {
    try {
      const W = fresh('vee'); stand(W, 4, 1.4); const p = [W.x, P.y + 1.3, W.z]; // (the hero a step aside: the mark beside her, not behind)
      S.fire(p, W); const q = Impact.list[Impact.list.length - 1]; const at = q ? [q.x, q.y, q.z] : p, rim = q && q.S === 4 ? [q.x, q.y - q.L, q.z] : at; // (at 0.7 m a crater is seen at its lower rim)
      let t0 = 0; for (const t of [0.1, 3, 20]) { __run(t - t0); t0 = t; Cam.yaw = P.yaw + Math.PI; play(`${S.key} · ${t} s`, at); close(`${S.key} · 0.7 m · ${t} s`, rim, W); }
      out[S.key] = { marks: Impact.list.length, walls: Impact.list.filter((m) => m.F).length, q: q && { W: +q.W.toFixed(3), L: +q.L.toFixed(3), k: q.F && q.F.k.map((v) => +v.toFixed(2)), own: q.F && q.F.own.length } };
    } catch (e) { out.errs.push(`${S.key}: ${e && e.stack || e}`); }
  }
  // the corner: a crater at the face's end, seen from off to the side, so the face round the corner shows
  try {
    const W = fresh('vee'), b = W.box, xf = Math.abs(W.nx) > 0.5, a1 = xf ? b.z1 : b.x1, u = xf ? W.z : W.x, end = a1 - 0.3, tx = -W.nz, tz = W.nx, s = xf ? Math.sign(tz) : Math.sign(tx);
    const p = xf ? [W.x, P.y + 1.3, end] : [end, P.y + 1.3, W.z]; void u; void s;
    Impact.wall(200, 'disc', p, [W.nx, 0, W.nz], null); const q = Impact.list[Impact.list.length - 1]; // (a crater wider than the face: it must stop at both edges)
    out.corner = q && { centre: [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2)], k: q.F.k.map((v) => +v.toFixed(2)), edge: +a1.toFixed(2) };
    let t0 = 0; for (const t of [0.1, 3, 20]) { __run(t - t0); t0 = t; const c = R.camera, o = [p[0] + W.nx * 2.2 + tx * 2.4, p[1] + 0.6, p[2] + W.nz * 2.2 + tz * 2.4]; c.position.set(...o); c.lookAt(p[0], p[1], p[2]); c.updateMatrixWorld(); Game.draw(0); __cell(`corner · ${t} s`, p[0], p[1], p[2], 700); close(`corner · 0.7 m · ${t} s`, xf ? [q.x, q.y, a1] : [a1, q.y, q.z], W); }
  } catch (e) { out.errs.push(`corner: ${e && e.stack || e}`); }
  await __sheet('impact_walls', 6);
}
async function moves() {
  if (ARGS.dbg) { const ow = Impact.wall.bind(Impact); out.calls = []; Impact.wall = (...a) => { const n = Impact.list.length; ow(...a); out.calls.push([a[0], a[1], a[2].map((v) => +v.toFixed(2)), a[3], Impact.list.length - n, Impact.list.length && !!Impact.list[Impact.list.length - 1].F]); }; }
  const M = [
    { key: 'Vee cut', hero: 'vee', d: 1.3, fire: () => P.startAttack('s1') },
    { key: 'Vee thrust', hero: 'vee', d: 2.6, fire: () => P.startAttack('vImpale') },
    { key: 'Clyde blast', hero: 'clyde', d: 3, fire: () => Input.press('attack') },
    { key: 'body thrown', hero: 'vee', d: 5, fire: (W) => { const e = Enemies.spawn('ronin', P.x - W.nx * 2.5, P.z - W.nz * 2.5, { spawn: 'drop' }); __run(1.2); e.state = 'idle'; e.fling(-W.nx * 12, 2, -W.nz * 12); __run(0.2); return e.state; } },
  ];
  for (const m of M) {
    try {
      const W = fresh(m.hero); stand(W, m.d); const n0 = Impact.list.length; const r = m.fire(W); __run(0.3); if (ARGS.dbg) out['at03 ' + m.key] = Impact.list.map((q) => [q.S, +q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2), !!q.F, +q.fade.toFixed(2)]);
      const ws = Impact.list.filter((q) => q.F); const q = ws[ws.length - 1], at = q ? [q.x, q.y, q.z] : [W.x, P.y + 1.3, W.z], rim = q && q.S === 4 ? [q.x, q.y - q.L, q.z] : at;
      Cam.yaw = P.yaw + Math.PI; play(`${m.key} · 0.3 s`, at); close(`${m.key} · 0.7 m`, rim, W); __run(2.7); P.state = 'free'; Cam.yaw = P.yaw + Math.PI; play(`${m.key} · 3 s`, at); close(`${m.key} · 0.7 m · 3 s`, rim, W);
      if (ARGS.dbg) out['box ' + m.key] = { off: !!W.box.off, cells: !!(W.box.dest && W.box.dest.cells), inWorld: World.boxes.includes(W.box), fades: Impact.list.map((q) => [q.S, +q.x.toFixed(2), +q.z.toFixed(2), !!q.F, +q.fade.toFixed(2), q.F && q.F.own.map((b) => !!b.off)]) };
      out[m.key] = { marks: Impact.list.length - n0, wall: ws.length, shapes: ws.map((q) => q.S), attack: r };
    } catch (e) { out.errs.push(`${m.key}: ${e && e.stack || e}`); }
  }
  await __sheet('impact_walls_moves', 4);
}
async function fight() {
  const g = R.renderer.getContext(); if (ARGS.off) { Settings.set('scars', 0); Settings.set('impactDust', 0); }
  let W = fresh('vee'); stand(W, 3); const n = 5; for (let i = 0; i < n; i++) Enemies.spawn(i % 2 ? 'ronin' : 'gunner', P.x - W.nx * 1.5 - W.nz * (i - 2) * 2, P.z - W.nz * 1.5 + W.nx * (i - 2) * 2, { spawn: 'none' });
  const ms = []; let cd = 0;
  for (let i = 0; i < 1800; i++) {
    P.hp = P.maxHp; let b = null, bd = 1e9; for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } }
    if (!b && i % 240 === 0) Enemies.spawn('ronin', P.x - W.nx * 2, P.z - W.nz * 2, { spawn: 'none' });
    hold('KeyW', false);
    if (b) { Cam.yaw = Math.atan2(b.x - P.x, b.z - P.z) + Math.PI; hold('KeyW', bd > 2.2); cd -= 1 / 60; if (bd < 3.5 && cd <= 0) { Input.press('attack'); cd = 0.28; } }
    const t0 = performance.now(); __run(1 / 60); g.finish(); ms.push(performance.now() - t0);
  }
  hold('KeyW', false); __run(0.5);
  const s = ms.slice().sort((a, b) => a - b), q = (p) => +s[Math.floor(p * (s.length - 1))].toFixed(2);
  out.frame = { p50: q(0.5), p95: q(0.95), mean: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(2) };
  out.marks = { n: Impact.list.length, walls: Impact.list.filter((m) => m.F).length, ground: Impact.list.filter((m) => !m.F).length };
  stand(W, 4.5); Cam.yaw = P.yaw + Math.PI; Game.draw(0); out.white = white(); __shot(`impact_walls_fight${ARGS.off ? '_off' : ''}.png`);
  if (Impact.sys && !ARGS.off) { Impact.sys.mesh.visible = false; Game.draw(0); out.whiteHidden = white(); Impact.sys.mesh.visible = true; }
  { const by = {}; for (const q of Impact.list) if (q.F) { const k = `${q.F.nx},${q.F.nz},${(q.F.nx ? q.x : q.z).toFixed(1)}`; (by[k] ||= []).push(q); } // (the face the fight marked most)
    const ws = Object.values(by).sort((a, b) => b.length - a.length)[0] || []; if (ws.length) W = { ...W, nx: ws[0].F.nx, nz: ws[0].F.nz }; const c = R.camera, m = ws.length ? [ws.reduce((a, q) => a + q.x, 0) / ws.length, ws.reduce((a, q) => a + q.y, 0) / ws.length, ws.reduce((a, q) => a + q.z, 0) / ws.length] : [W.x, P.y + 1.3, W.z];
    out.wallMarks = ws.map((q) => [q.S, +q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2), q.F.nx, q.F.nz, q.F.k.map((v) => +v.toFixed(2))]); const fr = World.raycast(m[0] + W.nx * 0.05, P.y + 1.8, m[2] + W.nz * 0.05, W.nx, 0, W.nz, 3.4), dd = fr ? fr.d - 0.15 : 3.2; c.position.set(m[0] + W.nx * dd + W.nz * 0.5, P.y + 1.8, m[2] + W.nz * dd - W.nx * 0.5); c.lookAt(m[0], m[1], m[2]); c.updateMatrixWorld(); Game.draw(0); { const h = document.getElementById('hud'); h.getContext('2d').clearRect(0, 0, h.width, h.height); } __shot(`impact_walls_fight_wall${ARGS.off ? '_off' : ''}.png`); }
  if (ARGS.dbg) { const all = Impact.list.slice(); Impact.list = all.filter((q) => q.F); Impact.dirty = true; Impact.update(0); Game.draw(0); { const h = document.getElementById('hud'); h.getContext('2d').clearRect(0, 0, h.width, h.height); } __shot('impact_walls_dbg_walls.png'); out.allWalls = Impact.list.map((q) => [q.S, +q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2), q.F.nx, q.F.nz, +q.L.toFixed(2), q.F.k.map((v) => +v.toFixed(2))]); Impact.list = all; Impact.dirty = true; Impact.update(0); } // (the wall's marks from about where the play camera stands: up to 3.2 m out, inside whatever space faces the wall, a step aside)
  await Promise.all(window.__shots);
}
if (PART === 'shapes') await shapes(); else if (PART === 'moves') await moves(); else await fight();
out.harness = __errs.slice(0, 3);
return out;
