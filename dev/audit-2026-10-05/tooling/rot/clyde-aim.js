const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Clyde as a free-aim shooter (CS-178, the user 2026-10-03: "No lock on actually Just a straight up free aim shooter ... Constant
// crosshairs"): a shot goes exactly where the crosshair points. Two swordsmen stand side by side; the camera is turned onto one,
// then the other, and only the one under the crosshair is hit. The middle mouse puts you in his eyes (no lock). Then a strafe sheet:
// running left, right and backward with the crosshair on a target, filmed from the side, and first-person frames.
//   node dev/tools/run.mjs dev/scenarios/clyde-aim.js
Game.startPlayground(9); __run(0.5); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; Player.setHero('clyde', true); place(-95, 7, 0); __run(0.3);
const mk = (dx, dz) => { const e = Enemies.spawn('ronin', P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = 1e4; e.cooldown = 99; e.guards = () => false; return e; };
const A = mk(-2.2, -10), B = mk(2.2, -10); __run(0.3); for (const e of [A, B]) { e.x0 = e.x; e.z0 = e.z; } const pin = () => { for (const e of [A, B]) { e.x = e.x0; e.z = e.z0; e.vx = e.vz = 0; } }; // held where they stand: they'd walk in and stand in front of each other
const aimAt = (e) => { // the crosshair onto its chest, as a player would: turn and tip the view until the camera's own line points at it
  const d = new THREE.Vector3();
  for (let k = 0; k < 8; k++) { const c = R.camera.position, ec = e.center, dx = ec[0] - c.x, dz = ec[2] - c.z, dy = ec[1] + 0.15 - c.y, h = Math.hypot(dx, dz);
    Cam.yaw = Math.atan2(-dx, -dz); R.camera.getWorldDirection(d); const want = Math.atan2(dy, h), have = Math.atan2(d.y, Math.hypot(d.x, d.z)); Cam.pitch = clamp(Cam.pitch - (want - have), -0.8, 0.9); __run(1 / 60, pin); }
};
const hits = (fn) => { const a0 = A.hp, b0 = B.hp; fn(); return { A: Math.round(a0 - A.hp), B: Math.round(b0 - B.hp) }; };
const out = {};
aimAt(A); __run(0.3); out.onA = hits(() => { for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.22, pin); aimAt(A); } });
aimAt(B); __run(0.3); out.onB = hits(() => { for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.22, pin); aimAt(B); } });
aimAt(B); Cam.yaw -= Math.atan2(2.2, 10); __run(0.3, pin); out.between = hits(() => { for (let i = 0; i < 3; i++) { tap('Mouse0'); __run(0.22, pin); } });
out.lock = { hard: !!P.hardLock, soft: !!P.target };
P.gun.ammo = GUN.MAG; tap('Mouse1'); __run(0.2); out.fpp = !!P.fpp; out.lockAfterMiddle = !!P.hardLock;
aimAt(A); __run(0.2, pin); out.onAfpp = hits(() => { for (let i = 0; i < 3; i++) { tap('Mouse0'); __run(0.22, pin); aimAt(A); } });
// first-person frames
const shots = []; const grab = (label) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 480; c.height = 270; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 480, 270); g.drawImage(hud, 0, 0, 480, 270); g.fillStyle = '#ff0'; g.font = '13px monospace'; g.fillText(label, 6, 264); shots.push(c); };
grab('first person, on A'); tap('Mouse0'); __run(0.05); grab('first person, firing');
tap('Mouse1'); __run(0.3); out.fppOff = !P.fpp; aimAt(A); __run(0.3); grab('third person, on A'); tap('Mouse0'); __run(0.05); grab('third person, firing');
// the strafe, from the side: crosshair held on A while running right, left and back
const side = []; const cell = (l) => { __cell(l, P.x, P.y + 1.0, P.z, 560); };
for (const [key, name] of [['KeyD', 'strafe right'], ['KeyA', 'strafe left'], ['KeyS', 'backpedal'], ['KeyW', 'forward']]) {
  place(-95, 7, 0); __run(0.1); aimAt(A); hold(key, true);
  __run(0.9, (i) => { aimAt(A); if (i > 20 && i % 8 === 0) { __cam([P.x + 3.2, P.y + 1.2, P.z + 1.5], [P.x, P.y + 0.9, P.z]); __run(0.0001); cell(`${name} ${i}`); __cam(null); } });
  hold(key, false); __run(0.2);
}
__cam(null);
const s = document.createElement('canvas'); s.width = 960; s.height = 540; const g = s.getContext('2d'); shots.forEach((c, i) => g.drawImage(c, (i % 2) * 480, Math.floor(i / 2) * 270));
await fetch('/shot?name=clyde_aim_views', { method: 'POST', body: s.toDataURL('image/jpeg', 0.85) });
await __sheet('clyde_strafe', 6);
return { out, errs: __errs.slice(0, 3) };
