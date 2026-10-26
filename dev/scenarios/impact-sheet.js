// The impact system's gate sheets (CS-239, FB-1036, js/impact.js). Part "shapes": the five shapes by Impact.hit itself on the Dojo floor,
// from the play camera and at 0.7 m, at 0.1 s, 3 s and 20 s (a row each: point, line, arc, cone, disc), and a row of the real moves that
// call it (a slam, a dive, the beam, the Star's trench, the dragon's crash). Part "fight": 30 s of a wave-5 arcade fight with the bot of
// perf-wave5.js, then the floor from the play camera and from above, the marks counted and every frame timed (gl.finish); --arg off=1 runs
// the same fight with Scars and Impact dust at 0, for the cost beside it.
//   node dev/tools/run.mjs dev/scenarios/impact-sheet.js --arg part=shapes   → dev/shots/impact_shapes.png, impact_moves.png
//   node dev/tools/run.mjs dev/scenarios/impact-sheet.js --arg part=fight    → dev/shots/impact_fight_play.png, impact_fight_above.png
//   node dev/tools/run.mjs dev/scenarios/impact-sheet.js --arg part=cost --size 852x393   → the cap full, timed on and off
const P = Player, PART = ARGS.part || 'shapes', out = { errs: [] };
const fresh = (hero, x, z, yaw) => {
  __reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Dojo.clear();
  P.setHero(hero, true); place(x, z, yaw); P.yaw = yaw; P.hp = P.maxHp; __run(0.8); Cam.pitch = 0.26; P.yaw = yaw; __run(0.4);
  FX.reset(); Breakables.chunks.length = 0; Breakables.dirty = true; Destruct.marks.clear(); Decals.clear(); Destruct.reset();
};
const play = (label, x, y, z) => { Game.draw(0); __cell(label, x, y + 0.25, z, 720); };
const close = (label, x, y, z, from) => { const c = R.camera; c.position.set(x + from[0], y + from[1], z + from[2]); c.lookAt(x, y, z); c.updateMatrixWorld(); Game.draw(0); __cell(label, x, y, z, 520); };
const heroF = () => { const c = R.camera.position, x = P.x - c.x, z = P.z - c.z, L = Math.hypot(x, z) || 1; P.yaw = Math.atan2(x, z); return [x / L, z / L]; }; // (away from the play camera, whichever way place() left the hero)
// The rim's contrast (HQ's gate, 2026-10-25: "along each gouge's rim the luminance contrast against the floor stays above a floor"): for a
// mark, points just past its far edge (the side away from the eye, where the lit rim is) and the floor 0.35 m further out the same way,
// each read off the drawn frame (a 5x5 max at the rim for the torn edge's wander, a 5x5 median on the floor); rim minus floor, 0-255 luma
const RIM_MIN = 8; // (the floor for the assertion, picked from the sheet of 2026-10-25: the five shapes measured 11 to 30 over the hidden-scar frame at 3 s and 20 s)
const pixels = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); return { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, k: gl.width / R.w }; };
const luma = (px, x, z, y, agg) => { const p = R.toScreen(x, y, z); if (!p || p[2] > 1) return null; const cx = Math.round(p[0] * px.k), cy = Math.round(p[1] * px.k), v = [];
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = cx + i, Y = cy + j; if (X < 0 || Y < 0 || X >= px.w || Y >= px.h) return null; const o = (Y * px.w + X) * 4; v.push(0.2126 * px.d[o] + 0.7152 * px.d[o + 1] + 0.0722 * px.d[o + 2]); }
  v.sort((a, b) => a - b); return agg === 'max' ? v[v.length - 1] : v[12]; };
