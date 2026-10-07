// The heroes' bodies as an LLM should review them (CS-194, 2026-10-05): a model sheet on a neutral card (no world, rain or fog),
// a long lens (near orthographic, so sizes compare), four views (front, 3/4, side, back), each twice: the pure silhouette (black on
// grey) and the game's own shading. Plus the silhouette in numbers: its width every 10 cm of height, per view, so a shape can be
// checked against a sketch or a previous version without a picture. The in-scene review sheets (heroes-review.js) cost ~4k
// tokens with ~20% of cells unusable; this is ~900 and found five silhouette problems they hid (docs/archive/AUDIT_2026-10-05.md §1 B).
//   node dev/tools/run.mjs dev/scenarios/model-sheet.js                       → dev/shots/model_vee.png, model_clyde.png + widths
//   --arg look=B (the outfit option)   --arg skin=A|B (the suit's tubes or its one skin)   --arg hero=vee   --arg pose=run (mid-stride)   --arg bodyOnly=1 (the body without the sword and the gun)   --arg ink=1 (old look)
const P = Player, out = {};
if (ARGS.skin) Variant.set('suitSkin', ARGS.skin); // --arg skin=A|B: the suits' tubes or one skin (2026-10-06)
if (ARGS.look) { Variant.set('veeLook', ARGS.look); Variant.set('clydeLook', ARGS.look); } // --arg look=B: the outfit option (CS-208)
// --arg skin=A|B: the suit as tubes, or one skin (2026-10-06)
if (ARGS.skin && Variant.defs.suitSkin) Variant.set('suitSkin', String(ARGS.skin));
// --arg v=veeFeet:B,veeBody:B: any Try options (2026-10-06)
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', !!ARGS.ink);
const VIEWS = [['front', 0], ['3/4', Math.PI / 4], ['side', Math.PI / 2], ['back', Math.PI]], CW = 220, CH = 380, FOV = 9, DIST = 14;
for (const hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
  P.setHero(hero, true); place(-95, 7, 0); __run(ARGS.t || 1.2);
  if (ARGS.hide) { const hid = String(ARGS.hide); for (const p of P.fig.parts || []) if (p.l && ((hid === 'arms' && p.ch && p.ch.startsWith('arm')) || (hid === 'torso' && p.k === 'torso'))) { p.l.mesh.visible = false; const u = p.l.mesh; u.onBeforeRender = () => {}; p.hidden = true; } } // --arg hide=arms|torso: what a shape comes from (debugging a silhouette)
  // (the suit's one skin has no parts to hide: its triangles that ride mostly the arms', or the torso's, rings are left out of its own
  // copy of the index; 2026-10-06, the critic: the option did nothing there)
  if (ARGS.hide && P.fig.skin) { const sk = P.fig.skin, B = sk.b, part = (v) => { const k = B.ii[v * 6]; return B.parts.findIndex((q) => k >= q.k0 && k < q.k0 + q.n); }, hid = String(ARGS.hide) === 'arms' ? [2, 3] : [0], keep = []; for (let t = 0; t < B.idx.length; t += 3) if (![0, 1, 2].every((e) => hid.includes(part(B.idx[t + e])))) keep.push(B.idx[t], B.idx[t + 1], B.idx[t + 2]); sk.geo.setIndex(keep); out.hidden = (B.idx.length - keep.length) / 3 + ' triangles of the skin'; }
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
  await fetch(`/shot?name=model_${hero}${ARGS.pose ? '_' + ARGS.pose : ''}${ARGS.bodyOnly ? '_body' : ''}`, { method: 'POST', body: s.toDataURL('image/png') });
  out[hero] = { widthsEvery10cm_fromFloor: metrics, png: `${s.width}x${s.height}`, estImageTokens: Math.round(s.width * s.height / 750) };
}
out.errs = __errs.slice(0, 3);
return out;
