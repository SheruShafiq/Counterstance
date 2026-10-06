// A suited body's surface under strain (2026-10-06, the one-skin pass): the hero held in poses that work the junctions (arms out, up,
// forward and across; a squat, a kick, a split; the sword stance and frames of real cuts) and seen on a neutral card from four sides,
// shaded three ways: by its normals (a seam or a fold shows as a jump in colour), by its facets (the triangles as they really lie:
// steps, creases, pinches) and lit as in the game. The rig solves each pose as it always does (nothing here changes the motion).
//   node dev/tools/run.mjs dev/scenarios/skin-poses.js [--arg hero=clyde|vee] [--arg skin=A|B] [--arg poses=stand,tpose,...]
//     [--arg views=front,34,side,back] [--arg shade=normals,facets,lit] [--arg win=1.0 (metres of height in a cell)] [--arg at=1.25
//     (the window's centre, metres up)] [--arg name=...]                                     → dev/shots/skin_<hero>_<skin>[_name].png
const HERO = ARGS.hero || 'clyde', SKIN_ = String(ARGS.skin || 'B'), P = Player, out = {};
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
Variant.set('veeLook', 'B'); Variant.set('clydeLook', 'B'); if (Variant.defs.suitSkin) Variant.set('suitSkin', SKIN_);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(0.6);
const b = P.build, L = b.ua + b.fa, d = (x) => x * Math.PI / 180;
// the poses: [name, channels (PD: degrees for angles)] or [name, clip, time]
const POSES = {
  stand: { hy: 0, lean: 2, rR: b.sw + 0.06, aR: 86, yR: -L * 1.02 - 0.05, rL: b.sw + 0.06, aL: -86, yL: -L * 1.02 - 0.05, bP: -80, fRx: 0.12, fRz: 0, fLx: -0.12, fLz: 0 },
  tpose: { rR: b.sw + L, aR: 90, yR: -0.05, rL: b.sw + L, aL: -90, yL: -0.05, bP: -80, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  up: { rR: b.sw * 0.7, aR: 90, yR: L * 0.92, rL: b.sw * 0.7, aL: -90, yL: L * 0.92, bP: 80, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  fwd: { rR: L * 0.95, aR: 12, yR: -0.08, rL: L * 0.95, aL: -12, yL: -0.08, bP: 0, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  across: { rR: 0.32, aR: -40, yR: -0.12, rL: L * 0.7, aL: -150, yL: -0.3, bP: 0, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  squat: { hy: -0.42, lean: 18, rR: 0.42, aR: 20, yR: -0.42, rL: 0.42, aL: -20, yL: -0.42, bP: -30, fRx: 0.24, fLx: -0.24, fRz: 0.1, fLz: 0.1 },
  kick: { hy: 0.02, lean: -8, rR: 0.4, aR: 60, yR: -0.3, rL: 0.4, aL: -60, yL: -0.3, bP: -30, fRx: 0.12, fRz: 0.78, fRy: 0.78, fLx: -0.12, fLz: -0.05 },
  split: { hy: -0.32, lean: 4, rR: 0.38, aR: 50, yR: -0.45, rL: 0.38, aL: -50, yL: -0.45, bP: -40, fRx: 0.62, fLx: -0.62, fRz: 0, fLz: 0 },
  // the pose the one skin is made in (SKIN, dress.js): every vertex where it was built, nothing moved
  // (the arms' bind is [from straight down, from straight ahead toward the side] since the critic's round, as buildSkin reads it)
  bind: (() => { const D = (typeof SKIN !== 'undefined' && SKIN[HERO]) || { arms: [45, 90], legs: 12 }, A2 = Array.isArray(D.arms) ? D.arms : [D.arms, 90], La = L * 0.995, ae = d(A2[0]), az = d(A2[1]), fw = La * Math.sin(ae) * Math.cos(az), sd = b.sw + La * Math.sin(ae) * Math.sin(az), fx = 0.1 + (b.hipH - 0.04) * Math.tan(d(D.legs)), aD = Math.atan2(sd, fw) * 180 / Math.PI; return { rR: Math.hypot(fw, sd), aR: aD, yR: -0.05 - La * Math.cos(ae), rL: Math.hypot(fw, sd), aL: -aD, yL: -0.05 - La * Math.cos(ae), bP: 0, fRx: fx, fLx: -fx, fRz: 0, fLz: 0, fRy: 0, fLy: 0 }; })(),
  look: { hdY: 70, hdP: 30, cYaw: 25, rR: b.sw + 0.06, aR: 86, yR: -L * 1.02 - 0.05, rL: b.sw + 0.06, aL: -86, yL: -L * 1.02 - 0.05, bP: -80, fRx: 0.12, fRz: 0, fLx: -0.12, fLz: 0 },
  overhead: { rR: L * 0.75, aR: 10, yR: L * 0.62, rL: L * 0.75, aL: -10, yL: L * 0.62, bP: 60, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  behind: { rR: L * 0.8, aR: 160, yR: -0.25, rL: L * 0.8, aL: -160, yL: -0.25, bP: -20, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  twist: { cYaw: 60, yaw: -20, lean: 15, rR: 0.5, aR: -30, yR: 0.1, rL: 0.45, aL: -100, yL: -0.2, bP: 30, fRx: 0.2, fLx: -0.2, fRz: 0.15, fLz: -0.15 },
  stride: { hy: -0.03, lean: 12, rR: 0.36, aR: 20, yR: -0.5, rL: 0.4, aL: -130, yL: -0.55, bP: -40, fRx: 0.1, fRz: 0.55, fRy: 0.12, fLx: -0.1, fLz: -0.45, fLy: 0.2 },
};
const clipPose = (name, t) => { const c = A[name]; if (!c) return null; const p = basePose(); Animator.evalClip(c, t ?? (strikeT(c) ?? c.dur * 0.5), copyPose(A.STANCE), p); return p; };
const want = String(ARGS.poses || 'stand,tpose,up,fwd,across,squat,kick,split,stance,slash3').split(',');
const VIEWS = { front: 0, 34: Math.PI / 4, side: Math.PI / 2, back: Math.PI, '-34': -Math.PI / 4, b34: Math.PI * 0.75, under: -Math.PI / 2, top: 'top', bottom: 'bottom' }, views = String(ARGS.views || 'front,34,side,back').split(',');
const shades = String(ARGS.shade || 'normals,facets,lit').split(','), WIN = ARGS.win || 1.0, AT = ARGS.at ?? 1.25, CELL = 300, FOV = 9, DIST = 14;
const mats = { normals: new THREE.MeshNormalMaterial(), facets: new THREE.MeshNormalMaterial({ flatShading: true }), wire: new THREE.MeshBasicMaterial({ color: '#e8e8e8', wireframe: true }) };
let hold = null; const solve0 = solveRig; solveRig = (ent, J) => { if (ent === P && hold) { copyPose(hold, ent.anim.pose); } return solve0(ent, J); };
const W = R.world, FXG = R.fxGroup, bg0 = R.bg.clone(), fd0 = World.fogDensity, fov0 = R.camera.fov, cells = [];
for (const name of want) {
  hold = POSES[name] ? PD(POSES[name]) : name === 'stance' ? copyPose(A.STANCE) : clipPose(name.split('@')[0], name.includes('@') ? +name.split('@')[1] : undefined);
  if (!hold) continue; hold.flip = 0; __run(0.25);
  R.world = new THREE.Group(); R.fxGroup = new THREE.Group(); W.visible = false; FXG.visible = false; R.bg.set('#5a5a5a'); World.fogDensity = 0; P.fig.shadow.visible = false;
  const cam = R.camera; cam.fov = FOV; cam.updateProjectionMatrix();
  for (const v of views) {
    const a = VIEWS[v]; if (a === undefined) continue;
    // (--arg on=shR: the window on a joint instead, e.g. the right shoulder, hpR the hip, hip the pelvis)
    const tg = ARGS.on && P.J[ARGS.on] ? P.J[ARGS.on] : new THREE.Vector3(P.x, P.y + AT, P.z);
    if (a === 'top' || a === 'bottom') { cam.position.set(tg.x + 0.01, tg.y + (a === 'top' ? DIST : -DIST), tg.z + 0.01); cam.lookAt(tg.x, tg.y, tg.z); } else { const yaw = P.yaw + a; cam.position.set(tg.x + Math.sin(yaw) * DIST, tg.y, tg.z + Math.cos(yaw) * DIST); cam.lookAt(tg.x, tg.y, tg.z); }
    cam.updateMatrixWorld();
    for (const sh of shades) {
      R.scene.overrideMaterial = mats[sh] || null;
      const orig = P.render; P.render = function () { orig.call(this); for (const ch of R.actors.children) if (ch !== this.fig.group) ch.visible = false; for (const k of ['gun', 'sword', 'scab', 'blade']) if (this.fig[k]) this.fig[k].visible = false; for (const k in this.fig.guns || {}) this.fig.guns[k].visible = false; for (const w of this.fig.weaponParts || []) w.g.visible = false; };
      Game.draw(0); P.render = orig;
      const gl = document.getElementById('gl'), mPerPx = 2 * DIST * Math.tan(FOV * Math.PI / 360) / gl.height, k = gl.width / R.w, c0 = R.toScreen(tg.x, tg.y, tg.z), win = WIN / mPerPx;
      const c = document.createElement('canvas'); c.width = CELL; c.height = CELL; const g = c.getContext('2d'); g.drawImage(gl, c0[0] * k - win / 2, c0[1] * k - win / 2, win, win, 0, 0, CELL, CELL);
      g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(`${name} ${v} ${sh}`, 5, 14); cells.push(c);
    }
    for (const ch of R.actors.children) ch.visible = true;
  }
  R.scene.overrideMaterial = null; R.world = W; R.fxGroup = FXG; W.visible = true; FXG.visible = true; R.bg.copy(bg0); World.fogDensity = fd0; cam.fov = fov0; cam.updateProjectionMatrix(); P.fig.shadow.visible = true;
}
solveRig = solve0; hold = null;
const cols = views.length * shades.length, rows = Math.ceil(cells.length / cols), S = document.createElement('canvas'); S.width = cols * CELL; S.height = rows * CELL; const g = S.getContext('2d');
cells.forEach((c, i) => g.drawImage(c, (i % cols) * CELL, Math.floor(i / cols) * CELL));
const file = `skin_${HERO}_${SKIN_}${ARGS.name ? '_' + ARGS.name : ''}`;
await fetch(`/shot?name=${file}.png`, { method: 'POST', body: S.toDataURL('image/png') });
out.png = `dev/shots/${file}.png`; out.size = `${S.width}x${S.height}`; out.errs = __errs.slice(0, 3);
return out;
