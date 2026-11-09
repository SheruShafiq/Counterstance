// The neck under the pencil (CS-191, HQ 2026-11-09): townsfolk in clay or silhouette (--arg sil=1), rest / clasp / look-down / hunch, side, behind-above, front; and how far the neck reaches into the head. node dev/tools/run.mjs dev/scenarios/cast-neck.js --arg tag=after [--arg who=clyde.dad,vee.mom]
return (async () => {
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
const P = Player; if (P.fig) P.fig.setVisible(false);
const who = String(ARGS.who || 'clyde.dad,clyde.granpa,vee.dad,vee.mom').split(',');
const POSES = { rest: PD({ rR: 0.24, aR: 80, yR: -0.52, rL: 0.24, aL: -80, yL: -0.52 }),
  clasp: PD({ hy: -0.06, lean: 16, hdP: 18, rR: 0.2, aR: 10, yR: -0.16, eR: -20, rL: 0.2, aL: -10, yL: -0.16, eL: 20, fRx: 0.15, fRz: 0.12, fLx: -0.13, fLz: -0.06 }),
  down: PD({ hy: -0.02, lean: 6, hdP: 40, rR: 0.24, aR: 80, yR: -0.52, rL: 0.24, aL: -80, yL: -0.52 }),
  hunch: PD({ hy: -0.08, lean: 30, hdP: 30, rR: 0.3, aR: 0, yR: 0.0, rL: 0.3, aL: 0, yL: 0.0 }) };
const mc = document.createElement('canvas'); mc.width = mc.height = 256; const mg = mc.getContext('2d'), grad = mg.createRadialGradient(90, 76, 8, 128, 128, 132); for (const [p, c] of [[0,'#fff6eb'],[0.45,'#b8afa6'],[0.85,'#514b46'],[1,'#272524']]) grad.addColorStop(p,c); mg.fillStyle = grad; mg.fillRect(0,0,256,256);
const sil = ARGS.sil == 1, mat = sil ? new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }) : new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const scene = new THREE.Scene(); scene.background = new THREE.Color(sil ? '#ffffff' : '#33373e'); scene.overrideMaterial = mat;
const gl = document.getElementById('gl'), old = R.renderer.getSize(new THREE.Vector2()), CW = 220, CH = 300, cells = [], meas = {};
const views = [['side', 1.5708, 0.0], ['back-up', 2.6, 0.55], ['front', 0, 0.1]];
for (const w of who) {
  const e = w.includes('.') ? new Extra(w, { x: 0, z: 0, yaw: 0 }) : null; let ent = e, fig;
  if (!e) { ent = new Extra(w === 'vee' || w === 'clyde' ? 'clyde.dad' : w, { x: 0, z: 0, yaw: 0 }); }
  for (const [pn, pose] of Object.entries(POSES)) {
    ent.hold(pose); for (let i = 0; i < 20; i++) ent.update(1 / 60); fig = ent.fig; scene.add(fig.group); scene.updateMatrixWorld(true);
    // the gap: the head's lowest point toward the torso against the neck's highest skinned vertex, along the neck's axis
    const m = fig.body, J = ent.J, ax = new THREE.Vector3().subVectors(J.head, J.neck).normalize(), v = new THREE.Vector3(), si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
    let headMin = 1e9, neckMax = -1e9, nNeck = 0;
    for (let i = 0; i < si.count; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); const d = v.clone().sub(J.neck).dot(ax), lat = v.clone().sub(J.neck).addScaledVector(ax, -d).length();
      let wh = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === 1) wh += sw.getComponent(i, c);
      if (wh > 0.999 && lat < 0.07) headMin = Math.min(headMin, d); if (wh > 0.01 && wh < 0.999 && lat < 0.09) { neckMax = Math.max(neckMax, d); nNeck++; } }
    meas[w + ':' + pn] = { headMin: +headMin.toFixed(3), neckTop: +neckMax.toFixed(3), nNeck, boneLen: +J.head.distanceTo(J.neck).toFixed(3) };
    const cy = (J.head.y + J.hip.y) / 2, Hh = 2.0, cam = new THREE.OrthographicCamera(-Hh * CW / CH / 2, Hh * CW / CH / 2, Hh / 2, -Hh / 2, 0.01, 100);
    R.renderer.setSize(CW, CH, false);
    for (const [vn, a, el] of views) { cam.position.set(Math.sin(a) * 10 * Math.cos(el), cy + 10 * Math.sin(el), Math.cos(a) * 10 * Math.cos(el)); cam.lookAt(0, cy + 0.15, 0); cam.updateMatrixWorld(); R.renderer.setRenderTarget(null); R.renderer.render(scene, cam);
      const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g = cv.getContext('2d'); g.drawImage(gl, 0, 0, CW, CH); g.fillStyle = sil ? '#c00' : '#fff'; g.font = '12px monospace'; g.fillText(`${w} ${pn} ${vn}`, 6, 14); cells.push(cv); }
    scene.remove(fig.group);
  }
  ent.dispose();
}
R.renderer.setSize(old.x, old.y, false);
const cols = 12, sheet = document.createElement('canvas'); sheet.width = CW * cols; sheet.height = CH * Math.ceil(cells.length / cols); const g = sheet.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, sheet.width, sheet.height); cells.forEach((c, i) => g.drawImage(c, (i % cols) * CW, Math.floor(i / cols) * CH));
const name = 'neck_' + (ARGS.tag || 'now') + (sil ? '_sil' : ''); await fetch('/shot?name=' + name, { method: 'POST', body: sheet.toDataURL('image/png') });
return { name, meas, errs: __errs.slice(0, 3) };
})();
