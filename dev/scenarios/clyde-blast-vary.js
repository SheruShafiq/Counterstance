// Clyde's blasts, varied (2026-10-07, the user: "the same repeating animations look a bit weird for example when Clyde keeps shooting from
// the back with the same exact movement and speed"): six blasts behind him in a row and four under him. Per blast: which look it took,
// where his gun hand was at the kick (the spread between blasts is the variety), the speed it gave him (must be the same every time),
// how far the flash was from the gun's real muzzle; x-ray sticks of him from behind at each.
//   node dev/tools/run.mjs dev/scenarios/clyde-blast-vary.js
const P = Player; Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Variant.set('clydeKit', 'heavy'); P.setHero('clyde', true); window.__cells = [];
const xray = (label) => {
  const J = P.J, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 300, 300);
  const a = Cam.yaw, rx = -Math.cos(a + Math.PI), rz = Math.sin(a + Math.PI), S = 110, ox = 150, oy = 268, pt = (v) => [ox - ((v.x - P.x) * rx + (v.z - P.z) * rz) * S, oy - (v.y - P.y) * S];
  const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, i) => { const [x, y] = pt(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  line('#5aa8ff', 3, J.hpL, J.knL, J.ftL); line('#5aa8ff', 3, J.shL, J.elL, J.haL); line('#d8d2c4', 4, J.hip, J.neck); line('#d8d2c4', 2, J.shL, J.shR); line('#ff6a5a', 3, J.hpR, J.knR, J.ftR); line('#ff6a5a', 4, J.shR, J.elR, J.haR);
  line('#ffcf5a', 4, J.haR.clone().addScaledVector(J.bDir, -0.3), J.haR.clone().addScaledVector(J.bDir, 0.56));
  const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 0.11 * S, 0, TAU); g.stroke();
  g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 6, 16); window.__cells.push(c); };
const rows = [], hands = []; let lastM = null; const am = Heavy.aimArm.bind(Heavy); Heavy.aimArm = (...a) => (lastM = am(...a));
const one = (name, fire) => {
  place(-95, 7, Math.PI); Cam.yaw = Math.PI; P.vx = P.vz = P.vy = 0; P.state = 'free'; P.gun.ammo = 99; __run(0.5);
  lastM = null; fire(); const m0 = lastM, p0 = [P.x, P.y, P.z]; __run(3 / 60); const m = m0 && [m0[0] + P.x - p0[0], m0[1] + P.y - p0[1], m0[2] + P.z - p0[2]]; const H = P.heavy, v = H.lastV, mz = Gun.muzzle(P), h = P.J.haR, f = [Math.sin(P.yaw), Math.cos(P.yaw)];
  const local = [+((h.x - P.x) * -f[1] + (h.z - P.z) * f[0]).toFixed(2), +(h.y - P.y).toFixed(2), +((h.x - P.x) * f[0] + (h.z - P.z) * f[1]).toFixed(2)];
  rows.push(`${name}: look ${v ? v.i : '-'} free ${v ? v.f : '-'} kick ${v ? v.rec.toFixed(2) : '-'} · hand ${local.join(' ')} · speed ${Math.hypot(P.vx, P.vz).toFixed(2)} vy ${P.vy.toFixed(2)} · flash→muzzle ${m ? Math.hypot(m[0] - mz[0], m[1] - mz[1], m[2] - mz[2]).toFixed(2) : '-'} m`);
  hands.push(local); xray(`${name} look ${v ? v.i : '-'}`); __run(0.6);
};
hold('KeyW', true);
for (let i = 0; i < 6; i++) one(`back ${i + 1}`, () => { P.vz = -8; __run(1 / 60); Heavy.thrust(P, P.worldMove([0, 1]), 1); });
hold('KeyW', false);
for (let i = 0; i < 4; i++) one(`under ${i + 1}`, () => { Heavy.blastJump(P, 1); });
let spread = 0; for (let i = 1; i < 6; i++) spread = Math.max(spread, Math.hypot(hands[i][0] - hands[0][0], hands[i][1] - hands[0][1], hands[i][2] - hands[0][2]));
Heavy.aimArm = am; await __sheet('clyde_blast_vary', 5);
return { rows, maxHandSpreadM: +spread.toFixed(2), errs: __errs.slice(0, 3) };
