// Clyde's Gigaflare (CS-222 (1), clyde.js GIGA): through the real input, Weight for the Star's rung, E held past the Gigaflare's level and let
// go, the camera swept 40° left to right across five ronin while the beams pour out (the player's aim), then the wave. Frames from the play
// camera, the side and 0.7 m on his right forearm (the game's look: the barrels are light), at the gather's switch, the barrels assembled,
// the release, mid-sweep, the white frame and the wave. Returns: the gather's level and time when it switched, the form, the damage on
// each, the effects alive at most, errors.
//   node dev/tools/run.mjs dev/scenarios/clyde-gigaflare.js [--arg tag=x] [--arg early=1] → dev/shots/clyde_gigaflare_<tag>.png (a JPEG inside)
const P = Player, V3 = THREE.Vector3, TAG = ARGS.tag || 'sheet', CELL = 360, c = R.camera;
__reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('clyde', true); place(-95, 7, 0); Cam.yaw = Math.PI; Cam.pitch = 0.08; __run(0.6);
const f = Cam.forward(new V3()); f.y = 0; f.normalize(); const sx = -f.z, sz = f.x, foes = [];
for (const [t, s] of [[12, -5], [14, -2.5], [13, 0], [14, 2.5], [12, 5]]) { const e = Enemies.spawn('ronin', P.x + f.x * t + sx * s, P.z + f.z * t + sz * s, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; foes.push(e); }
__run(0.2); const hp0 = foes.map((e) => e.hp);
const cells = [], grab = (label, T, size = Math.round(R.h * 0.9)) => { const gl = document.getElementById('gl'), p = R.toScreen(T.x, T.y, T.z), k = gl.width / R.w, cv = document.createElement('canvas'); cv.width = cv.height = CELL; const g = cv.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, CELL, CELL); g.fillStyle = '#fff'; g.font = '14px monospace'; g.fillText(label, 6, 18); cells.push(cv); };
const shoot = (tag) => { Game.draw(0); grab(`${tag} · play`, new V3(P.x + f.x * 5, P.y + 1.2, P.z + f.z * 5), Math.round(R.h * 1));
  const fov0 = c.fov, B = new V3(P.x + f.x * 6, P.y + 1.2, P.z + f.z * 6); c.fov = 50; c.updateProjectionMatrix(); c.position.set(B.x + sx * 13, B.y + 2, B.z + sz * 13); c.lookAt(B); c.updateMatrixWorld(); Game.draw(0); grab(`${tag} · side`, B);
  const T = P.J.haR.clone(), y2 = P.yaw + Math.PI / 2.4; c.fov = 55; c.updateProjectionMatrix(); c.position.set(T.x + Math.sin(y2) * 0.7, T.y + 0.15, T.z + Math.cos(y2) * 0.7); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); grab(`${tag} · 0.7 m`, T);
  c.fov = fov0; c.updateProjectionMatrix(); };
const gl = R.renderer.getContext(), ms = (n) => { const ts = []; for (let i = 0; i < n; i++) { __run(1 / 60); const t0 = performance.now(); Game.draw(0); gl.finish(); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return +ts[ts.length >> 1].toFixed(2); };
const before = ARGS.cost ? ms(20) : null;
Combat.debt = Math.max(Combat.debt, (COUNTER_FORMS.star.debt || 22) + 4);
const out = { form: null, switchedAt: null, peak: 0 }; let fr = 0;
hold('KeyE', true); let shotSwitch = false, shotBarrels = false;
for (let i = 0; i < 60 * 7; i++) { __run(1 / 60); out.peak = Math.max(out.peak, FX.list.length);
  if (!shotSwitch && P.gun && P.gun.preview === 'giga') { shotSwitch = true; out.switchedAt = { level: P.gatherLevel, gatherT: +P.gatherT.toFixed(2) }; shoot('gather: the switch'); }
  if (shotSwitch && !shotBarrels && (P.gun.gigaK || 0) >= 1) { shotBarrels = true; __run(0.2); shoot('gather: barrels on'); break; } }
hold('KeyE', false); __run(1 / 60); out.form = P.gun && P.gun.form; out.formDmg = P.gun && Math.round(P.gun.formDmg); { const w0 = Gun.gigaWave; Gun.gigaWave = function (Pp) { const a = this.aim(Pp); out.waveAim = [+(a.x - Pp.x).toFixed(1), +(a.z - Pp.z).toFixed(1)]; out.foesAt = foes.map((e) => [+(e.x - Pp.x).toFixed(1), +(e.z - Pp.z).toFixed(1)]); return w0.call(this, Pp); }; } out.state = P.state; shoot('let go: the first frame');
const y0 = Cam.yaw; let t = 0; const T = (P.gun && P.gun.formMax) || 2;
while (P.gun && P.gun.form === 'giga' && t < 4) { __run(1 / 60, () => { Cam.yaw = y0 + 0.35 - 0.7 * Math.min(1, t / Math.min(1.8, T * 0.9)); }); t += 1 / 60; out.peak = Math.max(out.peak, FX.list.length); fr++; if (ARGS.cost && fr === 20) { out.gpuBefore = before; out.gpuSweep = ms(15); t += 0.25; } if (fr === 30) shoot('sweeping, 0.5 s'); if (fr === 80) shoot('sweeping, 1.3 s'); if (ARGS.early && fr === 50) tap('Mouse0'); }
shoot('the end: the white frame'); for (let i = 0; i < 9; i++) __run(1 / 60); shoot('the wave, 0.15 s'); __run(0.3); shoot('the wave, 0.45 s');
out.damage = foes.map((e, i) => Math.round(hp0[i] - e.hp)); out.firedFor = +t.toFixed(2); out.formAfter = P.gun && P.gun.form;
const cols = 3, s = document.createElement('canvas'); s.width = cols * CELL; s.height = Math.ceil(cells.length / cols) * CELL; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); cells.forEach((cv, i) => g.drawImage(cv, (i % cols) * CELL, Math.floor(i / cols) * CELL));
await fetch('/shot?name=clyde_gigaflare_' + TAG + '.png', { method: 'POST', body: s.toDataURL('image/jpeg', 0.85) });
return out;
