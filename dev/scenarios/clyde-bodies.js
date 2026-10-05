// Clyde's bodies side by side (CS-208, 2026-10-05: "faar too muscular torso? Bizzarely small and rounded face... everything about him so
// oblong"): each option of "Clyde's body" (pause → Try options) on the model sheet's neutral card and long lens, one row each: the
// silhouette from the front, then lit from the front, 3/4 and the side, with Vee beside the first for scale. Heights and widths printed.
//   node dev/tools/run.mjs dev/scenarios/clyde-bodies.js [--arg bodies=A,B,C,D]  → dev/shots/clyde_bodies.png
const P = Player, CW = 200, CH = 360, FOV = 9, DIST = 14, out = {};
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
const bodies = String(ARGS.bodies || 'A,B,C,D').split(','), rows = [];
const shoot = (label, views) => {
  const W = R.world, FXG = R.fxGroup, bg0 = R.bg.clone(), fd0 = World.fogDensity, fov0 = R.camera.fov, cells = [], cam = R.camera;
  R.world = new THREE.Group(); R.fxGroup = new THREE.Group(); W.visible = false; FXG.visible = false; R.bg.set('#5a5a5a'); World.fogDensity = 0; P.fig.shadow.visible = false; cam.fov = FOV; cam.updateProjectionMatrix();
  const gl = document.getElementById('gl'), k = gl.width / R.w, mPerPx = 2 * DIST * Math.tan(FOV * Math.PI / 360) / gl.height, flat = new THREE.MeshBasicMaterial({ color: '#000' });
  let height = 0, shoulders = 0;
  for (const [name, a, sil] of views) {
    const yaw = P.yaw + a; cam.position.set(P.x + Math.sin(yaw) * DIST, P.y + 0.95, P.z + Math.cos(yaw) * DIST); cam.lookAt(P.x, P.y + 0.95, P.z); cam.updateMatrixWorld();
    const p = R.toScreen(P.x, P.y + 0.95, P.z), cx = p[0] * k, cy = p[1] * k, sw = 2.2 / mPerPx;
    R.scene.overrideMaterial = sil ? flat : null; Game.draw(0);
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'); g.drawImage(gl, cx - sw * CW / CH / 2, cy - sw / 2, sw * CW / CH, sw, 0, 0, CW, CH);
    if (sil) { const big = document.createElement('canvas'); big.width = big.height = Math.round(sw); const b2 = big.getContext('2d'); b2.drawImage(gl, cx - sw / 2, cy - sw / 2, sw, sw, 0, 0, big.width, big.height); const d = b2.getImageData(0, 0, big.width, big.height).data, floorY = big.height / 2 + 0.95 / mPerPx;
      let top = -1; for (let y = 0; y < big.height && top < 0; y++) for (let x = 0; x < big.width; x++) { const i = (y * big.width + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 60) { top = y; break; } } height = (floorY - top) * mPerPx;
      let wmax = 0; for (let h = 1.2; h < 1.6; h += 0.02) { const y = Math.round(floorY - h / mPerPx); let l = -1, r = -1; for (let x = 0; x < big.width; x++) { const i = (y * big.width + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 60) { if (l < 0) l = x; r = x; } } if (l >= 0) wmax = Math.max(wmax, (r - l) * mPerPx); } shoulders = wmax; }
    g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(`${label} ${name}`, 6, 16); cells.push(c);
  }
  R.scene.overrideMaterial = null; R.world = W; R.fxGroup = FXG; R.bg.copy(bg0); World.fogDensity = fd0; cam.fov = fov0; cam.updateProjectionMatrix(); P.fig.shadow.visible = true;
  return { cells, height: +height.toFixed(2), shoulders: +shoulders.toFixed(2) };
};
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
P.setHero('vee', true); place(-95, 7, 0); __run(1.2); const vee = shoot('vee', [['front', 0, true]]); out.vee = { height: vee.height, shoulders: vee.shoulders };
for (const b of bodies) {
  Variant.set('clydeBody', b); P.setHero('clyde', true); place(-95, 7, 0); __run(1.2);
  const r = shoot(`${b}`, [['front', 0, true], ['front', 0, false], ['3/4', Math.PI / 4, false], ['side', Math.PI / 2, false]]);
  const head = BUILD.clyde.headR * 2 * (1 + 0.5 * (DRESS.clyde.long || 0)); rows.push([b === bodies[0] ? vee.cells[0] : null, ...r.cells]);
  out[b] = { height: r.height, shoulders: r.shoulders, headsTall: +(r.height / head).toFixed(1) };
}
Variant.set('clydeBody', 'A');
const s = document.createElement('canvas'); s.width = 5 * CW; s.height = rows.length * CH; const g = s.getContext('2d'); g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, s.width, s.height);
rows.forEach((row, j) => row.forEach((c, i) => { if (c) g.drawImage(c, i * CW, j * CH); }));
await fetch('/shot?name=clyde_bodies.png', { method: 'POST', body: s.toDataURL('image/png') });
out.errs = __errs.slice(0, 3); return out;
