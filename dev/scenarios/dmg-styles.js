// Damage numbers by style (CS-202, 2026-10-07: "the damage numbers on hitting enemies could be cooler"): a slash, a flurry adding up, a
// Counter, frames across their life, around the enemy, one row per style (dev/shots/dmg_styles.png).
//   node dev/tools/run.mjs dev/scenarios/dmg-styles.js
const rows = [];
for (const st of [1, 2, 3]) {
  Settings.v.dmgStyle = st; __reseed(4); Game.start(1); __run(0.5); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0; Game.banner = null;
  place(0, 5, 0); Player.yaw = Math.PI; Cam.pitch = 0.12; const a = Enemies.spawn('ronin', -1.6, 1.5, { spawn: 'drop' }), b = Enemies.spawn('brute', 1.8, 0.5, { spawn: 'drop' }); __run(1.2);
  for (const e of [a, b]) { e.state = 'idle'; e.cooldown = 99; e.hp = 1e6; }
  const cells = [], grab = (label) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'), k = gl.width / innerWidth, sx = gl.width * 0.25, sy = gl.height * 0.05, sw = gl.width * 0.5, sh = gl.height * 0.6; g.drawImage(gl, sx, sy, sw, sh, 0, 0, 400, 300); g.drawImage(hud, hud.width * 0.25, hud.height * 0.05, hud.width * 0.5, hud.height * 0.6, 0, 0, 400, 300); g.fillStyle = '#ff0'; g.font = '12px monospace'; g.fillText(label, 6, 292); cells.push(c); };
  dmgNumber(a, 14, 'slash'); __run(0.02); grab(`${['', 'data', 'strike', 'callout'][st]} slash +0.02`); __run(0.1); grab('+0.12');
  dmgNumber(a, 12, 'slash'); __run(0.05); dmgNumber(a, 17, 'slash'); __run(0.04); grab('flurry ×3'); __run(0.3); grab('+0.3');
  dmgNumber(b, 96, 'counter'); __run(0.03); grab('counter +0.03'); __run(0.12); grab('+0.15'); __run(0.6); grab('+0.75'); __run(0.5); grab('+1.25');
  rows.push(cells);
}
const sh = document.createElement('canvas'); sh.width = 8 * 400; sh.height = rows.length * 300; const g = sh.getContext('2d'); rows.forEach((r, j) => r.forEach((c, i) => g.drawImage(c, i * 400, j * 300)));
await fetch('/shot?name=dmg_styles.png', { method: 'POST', body: sh.toDataURL('image/png') }); Settings.v.dmgStyle = 2; return 'ok';
