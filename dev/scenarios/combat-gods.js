// Combat Gods presentation, A against B (2026-10-17; Try options → Both → Combat Gods presentation; RESEARCH "Jhanzou's Combat Gods",
// part 7, standards 5, 6, 7 and 11): a heavy parry, a light parry, a cut's crescent and a kill, each from the side as the films frame an
// exchange, one picture per film frame (1/24 s) from 0 to 12, today's row above the films' row. Beside each picture: the frame's mean
// brightness (0-255) and the camera's jolt. Compare with dev/refs/combat-gods/keys/ (4:13+00 light clashes, 4:36+06 heavy, 4:02+06 the smear).
//   node dev/tools/run.mjs dev/scenarios/combat-gods.js            → dev/shots/combat_gods_<event>.png (rows: A, B) + numbers
const P = Player, F = 13, out = {};
const lum = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = 240; c.height = 135; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 240, 135); const d = g.getImageData(0, 0, 240, 135).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / (d.length / 4); };
async function take(ev, key) {
  Variant.set('combatGods', key); __reseed(7);
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); __run(0.6);
  const e = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 2.2, P.z + Math.cos(P.yaw) * 2.2, { spawn: 'none' }); e.cooldown = 99; e.hp = e.maxHp = 400; __run(0.3);
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw), mx = (P.x + e.x) / 2, mz = (P.z + e.z) / 2, cy = P.y + 1.3;
  __cam([mx + rx * 4.6, cy + 0.2, mz + rz * 4.6], [mx, cy - 0.1, mz]); __run(0.1); FX.reset(); Cam.trauma = 0; Cam.jolt.t = 0;
  if (ev === 'heavy' || ev === 'light') Deflect.fx({ kind: 'melee', weight: ev, x: mx, y: cy, z: mz, fx: e.x, fy: cy + 0.2, fz: e.z }, ev);
  else if (ev === 'smear') FX.crescent([P.x + fx * 0.2, cy - 0.1, P.z + fz * 0.2], [-fx * 0.3, 0.95, -fz * 0.3], [fx, -0.3, fz], 1.15, 2.3, { w: 0.5 });
  else if (ev === 'kill') e.die({ dir: [fx, fz], kind: 'slash', power: 1 });
  const row = [];
  for (let i = 0; i < F; i++) { if (i) __run(1 / 24); Game.draw(0); const L = lum(); row.push([Math.round(L), Cam.jolt.t > 0 ? 1 : 0, +Cam.trauma.toFixed(2)]); __cell(`${key} f${i} · ${Math.round(L)}${Cam.jolt.t > 0 ? ' · jolt' : ''}`, mx, cy - 0.1, mz, 760); }
  __cam(null); return row;
}
for (const ev of String(ARGS.ev || 'heavy,light,smear,kill').split(',')) { const a = await take(ev, 'A'), b = await take(ev, 'B'); await __sheet(`combat_gods_${ev}`, F); out[ev] = { A: a.map((r) => r.join('/')).join(' '), B: b.map((r) => r.join('/')).join(' ') }; }
Variant.set('combatGods', 'A');
return { frames: 'per film frame: mean luminance / jolt on / trauma', ...out, errs: __errs.slice(0, 3) };
