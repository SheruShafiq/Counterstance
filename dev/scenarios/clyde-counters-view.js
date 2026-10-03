// What the player sees during Clyde's Counters and his ladder (CS-178): the whole screen with the HUD, every few frames, through a
// rung climb (9 → 10: the pistol unfolds into the shotgun), a hit that folds it back, each charge, the Spree's three beats, the
// Dome and the Sun Gun. Sheets of 4 × 4 frames: dev/shots/clyde_view_<n>.jpg.
//   node dev/tools/run.mjs dev/scenarios/clyde-counters-view.js [--arg every=6]
const P = Player, EVERY = ARGS.every || 6, frames = [], sheets = []; let sheetN = 0;
const grab = (label) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 480; c.height = 270; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 480, 270); g.drawImage(hud, 0, 0, 480, 270); g.fillStyle = '#ff0'; g.font = '13px monospace'; g.fillText(label, 6, 264); frames.push(c); if (frames.length === 16) flush(); };
const flush = () => { if (!frames.length) return; const s = document.createElement('canvas'); s.width = 1920; s.height = 1080; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 1080); frames.forEach((c, i) => g.drawImage(c, (i % 4) * 480, Math.floor(i / 4) * 270)); frames.length = 0; sheets.push(fetch(`/shot?name=clyde_view_${++sheetN}`, { method: 'POST', body: s.toDataURL('image/jpeg', 0.82) })); };
const big = (name) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); g.drawImage(hud, 0, 0, gl.width, gl.height); sheets.push(fetch(`/shot?name=clyde_big_${name}`, { method: 'POST', body: c.toDataURL('image/png') })); }; // one frame at full size
const run = (sec, name, each, every = EVERY) => __run(sec, (i) => { if (each) each(i); if (i % every === 0) grab(`${name} ${(i / 60).toFixed(2)}s ${P.state}`); });
const mouse = (on) => { hold('Mouse0', on); Input.mouse.b[0] = on; };
const aimAt = (e) => { const d = new THREE.Vector3(); for (let k = 0; k < 6; k++) { const c = R.camera.position, ec = e.center, dx = ec[0] - c.x, dz = ec[2] - c.z, dy = ec[1] + 0.15 - c.y, h = Math.hypot(dx, dz); Cam.yaw = Math.atan2(-dx, -dz); R.camera.getWorldDirection(d); Cam.pitch = clamp(Cam.pitch - (Math.atan2(dy, h) - Math.atan2(d.y, Math.hypot(d.x, d.z))), -0.8, 0.9); __run(1 / 60); } };
const fresh = () => { Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Player.setHero('clyde', true); place(-95, 7, 0); P.hp = P.maxHp; __run(0.3); };
const crowd = () => { const L = []; for (const [dx, dz] of [[-2, -6], [2, -7], [0, -10], [-4, -9], [4, -9]]) { const e = Enemies.spawn('ronin', P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = 2500; e.cooldown = 99; L.push(e); } return L; };
// the ladder: 9 rungs, a parry's worth more unfolds the shotgun; a hit folds it back
fresh(); let L = crowd(); __run(0.2); aimAt(L[0]); Combat.gain(9, 0); run(0.3, 'rung 9');
Combat.gain(1, 0); run(0.5, 'rung 10'); big('shotgun_held'); tap('Mouse0'); run(0.5, 'shotgun');
Combat.debt = 4; Combat.breakStreak(); run(0.5, 'hit: −2 Weight');
// each Counter, from its charge
for (const [debt, name, play] of [
  [8, 'spree', () => { for (let b = 0; b < 3; b++) { aimAt(L[b]); tap('Mouse0'); run(0.5, `spree beat ${b + 1}`, null, 5); if (b === 0) big('spree_spin'); run(0.75, `spree beat ${b + 1}`, null, 5); } run(0.8, 'spree end'); }],
  [17, 'dome', () => { mouse(true); run(2.2, 'dome', null, 8); big('dome'); hold('KeyA', true); run(1, 'dome steer', null, 8); hold('KeyA', false); hold('KeyW', true); run(0.8, 'dome in', null, 8); hold('KeyW', false); mouse(false); run(2.2, 'dome end', null, 10); }],
  [24, 'sun', () => { aimAt(L[2]); mouse(true); run(1.3, 'sun charge', null, 10); mouse(false); run(0.9, 'sun beam', null, 5); P.gun.formT = 0; run(0.4, 'sun end'); }],
]) {
  fresh(); L = crowd(); __run(0.2); aimAt(L[0]); Combat.debt = debt; hold('KeyE', true); run(0.9, `charge ${name}`, null, 9); hold('KeyE', false); play();
}
flush(); await Promise.all(sheets);
return { sheets: sheetN, errs: __errs.slice(0, 3) };