function rimContrast(px, q) {
  const cam = R.camera.position, out = [], rw = Math.min(0.07, Math.max(0.012, (q.S === 4 ? q.L * 0.45 : q.W) * 0.22)), off = rw * 0.5;
  let cx = q.x, cz = q.z; const ax0 = q.x - cam.x, az0 = q.z - cam.z, al = Math.hypot(ax0, az0) || 1, ax = ax0 / al, az = az0 / al, px_ = -q.dz, pz_ = q.dx;
  const pts = []; // [x, z, outward x, outward z]
  if (q.S === 0 || q.S === 4) { const Rr = q.S === 0 ? q.W : q.L; for (const t of [-0.3, 0, 0.3]) { const c = Math.cos(t), s = Math.sin(t), ox = ax * c - az * s, oz = ax * s + az * c; pts.push([cx + ox * (Rr + off), cz + oz * (Rr + off), ox, oz]); } }
  else if (q.S === 1) { const sg = px_ * ax + pz_ * az > 0 ? 1 : -1; for (const u of [-0.4, 0, 0.4]) pts.push([cx + q.dx * u * q.L + px_ * sg * (q.W * (1 - 0.85 * u * u) + off), cz + q.dz * u * q.L + pz_ * sg * (q.W * (1 - 0.85 * u * u) + off), px_ * sg, pz_ * sg]); }
  else if (q.S === 2) { for (const u of [-0.4, 0, 0.4]) { const a = u * q.ang, rx = q.dx * Math.cos(a) + px_ * Math.sin(a), rz = q.dz * Math.cos(a) + pz_ * Math.sin(a), o = rx * ax + rz * az > 0 ? 1 : -1, wv = q.W * (1 - 0.85 * u * u), r = q.L + o * (wv + off); pts.push([cx + rx * r, cz + rz * r, rx * o, rz * o]); } }
  else return null; // (the cone's gashes are thrown at random angles: it is judged by eye)
  for (const [x, z, ox, oz] of pts) { const r = luma(px, x, z, q.y, 'max'), f = luma(px, x + ox * 0.35, z + oz * 0.35, q.y, 'med'); if (r !== null && f !== null) out.push(+(r - f).toFixed(1)); }
  return out.length ? Math.max(...out) : null;
}
const SHAPES = [
  { key: 'point', E: 4, note: 'a thrust, a round, a foot' },
  { key: 'line', E: 4, note: "a cut's path" },
  { key: 'arc', E: 6, o: { L: 2.2 }, note: "a turning cut's crescent" },
  { key: 'cone', E: 30, note: 'a blast' },
  { key: 'disc', E: 56, note: 'a 40 m/s dive' },
];
async function shapes() {
  for (const S of SHAPES) {
    try {
      fresh('vee', -95, 7, 0); const f = heroF(), ip = [P.x + f[0] * 3.2 + f[1] * 1.8, P.y, P.z + f[1] * 3.2 - f[0] * 1.8], from = [-f[0] * 0.5, 0.5, -f[1] * 0.5]; // (beside the hero, not behind her)
      const at = S.key === 'cone' ? [ip[0] - f[0] * 1.6, ip[1], ip[2] - f[1] * 1.6] : ip, look = ip, rim = S.key === 'disc' ? [ip[0] - f[0] * 2.1, ip[1], ip[2] - f[1] * 2.1] : look; // (at 0.7 m the disc is seen at its near rim)
      Impact.hit(S.E, S.key, at, f, S.o || {});
      const cam = Cam.yaw, shots = [];
      const rims = {};
      for (const t of [0.1, 3, 20]) { __run(t - (shots.length ? [0.1, 3, 20][shots.length - 1] : 0)); Cam.yaw = cam; play(`${S.key} E${S.E} · ${t} s`, ...look); if (t > 1 && Impact.list[0]) { const q0 = Impact.list[0], on = rimContrast(pixels(), q0); Impact.sys.mesh.visible = false; Game.draw(0); const off = rimContrast(pixels(), q0); Impact.sys.mesh.visible = true; rims[t] = on === null ? null : +(on - off).toFixed(1); /* the same points with the scars hidden: what the rim adds, not the rain's streaks */ } close(`${S.key} · 0.7 m · ${t} s`, ...rim, from); shots.push(t); }
      out[S.key] = { rim: rims, rimOk: Object.values(rims).every((v) => v === null || v >= RIM_MIN), marks: Impact.list.length, q: Impact.list[0] && { W: +Impact.list[0].W.toFixed(3), L: +Impact.list[0].L.toFixed(3), depth: +Impact.list[0].depth.toFixed(2) } };
    } catch (e) { out.errs.push(`${S.key}: ${e && e.stack || e}`); }
  }
  // the cells come play/close interleaved; the sheet wants a shape a row: the play camera's three, then the 0.7 m three
  const c = window.__cells.splice(0); for (let i = 0; i < c.length; i += 6) window.__cells.push(c[i], c[i + 2], c[i + 4], c[i + 1], c[i + 3], c[i + 5]);
  await __sheet('impact_shapes', 6);
  const MOVES = [
    { key: 'slam', hero: 'vee', at: 1.2, fire: (ip, f) => P.groundSlam(1, f, false, 'slam') },
    { key: 'dive 40', hero: 'vee', at: 0, fire: () => P.diveImpact(40) },
    { key: 'beam', hero: 'clyde', at: 8, fire: () => Gun.beam(P, 1, false) },
    { key: 'star', hero: 'vee', at: 5, fire: (ip, f) => Destruct.damage({ kind: 'line', from: [P.x, P.y + 1.2, P.z], to: [P.x + f[0] * 14, P.y + 1.2, P.z + f[1] * 14], radius: 2.2, force: 10, ground: true }) },
    { key: 'crash', hero: 'vee', at: 4, fire: (ip) => Destruct.damage({ kind: 'point', from: ip, radius: 7, force: 9, ground: true }) },
  ];
  for (const M of MOVES) {
    try {
      fresh(M.hero, -95, 7, 0); const f = heroF(), ip = [P.x + f[0] * M.at, P.y, P.z + f[1] * M.at]; const cam = Cam.yaw;
      M.fire(ip, f); __run(0.1); Cam.yaw = cam; play(`${M.key} · 0.1 s`, ...ip); __run(2.9); Cam.yaw = cam; play(`${M.key} · 3 s`, ...ip); __run(17); P.state = 'free'; Cam.yaw = cam; play(`${M.key} · 20 s`, ...ip);
      out['move ' + M.key] = Impact.list.length;
    } catch (e) { out.errs.push(`${M.key}: ${e && e.stack || e}`); }
  }
  await __sheet('impact_moves', 3);
}
async function fight() {
  const HERO = ARGS.hero || 'vee', g = R.renderer.getContext();
  if (ARGS.off) { Settings.set('scars', 0); Settings.set('impactDust', 0); }
  P.setHero(HERO, true); Game.start(5); __run(0.2); P.setHero(HERO, true);
  for (let i = 0; i < 300; i++) { P.hp = P.maxHp; __run(1 / 60); }
  const ms = []; let cd = 0;
  for (let i = 0; i < 1800; i++) {
    P.hp = P.maxHp; let b = null, bd = 1e9; for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } }
    hold('KeyW', false);
    if (b) { Cam.yaw = Math.atan2(b.x - P.x, b.z - P.z) + Math.PI; hold('KeyW', bd > 2.2); cd -= 1 / 60; if (bd < 3.5 && cd <= 0) { Input.press('attack'); cd = 0.28; } }
    const t0 = performance.now(); __run(1 / 60); g.finish(); ms.push(performance.now() - t0);
  }
  hold('KeyW', false);
  const s = ms.slice().sort((a, b) => a - b), q = (p) => +s[Math.floor(p * (s.length - 1))].toFixed(2);
  out.frame = { p50: q(0.5), p95: q(0.95), p99: q(0.99), mean: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(2) };
  const by = [0, 0, 0, 0, 0]; for (const m of Impact.list) by[m.S]++;
  out.marks = { n: Impact.list.length, point: by[0], line: by[1], arc: by[2], cone: by[3], disc: by[4], drawn: Impact.sys ? Impact.sys.g.instanceCount : 0 };
  Game.draw(0); __shot(`impact_fight_play${ARGS.off ? '_off' : ''}.png`);
  { const px = pixels(); Impact.sys.mesh.visible = false; Game.draw(0); const px0 = pixels(); Impact.sys.mesh.visible = true; Game.draw(0); const rims = Impact.list.map((q) => { const a = rimContrast(px, q), b = rimContrast(px0, q); return a === null || b === null ? null : +(a - b).toFixed(1); }).filter((v) => v !== null); out.rim = { seen: rims.length, min: rims.length ? Math.min(...rims) : null, median: rims.length ? rims.slice().sort((a, b) => a - b)[rims.length >> 1] : null, under: rims.filter((v) => v < RIM_MIN).length, floor: RIM_MIN }; }
  // the floor from above: the marks' centre, 22 m up
  let cx = P.x, cz = P.z; if (Impact.list.length) { cx = Impact.list.reduce((a, m) => a + m.x, 0) / Impact.list.length; cz = Impact.list.reduce((a, m) => a + m.z, 0) / Impact.list.length; }
  const c = R.camera, bx = cx - c.position.x, bz = cz - c.position.z, bl = Math.hypot(bx, bz) || 1;
  // the play camera's own direction, lifted and pulled back over the marks (in the play shot they lie under the duel's bodies)
  c.position.set(cx - bx / bl * 5.5, P.y + 4.2, cz - bz / bl * 5.5); c.lookAt(cx, P.y, cz); c.updateMatrixWorld(); Game.draw(0); __shot(`impact_fight_floor${ARGS.off ? '_off' : ''}.png`);
  { const px = pixels(); Impact.sys.mesh.visible = false; Game.draw(0); const px0 = pixels(); Impact.sys.mesh.visible = true; Game.draw(0); const rims = Impact.list.map((q) => { const a = rimContrast(px, q), b = rimContrast(px0, q); return a === null || b === null ? null : +(a - b).toFixed(1); }).filter((v) => v !== null); out.rimFloor = { seen: rims.length, min: rims.length ? Math.min(...rims) : null, median: rims.length ? rims.slice().sort((a, b) => a - b)[rims.length >> 1] : null, under: rims.filter((v) => v < RIM_MIN).length }; }
  c.position.set(cx, P.y + 22, cz + 0.01); c.lookAt(cx, P.y, cz); c.updateMatrixWorld(); Game.draw(0); __shot(`impact_fight_above${ARGS.off ? '_off' : ''}.png`);
  await Promise.all(window.__shots);
}
// Part "cost": the worst case, the cap full (96 marks round the hero, a fifth of them discs) in a wave-5 fight, every frame timed with the
// scars drawn and then hidden, in turns of 60 frames (a busy Mac's load lands on both); run it at the phone's size: --size 852x393
async function cost() {
  const g = R.renderer.getContext(); P.setHero('vee', true); Game.start(5); __run(0.2); P.setHero('vee', true);
  for (let i = 0; i < 240; i++) { P.hp = P.maxHp; __run(1 / 60); }
  for (let i = 0; i < Impact.CAP; i++) { const a = i * 2.39996, r = 1.5 + (i % 12) * 0.9, sh = i % 5 === 4 ? 'disc' : ['point', 'line', 'arc', 'cone'][i % 4]; Impact.hit(sh === 'disc' ? 40 : 6, sh, [P.x + Math.sin(a) * r, P.y, P.z + Math.cos(a) * r], [Math.cos(a), Math.sin(a)], { dust: false }); }
  __run(4); // (cold: the heat gone, the upload stopped)
  const on = [], off = [];
  for (let turn = 0; turn < 10; turn++) for (const [list, vis] of [[on, true], [off, false]]) { Impact.sys.mesh.visible = vis; for (let i = 0; i < 60; i++) { P.hp = P.maxHp; const t0 = performance.now(); __run(1 / 60); g.finish(); list.push(performance.now() - t0); } }
  Impact.sys.mesh.visible = true;
  const st = (ms) => { const s = ms.slice().sort((a, b) => a - b); return { p50: +s[Math.floor(0.5 * (s.length - 1))].toFixed(2), p95: +s[Math.floor(0.95 * (s.length - 1))].toFixed(2), mean: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(2) }; };
  out.cost = { marks: Impact.list.length, drawn: Impact.sys.g.instanceCount, on: st(on), off: st(off), size: [R.w, R.h], gpu: Impact.benchGpu(10, 10) };
  Game.draw(0); __shot('impact_cost_full.png'); Impact.sys.mesh.visible = false; Game.draw(0); __shot('impact_cost_none.png'); Impact.sys.mesh.visible = true; await Promise.all(window.__shots);
}
if (PART === 'shapes') await shapes(); else if (PART === 'cost') await cost(); else await fight();
out.harness = __errs.slice(0, 3);
return out;
