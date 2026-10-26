// Blood, the impact system's stain kind (Impact.blood; HQ, 2026-10-26): the five shapes (a drop, a splash, a turning cut's arc, a spatter,
// a pool) on the Dojo's floor from the play camera and at 0.7 m, at 0.1 s and 20 s (it never cools, so the two should read the same), then a
// splash that meets the climbing wall (station 5) running up it; the near-white share of each frame against the same frame without it.
//   node dev/tools/run.mjs dev/scenarios/blood-sheet.js → dev/shots/blood_shapes.png
const P = Player, out = { errs: [] };
const white = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 235) n++; return +(n / (d.length / 4) * 100).toFixed(3); };
const fresh = (st, x, z, yaw) => { __reseed(7); Game.startPlayground(st); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; if (st === 9) Dojo.clear(); P.setHero('vee', true); if (x !== undefined) { place(x, z, yaw); P.yaw = yaw; } __run(0.5); Cam.pitch = 0.26; FX.reset(); };
const play = (label, at) => { Game.draw(0); __cell(label, at[0], at[1] + 0.25, at[2], 720); };
const close = (label, at, from) => { const c = R.camera; c.position.set(at[0] + from[0], at[1] + from[1], at[2] + from[2]); c.lookAt(at[0], at[1], at[2]); c.updateMatrixWorld(); Game.draw(0); __cell(label, at[0], at[1], at[2], 520); };
const SHAPES = [['drop', 0.6, [1, 0, 0.3], {}], ['splash', 3, [1, 0, 0.3], {}], ['arc', 3, [1, 0, 0.3], { shape: 'arc' }], ['spatter', 8, [1, 0, 0.3], {}], ['pool', 5, [0, -1, 0], {}]];
for (const [key, E, dir, o] of SHAPES) {
  try {
    fresh(9, -95, 7, 0); const c = R.camera.position, fx = P.x - c.x, fz = P.z - c.z, fl = Math.hypot(fx, fz) || 1, f = [fx / fl, fz / fl];
    const at = [P.x + f[0] * 3 + f[1] * 1.6, P.y + 0.6, P.z + f[1] * 3 - f[0] * 1.6], cam = Cam.yaw;
    const w0 = white(); Impact.blood(at, dir, E, { wall: false, ...o }); const q = Impact.list[Impact.list.length - 1], g = q ? (q.S === 7 ? [q.x + q.dx * q.L, q.y, q.z + q.dz * q.L] : [q.x, q.y, q.z]) : [at[0], P.y, at[2]]; // (an arc's middle, not its pivot)
    for (const t of [0.1, 20]) { __run(t === 0.1 ? 0.1 : 19.9); Cam.yaw = cam; play(`${key} E${E} · ${t} s`, g); close(`${key} · 0.7 m · ${t} s`, g, [-f[0] * 0.5, 0.5, -f[1] * 0.5]); }
    Cam.yaw = cam; Game.draw(0); out[key] = { marks: Impact.list.length, S: q && q.S, blood: q && q.blood, W: q && +q.W.toFixed(3), L: q && +q.L.toFixed(3), white: [w0, white()] };
  } catch (e) { out.errs.push(`${key}: ${e && e.stack || e}`); }
}
// a splash that meets a wall: on the floor, and running up the wall
try {
  fresh(4); let W = null; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, h = World.raycast(P.x, P.y + 1.3, P.z, Math.sin(a), 0, Math.cos(a), 30); if (h && h.box && Math.abs(h.ny) < 0.1 && (!W || h.d < W.d)) W = h; }
  place(W.x + W.nx * 3.5 - W.nz * 1.2, W.z + W.nz * 3.5 + W.nx * 1.2, Math.atan2(-W.nx, -W.nz)); P.yaw = Math.atan2(-W.nx, -W.nz); Cam.yaw = P.yaw + Math.PI; __run(0.4); Cam.yaw = P.yaw + Math.PI;
  const at = [W.x + W.nx * 1.2, P.y + 0.9, W.z + W.nz * 1.2]; Impact.blood(at, [-W.nx, 0, -W.nz], 4); __run(0.1);
  const wm = Impact.list.filter((q) => q.F), q = wm[wm.length - 1]; out.wall = { marks: Impact.list.length, onWall: wm.length };
  if (q) { const g = [q.x, q.y, q.z]; play('splash · wall · play camera', g); close('splash · wall · 0.7 m', g, [W.nx * 0.7, 0.1, W.nz * 0.7]); const fl = Impact.list.find((m) => !m.F); if (fl) close('splash · its floor · 0.7 m', [fl.x, fl.y, fl.z], [W.nx * 0.5, 0.5, W.nz * 0.5]); }
} catch (e) { out.errs.push(`wall: ${e && e.stack || e}`); }
// Settings → Blood off: none
try { fresh(9, -95, 7, 0); Settings.v.blood = false; Impact.blood([P.x, P.y + 0.5, P.z + 3], [0, -1, 0], 5); out.offMarks = Impact.list.length; Settings.v.blood = true; } catch (e) { out.errs.push(`off: ${e}`); }
await __sheet('blood_shapes', 4);
out.harness = __errs.slice(0, 3);
return out;
