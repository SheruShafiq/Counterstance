// The Cut-in on a real Gigaflare (FB-1175, HQ 2026-10-30: "The star has to sit on his hands or on the blast, not on empty paper"): Clyde
// gathers past the Gigaflare's level through the real input (E held, let go), and every frame of its cut-in is kept, with how far the
// star sits from his hands on screen.
//   node dev/tools/run.mjs dev/scenarios/impact-cutin-giga.js        → dev/shots/impact_cutin_giga.png
const P = Player, W = 480, H = 270, cells = [];
__reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('clyde', true); place(-95, 7, 0); Cam.yaw = Math.PI; Cam.pitch = 0.08; __run(0.6); Settings.set('inkStyle', 1);
const f = Cam.forward(new THREE.Vector3()); f.y = 0; f.normalize();
for (const s of [-3, 0, 3]) { const e = Enemies.spawn('ronin', P.x + f.x * 12 - f.z * s, P.z + f.z * 12 + f.x * s, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; }
Combat.debt = Math.max(Combat.debt, (COUNTER_FORMS.star.debt || 22) + 4);
hold('KeyE', true); for (let i = 0; i < 60 * 7; i++) { __run(1 / 60); if (P.gun && P.gun.preview === 'giga' && (P.gun.gigaK || 0) >= 1) break; }
FX.paperAt = []; hold('KeyE', false); const out = { form: null, frames: [] };
for (let i = 0; i < 40; i++) { __run(1 / 60); const k = FX.impact; if (!k && i > 2) break; if (!k || !k.cut) continue;
  const c = R.toScreen(k.x, k.y, k.z), hL = R.toScreen(P.J.haL.x, P.J.haL.y, P.J.haL.z), hR = R.toScreen(P.J.haR.x, P.J.haR.y, P.J.haR.z);
  const d = Math.round(Math.min(Math.hypot(c[0] - hL[0], c[1] - hL[1]), Math.hypot(c[0] - hR[0], c[1] - hR[1])));
  const gl = document.getElementById('gl'), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(gl, 0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, W, 22); g.fillStyle = '#ff0'; g.font = '14px monospace'; g.fillText(`f${i + 1} ${k.black ? 'black' : k.pol ? 'ink-' : 'ink+'} · star ${d} px from a hand`, 6, 16); cells.push(cv);
  out.frames.push({ f: i + 1, kind: k.kind, black: k.black, starToHandPx: d }); }
out.form = P.gun && P.gun.form; Settings.set('inkStyle', 1);
const cols = 4, s = document.createElement('canvas'); s.width = cols * W; s.height = Math.ceil(cells.length / cols) * H; const g = s.getContext('2d'); cells.forEach((c, i) => g.drawImage(c, (i % cols) * W, Math.floor(i / cols) * H));
await fetch('/shot?name=impact_cutin_giga.png', { method: 'POST', body: s.toDataURL('image/png') });
return out;
