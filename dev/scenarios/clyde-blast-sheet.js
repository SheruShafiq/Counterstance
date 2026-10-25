// Clyde's blasts, their look (CS-222, the user, 2026-10-07: "now it just looks like he's farting"): every kind of blast through the real
// input (Shift running: behind him; Shift standing: in front; a jump in the air: under him; Shift held and let go: a loaded one behind),
// each at 1, 2, 4, 8, 14 and 24 frames after the press: from the play camera, whole from the side (the game's look, the world on), and the
// body in clay at 0.7 m and whole (the recoil). Measures the light's lead after the bang (the first Palm Cloud puff's frame) and the most
// effects alive at once.
//   node dev/tools/run.mjs dev/scenarios/clyde-blast-sheet.js [--arg only=loaded] [--arg tag=x] → dev/shots/clyde_blast_<tag>.png
const P = Player, V3 = THREE.Vector3, TAG = ARGS.tag || 'sheet';
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
__reseed(7); Game.start(1); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0; // (the arena, open: nothing between the cameras and him)
P.setHero('clyde', true);
const KEYS = ['KeyW', 'Space', 'ShiftLeft'];
const fresh = () => { Player.x = 0; Player.z = 6; Player.y = World.groundAt(0, 6, 9); P.vx = P.vz = P.vy = 0; P.state = 'free'; Cam.yaw = Math.PI; Cam.pitch = 0.1; P.hp = P.maxHp; if (P.gun) { P.gun.ammo = 8; P.gun.rel = 0; } for (const k of KEYS) hold(k, false); __run(0.6); FX.reset(); };
const c = R.camera, CELL = 360; window.__cells = [];
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#4a4440'); gr.addColorStop(1, '#2a2624'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const grab = (label, T, size) => {
  const gl = document.getElementById('gl'), p = R.toScreen(T.x, T.y, T.z), k = gl.width / R.w, cv = document.createElement('canvas'); cv.width = cv.height = CELL;
  const g = cv.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, CELL, CELL); g.fillStyle = '#fff'; g.font = '14px monospace'; g.fillText(label, 6, 18); window.__cells.push(cv);
};
const rows = { play: [], side: [], clay: [] };
function shoot(tag, f) {
  const fov0 = c.fov, B = new V3(P.x, P.y + 0.9, P.z);
  Game.draw(0); grab(`${tag} f${f} · play`, new V3(P.x, P.y + 0.7, P.z), Math.round(R.h * 0.75)); rows.play.push(window.__cells.pop());
  const y = P.yaw - Math.PI / 2; c.fov = 40; c.updateProjectionMatrix(); c.position.set(B.x + Math.sin(y) * 7, B.y + 0.6, B.z + Math.cos(y) * 7); c.lookAt(B); c.updateMatrixWorld();
  Game.draw(0); grab(`${tag} f${f} · side`, B, Math.round(R.h * 0.95)); rows.side.push(window.__cells.pop());
  if (f === 1 || f === 4 || f === 8) { // the recoil: clay at 0.7 m on his chest, front 3/4, and whole from the side
    const T = P.J.chest ? P.J.chest.clone() : new V3(P.x, P.y + 1.3, P.z), y2 = P.yaw + Math.PI / 4; c.fov = 55; c.updateProjectionMatrix();
    c.position.set(T.x + Math.sin(y2) * 0.7, T.y + 0.1, T.z + Math.cos(y2) * 0.7); c.lookAt(T); c.updateMatrixWorld(); R.scene.overrideMaterial = CLAY; Game.draw(0); R.scene.overrideMaterial = CLAY; grab(`${tag} f${f} · 0.7 m`, T, Math.round(R.h * 0.95)); rows.clay.push(window.__cells.pop());
    c.fov = 30; c.updateProjectionMatrix(); c.position.set(B.x + Math.sin(y) * 5, B.y + 0.1, B.z + Math.cos(y) * 5); c.lookAt(B); c.updateMatrixWorld(); R.scene.overrideMaterial = CLAY; Game.draw(0); grab(`${tag} f${f} · clay side`, B, Math.round(R.h * 0.95)); rows.clay.push(window.__cells.pop()); R.scene.overrideMaterial = null;
  }
  c.fov = fov0; c.updateProjectionMatrix();
}
const F = [1, 2, 4, 8, 14, 24], out = [];
const CASES = [['behind, running', () => { hold('KeyW', true); __run(0.8); tap('ShiftLeft'); }], ['in front, standing', () => { tap('ShiftLeft'); }],
  ['under, in the air', () => { tap('Space'); __run(0.25); tap('Space'); }], ['loaded behind (held)', () => { hold('KeyW', true); __run(0.8); hold('ShiftLeft', true); __run(0.75); hold('ShiftLeft', false); }]];
for (const [label, go] of CASES) {
  if (ARGS.only && !label.includes(ARGS.only)) continue;
  fresh(); let peak = 0, cloudAt = null; const fx0 = FX.list.length;
  let t0 = P.heavy.bl ? Time.real : null, n = 0; go(); if (P.heavy.bl) { t0 = Time.real; n = P.heavy.bl.k; } let fr = 0; // (t0: the frame the blast fired, its bang)
  for (const f of F) { while (fr < f) { __run(1 / 60); fr++; if (t0 === null && P.heavy.bl) { t0 = Time.real; n = P.heavy.bl.k; } peak = Math.max(peak, FX.list.length); if (cloudAt === null && t0 !== null && FX.list.some((q) => q.self)) cloudAt = Time.real - t0; } shoot(label, f); }
  out.push(`${label}: k ${n ? n.toFixed(2) : '?'}, the light ${cloudAt === null ? 'never' : Math.round(cloudAt * 1000) + ' ms'} after the press, effects alive at most ${peak} (from ${fx0})`);
  for (const k of KEYS) hold(k, false);
}
const cells = [...rows.play, ...rows.side, ...rows.clay], cols = 6, s = document.createElement('canvas'); s.width = cols * CELL; s.height = Math.ceil(cells.length / cols) * CELL;
const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); cells.forEach((cv, i) => g.drawImage(cv, (i % cols) * CELL, Math.floor(i / cols) * CELL));
await fetch('/shot?name=clyde_blast_' + TAG + '.png', { method: 'POST', body: s.toDataURL('image/png') });
Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]);
return { out, sheet: `dev/shots/clyde_blast_${TAG}.png` };
