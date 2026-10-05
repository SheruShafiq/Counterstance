// Audit (chars) LLM-review prototype: a "model sheet" turnaround on a neutral card (world, rain and fog hidden), a long lens (near
// orthographic, so sizes compare), each view twice: the pure silhouette (black on mid grey) and the game's own shading; plus the
// silhouette measured as TEXT (its width every 10 cm of height, front and side) so a shape can be checked against a sketch in
// numbers. One strip per hero: dev/shots/chars_turn_<hero>.png
const P = Player, out = {};
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', !!ARGS.ink);
const VIEWS = [['front', 0], ['3/4', Math.PI / 4], ['side', Math.PI / 2], ['back', Math.PI]], CW = 220, CH = 380, FOV = 9, DIST = 14;
for (const hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
  P.setHero(hero, true); place(-95, 7, 0); __run(ARGS.t || 1.2);
  if (ARGS.pose === 'run') { hold('KeyW', true); __run(0.75); }
  const W = R.world, FXG = R.fxGroup, bg0 = R.bg.clone(), fd0 = World.fogDensity, fov0 = R.camera.fov;
  R.world = new THREE.Group(); R.fxGroup = new THREE.Group(); W.visible = false; FXG.visible = false; R.bg.set('#5a5a5a'); World.fogDensity = 0; P.fig.shadow.visible = false;
  const cam = R.camera; cam.fov = FOV; cam.updateProjectionMatrix();
  const flat = new THREE.MeshBasicMaterial({ color: '#000' }), cells = [], metrics = {};
  const gl = document.getElementById('gl'), k = gl.width / R.w, mPerPx = 2 * DIST * Math.tan(FOV * Math.PI / 360) / gl.height; // metres per canvas pixel at the hero
  for (const [name, a] of VIEWS) {
    const yaw = P.yaw + a; cam.position.set(P.x + Math.sin(yaw) * DIST, P.y + 0.95, P.z + Math.cos(yaw) * DIST); cam.lookAt(P.x, P.y + 0.95, P.z); cam.updateMatrixWorld();
    const p = R.toScreen(P.x, P.y + 0.95, P.z), cx = p[0] * k, cy = p[1] * k, sw = 2.2 / mPerPx; // a 2.2 m tall window round the hero
    for (const pass of ['silhouette', 'shaded']) {
      R.scene.overrideMaterial = pass === 'silhouette' ? flat : null;
      if (ARGS.bodyOnly && pass === 'silhouette') { const orig = Player.render; Player.render = function () { orig.call(this); for (const ch of R.actors.children) if (ch !== this.fig.group) ch.visible = false; for (const ch of this.fig.group.children) ch.visible = ch === this.fig.dress; }; Game.draw(0); delete Player.render; Player.render = orig; for (const ch of R.actors.children) ch.visible = true; for (const ch of P.fig.group.children) ch.visible = true; Player.render(); }
      else Game.draw(0);
      const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d');
      g.drawImage(gl, cx - sw * CW / CH / 2, cy - sw / 2, sw * CW / CH, sw, 0, 0, CW, CH);
      if (pass === 'silhouette') { // measure: the silhouette's width every 10 cm, from the floor up (metres)
        const big = document.createElement('canvas'); big.width = Math.round(sw); big.height = Math.round(sw); const bg2 = big.getContext('2d'); bg2.drawImage(gl, cx - sw / 2, cy - sw / 2, sw, sw, 0, 0, big.width, big.height);
        const d = bg2.getImageData(0, 0, big.width, big.height).data, rowsM = [], floorY = big.height / 2 + 0.95 / mPerPx;
        for (let hgt = 0.05; hgt < 2.0; hgt += 0.1) { const y = Math.round(floorY - hgt / mPerPx); if (y < 0 || y >= big.height) continue; let l = -1, r = -1; for (let x = 0; x < big.width; x++) { const i = (y * big.width + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 60) { if (l < 0) l = x; r = x; } } rowsM.push(l < 0 ? 0 : +((r - l + 1) * mPerPx).toFixed(2)); }
        metrics[name] = rowsM;
        // height: top-most dark pixel
        let top = -1; for (let y = 0; y < big.height && top < 0; y++) for (let x = 0; x < big.width; x++) { const i = (y * big.width + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 60) { top = y; break; } }
        metrics[name + '_height'] = +((floorY - top) * mPerPx).toFixed(2);
      }
      g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(`${hero} ${name}${pass === 'silhouette' ? '' : ' lit'}`, 6, 16);
      cells.push(c);
    }
  }
  R.scene.overrideMaterial = null; R.world = W; R.fxGroup = FXG; R.bg.copy(bg0); World.fogDensity = fd0; cam.fov = fov0; cam.updateProjectionMatrix(); P.fig.shadow.visible = true; hold('KeyW', false);
  const s = document.createElement('canvas'); s.width = cells.length * CW; s.height = CH; const g = s.getContext('2d'); cells.forEach((c, i) => g.drawImage(c, i * CW, 0));
  await fetch(`/shot?name=chars_turn_${hero}${ARGS.pose ? '_' + ARGS.pose : ''}${ARGS.bodyOnly ? '_body' : ''}`, { method: 'POST', body: s.toDataURL('image/png') });
  out[hero] = { widthsEvery10cm_fromFloor: metrics, png: `${s.width}x${s.height}`, estImageTokens: Math.round(s.width * s.height / 750) };
}
out.errs = __errs.slice(0, 3);
return out;
