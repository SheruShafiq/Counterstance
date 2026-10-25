// Clyde's loaded shot (CS-222 (2): "a slug at 3, a breach at 5, a cannon cone at 8"): attack held to 1, 3, 5 and 8 shells through the real
// input, let go at a line of three ronin (6, 9 and 12 m out) with two more off the line at 9 m; at 1, 3, 6, 12 and 24 frames after the
// shot from the play camera and from the side (the game's look), and his body in clay at 0.7 m and whole at the moment. Returns what each
// round did: who was hit, the damage, how far each was thrown, how far he was kicked back, the effects alive at most.
//   node dev/tools/run.mjs dev/scenarios/clyde-loaded-sheet.js [--arg only=8] [--arg tag=x] → dev/shots/clyde_loaded_<tag>.jpg
const P = Player, V3 = THREE.Vector3, TAG = ARGS.tag || 'sheet', CELL = 360;
__reseed(7); Game.start(1); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0;
P.setHero('clyde', true);
const c = R.camera, mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#4a4440'); gr.addColorStop(1, '#2a2624'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const grab = (label, T, size) => { const gl = document.getElementById('gl'), p = R.toScreen(T.x, T.y, T.z), k = gl.width / R.w, cv = document.createElement('canvas'); cv.width = cv.height = CELL; const g = cv.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, CELL, CELL); g.fillStyle = '#fff'; g.font = '14px monospace'; g.fillText(label, 6, 18); return cv; };
const rows = [], out = [];
const spawn = (dx, dz) => { const e = Enemies.spawn('ronin', P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => true; return e; }; // (guarding: a loaded round goes through a guard)
for (const N of [1, 3, 5, 8]) {
  if (ARGS.only && ARGS.only !== N) continue;
  for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; FX.reset();
  P.x = 0; P.z = 0; P.y = World.groundAt(0, 0, 9); P.vx = P.vz = P.vy = 0; P.state = 'free'; P.hp = P.maxHp; if (P.gun) { P.gun.ammo = 12; P.gun.rel = 0; P.gun.next = 0; }
  Cam.yaw = Math.PI; Cam.pitch = 0.05; P.yaw = 0; __run(0.5);
  const f = Cam.forward(new V3()); f.y = 0; f.normalize(); const sx = -f.z, sz = f.x, foes = [6, 9, 12].map((t) => spawn(f.x * t, f.z * t)).concat([spawn(f.x * 9 + sx * 2.2, f.z * 9 + sz * 2.2), spawn(f.x * 9 - sx * 2.2, f.z * 9 - sz * 2.2)]);
  for (const e of foes) { e.yaw = Math.atan2(P.x - e.x, P.z - e.z); } __run(0.3);
  const at0 = foes.map((e) => [e.x, e.z]), hp0 = foes.map((e) => e.hp), p0 = [P.x, P.z];
  hold('Mouse0', true); Input.mouse.b[0] = true; __run(0.12 + Math.max(0, N - 1) * 0.15); hold('Mouse0', false); Input.mouse.b[0] = false; // (a tap, then a shell every LOAD_T held)
  let fr = 0, peak = 0, shot = false; const row = [];
  let pre = null; for (let i = 0; i < 90 && !shot; i++) { pre = foes.map((e) => [e.x, e.z, e.hp]); const pp = [P.x, P.z]; __run(1 / 60); shot = P.gun && P.gun.aimT > 0.5; if (shot) { pre.forEach((q, j) => { at0[j] = [q[0], q[1]]; hp0[j] = q[2]; }); p0[0] = pp[0]; p0[1] = pp[1]; } } // (where each stood the frame before the shot: they walk while he loads)
  for (const F of [1, 3, 6, 12, 24]) { while (fr < F) { __run(1 / 60); fr++; peak = Math.max(peak, FX.list.length); }
    Game.draw(0); row.push(grab(`${N} shells f${F} · play`, new V3(P.x + f.x * 4, P.y + 1, P.z + f.z * 4), Math.round(R.h * 0.95)));
    const B = new V3(P.x + f.x * 5, P.y + 1, P.z + f.z * 5), fov0 = c.fov; c.fov = 45; c.updateProjectionMatrix(); c.position.set(B.x + sx * 11, B.y + 1.5, B.z + sz * 11); c.lookAt(B); c.updateMatrixWorld(); Game.draw(0); row.push(grab(`${N} f${F} · side`, B, Math.round(R.h * 0.95)));
    if (F === 3) { const T = P.J.haR ? P.J.haR.clone() : new V3(P.x, P.y + 1.4, P.z), y2 = P.yaw + Math.PI / 3; c.fov = 55; c.updateProjectionMatrix(); c.position.set(T.x + Math.sin(y2) * 0.7, T.y + 0.1, T.z + Math.cos(y2) * 0.7); c.lookAt(T); c.updateMatrixWorld(); R.scene.overrideMaterial = CLAY; Game.draw(0); row.push(grab(`${N} f3 · 0.7 m`, T, Math.round(R.h * 0.95)));
      const W = new V3(P.x, P.y + 0.9, P.z); c.fov = 30; c.updateProjectionMatrix(); c.position.set(W.x + sx * 5, W.y + 0.1, W.z + sz * 5); c.lookAt(W); c.updateMatrixWorld(); Game.draw(0); row.push(grab(`${N} f3 · clay`, W, Math.round(R.h * 0.95))); R.scene.overrideMaterial = null; }
    c.fov = fov0; c.updateProjectionMatrix(); }
  rows.push(row);
  out.push(`${N} shells: ${foes.map((e, i) => `${i < 3 ? 'line' : 'off'}${[6, 9, 12, 9, 9][i]} m ${Math.round(hp0[i] - e.hp)} dmg ${Math.hypot(e.x - at0[i][0], e.z - at0[i][1]).toFixed(1)} m`).join(' · ')} · he moved ${Math.hypot(P.x - p0[0], P.z - p0[1]).toFixed(1)} m · effects ${peak}`);
}
const cols = Math.max(...rows.map((r) => r.length)), s = document.createElement('canvas'); s.width = cols * CELL; s.height = rows.length * CELL; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height);
rows.forEach((r, j) => r.forEach((cv, i) => g.drawImage(cv, i * CELL, j * CELL)));
await fetch('/shot?name=clyde_loaded_' + TAG + '.png', { method: 'POST', body: s.toDataURL('image/jpeg', 0.85) });
return { out, sheet: `dev/shots/clyde_loaded_${TAG}.png (a JPEG inside)` };
