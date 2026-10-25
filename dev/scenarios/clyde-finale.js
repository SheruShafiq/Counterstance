// Clyde's finale flourish (CS-222 (4), clyde.js FL.finale): the run at 7 points, a ronin killed by a real shot makes it 8: the finale; then
// the flourish (the twirl, the slam to the shoulder, the hold) at its moments from the play camera, his right side, 0.7 m on his right
// shoulder and whole in clay. Then the same again with attack pressed mid-twirl: the flourish must be cut at once (rule 6).
//   node dev/tools/run.mjs dev/scenarios/clyde-finale.js [--arg tag=x] → dev/shots/clyde_finale_<tag>.png (a JPEG inside)
const P = Player, V3 = THREE.Vector3, TAG = ARGS.tag || 'sheet', CELL = 340, c = R.camera; window.__cells = [];
__reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('clyde', true);
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#4a4440'); gr.addColorStop(1, '#2a2624'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const grab = (label, T, size) => { const gl = document.getElementById('gl'), p = R.toScreen(T.x, T.y, T.z), k = gl.width / R.w, cv = document.createElement('canvas'); cv.width = cv.height = CELL; const g = cv.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, CELL, CELL); g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(label, 6, 17); window.__cells.push(cv); };
const shoot = (tag) => { const fov0 = c.fov, B = new V3(P.x, P.y + 1.1, P.z), y = P.yaw - Math.PI / 2;
  Game.draw(0); grab(`${tag} · play`, new V3(P.x, P.y + 1.1, P.z), Math.round(R.h * 0.6));
  c.fov = 35; c.updateProjectionMatrix(); c.position.set(B.x + Math.sin(y) * 4.5, B.y + 0.2, B.z + Math.cos(y) * 4.5); c.lookAt(B); c.updateMatrixWorld(); Game.draw(0); grab(`${tag} · his right`, B, Math.round(R.h * 0.9));
  const S = P.J.shR.clone(), y2 = P.yaw - Math.PI / 3; c.fov = 55; c.updateProjectionMatrix(); c.position.set(S.x + Math.sin(y2) * 0.7, S.y + 0.15, S.z + Math.cos(y2) * 0.7); c.lookAt(S); c.updateMatrixWorld(); Game.draw(0); grab(`${tag} · 0.7 m`, S, Math.round(R.h * 0.95));
  R.scene.overrideMaterial = CLAY; c.fov = 35; c.updateProjectionMatrix(); c.position.set(B.x + Math.sin(y) * 4.5, B.y + 0.2, B.z + Math.cos(y) * 4.5); c.lookAt(B); c.updateMatrixWorld(); Game.draw(0); grab(`${tag} · clay`, B, Math.round(R.h * 0.9)); R.scene.overrideMaterial = null;
  c.fov = fov0; c.updateProjectionMatrix(); };
const run = (cut) => {
  for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; FX.reset();
  place(-95, 7, 0); P.vx = P.vz = 0; P.state = 'free'; Cam.yaw = Math.PI; Cam.pitch = 0.05; if (P.gun) { P.gun.ammo = 8; P.gun.rel = 0; P.gun.fl = null; } __run(0.6);
  const f = Cam.forward(new V3()); const e = Enemies.spawn('ronin', P.x + f.x * 5, P.z + f.z * 5, { spawn: 'none' }); e.hp = 1; e.cooldown = 99; e.guards = () => false; __run(0.2);
  P.heavy.run.pts = 7; P.heavy.run.t = 3; P.heavy.run.last = 'stomp'; tap('Mouse0');
  const o = { k: [], cut: null }; let started = -1;
  for (let i = 0; i < 60 * 4; i++) { __run(1 / 60); const F = P.gun.fl; if (F && F.k === 'finale' && F.u > 0 && started < 0) started = i; if (F) o.k.push(F.k);
    if (started >= 0 && !cut) { const u = F ? F.u : 1; for (const [m, lab] of [[0.2, 'twirl'], [0.5, 'the slam'], [0.56, 'slammed'], [0.75, 'held']]) if (!o[lab] && u >= m) { o[lab] = true; shoot(lab); } if (!F) { shoot('after'); break; } }
    if (started >= 0 && cut && i === started + 15) { tap('Mouse0'); __run(1 / 60); o.cut = P.gun.fl ? `not cut: ${P.gun.fl.k} at ${P.gun.fl.u.toFixed(2)}` : 'cut at once'; break; } }
  return { finale: o.k.includes('finale'), firstFrame: started, kinds: [...new Set(o.k)], cut: o.cut };
};
const a = run(false), b = run(true);
const n = window.__cells.length, cols = 4, s = document.createElement('canvas'); s.width = cols * CELL; s.height = Math.ceil(n / cols) * CELL; const g = s.getContext('2d'); window.__cells.forEach((cv, i) => g.drawImage(cv, (i % cols) * CELL, Math.floor(i / cols) * CELL));
await fetch('/shot?name=clyde_finale_' + TAG + '.png', { method: 'POST', body: s.toDataURL('image/jpeg', 0.85) });
return { played: a, pressed: b };
