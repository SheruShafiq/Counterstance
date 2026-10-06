// Where the one skin folds (2026-10-06, the one-skin pass): the suited hero held in poses that work the junctions (the skin-poses set
// and the contact frames of every attack), and in each the triangles counted that turned inside out (the surface folded over itself:
// a flap the rim lights up) and that stretched past 4x their area (a smeared patch), with where they are (the nearest joint). A
// number to compare bind poses, blend widths or weights by, where pictures only show the worst pose you happened to look at. (Held
// poses, the flip off: for the skin in motion, somersaults and the Counter's lean included, dev/scenarios/skin-motion.js)
//   node dev/tools/run.mjs dev/scenarios/skin-folds.js [--arg hero=clyde|vee] [--arg poses=...] [--arg clips=0 (leave out the attacks)]
//   [--arg shot=1]: a picture per pose (front, 3/4, side, back), the folded triangles red where they can be seen (the body hides the
//   rest) → dev/shots/folds_<hero>.png
const HERO = ARGS.hero || 'clyde', P = Player, out = { hero: HERO, poses: {} };
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
Variant.set('veeLook', 'B'); Variant.set('clydeLook', 'B'); Variant.set('suitSkin', 'B');
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(0.4);
const b = P.build, L = b.ua + b.fa;
const POSES = {
  stand: { hy: 0, lean: 2, rR: b.sw + 0.06, aR: 86, yR: -L * 1.02 - 0.05, rL: b.sw + 0.06, aL: -86, yL: -L * 1.02 - 0.05, fRx: 0.12, fRz: 0, fLx: -0.12, fLz: 0 },
  tpose: { rR: b.sw + L, aR: 90, yR: -0.05, rL: b.sw + L, aL: -90, yL: -0.05, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  up: { rR: b.sw * 0.7, aR: 90, yR: L * 0.92, rL: b.sw * 0.7, aL: -90, yL: L * 0.92, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  overhead: { rR: L * 0.75, aR: 10, yR: L * 0.62, rL: L * 0.75, aL: -10, yL: L * 0.62, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  fwd: { rR: L * 0.95, aR: 12, yR: -0.08, rL: L * 0.95, aL: -12, yL: -0.08, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  across: { rR: 0.32, aR: -40, yR: -0.12, rL: L * 0.7, aL: -150, yL: -0.3, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  behind: { rR: L * 0.8, aR: 160, yR: -0.25, rL: L * 0.8, aL: -160, yL: -0.25, fRx: 0.14, fLx: -0.14, fRz: 0, fLz: 0 },
  twist: { cYaw: 60, yaw: -20, lean: 15, rR: 0.5, aR: -30, yR: 0.1, rL: 0.45, aL: -100, yL: -0.2, fRx: 0.2, fLx: -0.2, fRz: 0.15, fLz: -0.15 },
  look: { hdY: 70, hdP: 30, cYaw: 25, rR: b.sw + 0.06, aR: 86, yR: -L * 1.02 - 0.05, rL: b.sw + 0.06, aL: -86, yL: -L * 1.02 - 0.05, fRx: 0.12, fRz: 0, fLx: -0.12, fLz: 0 },
  squat: { hy: -0.42, lean: 18, rR: 0.42, aR: 20, yR: -0.42, rL: 0.42, aL: -20, yL: -0.42, fRx: 0.24, fLx: -0.24, fRz: 0.1, fLz: 0.1 },
  kick: { hy: 0.02, lean: -8, rR: 0.4, aR: 60, yR: -0.3, rL: 0.4, aL: -60, yL: -0.3, fRx: 0.12, fRz: 0.78, fRy: 0.78, fLx: -0.12, fLz: -0.05 },
  split: { hy: -0.32, lean: 4, rR: 0.38, aR: 50, yR: -0.45, rL: 0.38, aL: -50, yL: -0.45, fRx: 0.62, fLx: -0.62, fRz: 0, fLz: 0 },
  stride: { hy: -0.03, lean: 12, rR: 0.36, aR: 20, yR: -0.5, rL: 0.4, aL: -130, yL: -0.55, fRx: 0.1, fRz: 0.55, fRy: 0.12, fLx: -0.1, fLz: -0.45, fLy: 0.2 },
};
const want = ARGS.poses ? String(ARGS.poses).split(',') : Object.keys(POSES), list = want.filter((k) => POSES[k]).map((k) => [k, PD(POSES[k])]);
list.push(['stance', copyPose(A.STANCE)]);
if (ARGS.clips !== 0) for (const k of Object.keys(A)) { const c = A[k]; if (!c || !c.keys || !c.dur) continue; const t = strikeT(c); if (t === null) continue; const p = basePose(); Animator.evalClip(c, t, copyPose(A.STANCE), p); list.push(['clip ' + k, p]); }
let hold = null; const solve0 = solveRig; solveRig = (ent, J) => { if (ent === P && hold) copyPose(hold, ent.anim.pose); return solve0(ent, J); };
const sk = P.fig.skin; if (!sk) return { err: 'no skin (suitSkin B, outfit B)' };
const B = sk.b, I = B.idx, p0 = B.p0, J = P.J, near = (x, y, z) => { let best = '', bd = 9; for (const k of ['shR', 'shL', 'hpR', 'hpL', 'neck', 'elR', 'elL', 'knR', 'knL']) { const q = J[k], d = (x - q.x) ** 2 + (y - q.y) ** 2 + (z - q.z) ** 2; if (d < bd) { bd = d; best = k; } } return best; };
let tot = 0, totS = 0, seenT = 0, rigid = 0; const seen = {}, cells = [], red = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ff2020', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), redPos = new Float32Array(I.length * 3); red.geometry.setAttribute('position', new THREE.BufferAttribute(redPos, 3)); red.frustumCulled = false;
for (const [name, pose] of list) {
  hold = pose; hold.flip = 0; __run(0.1); P.fig.update(P.J, P);
  const pos = sk.pos, M = sk.M, where = {}; let inv = 0, str = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], c = I[t + 1], e = I[t + 2], A3 = a * 3, C3 = c * 3, E3 = e * 3;
    // the bind triangle's normal, turned by its first corner's ring (the way it was carried), against the posed triangle's
    const bx = (p0[C3 + 1] - p0[A3 + 1]) * (p0[E3 + 2] - p0[A3 + 2]) - (p0[C3 + 2] - p0[A3 + 2]) * (p0[E3 + 1] - p0[A3 + 1]), by = (p0[C3 + 2] - p0[A3 + 2]) * (p0[E3] - p0[A3]) - (p0[C3] - p0[A3]) * (p0[E3 + 2] - p0[A3 + 2]), bz = (p0[C3] - p0[A3]) * (p0[E3 + 1] - p0[A3 + 1]) - (p0[C3 + 1] - p0[A3 + 1]) * (p0[E3] - p0[A3]);
    const o = B.ii[a * 6] * 12, ex = M[o] * bx + M[o + 1] * by + M[o + 2] * bz, ey = M[o + 3] * bx + M[o + 4] * by + M[o + 5] * bz, ez = M[o + 6] * bx + M[o + 7] * by + M[o + 8] * bz;
    const px = (pos[C3 + 1] - pos[A3 + 1]) * (pos[E3 + 2] - pos[A3 + 2]) - (pos[C3 + 2] - pos[A3 + 2]) * (pos[E3 + 1] - pos[A3 + 1]), py = (pos[C3 + 2] - pos[A3 + 2]) * (pos[E3] - pos[A3]) - (pos[C3] - pos[A3]) * (pos[E3 + 2] - pos[A3 + 2]), pz = (pos[C3] - pos[A3]) * (pos[E3 + 1] - pos[A3 + 1]) - (pos[C3 + 1] - pos[A3 + 1]) * (pos[E3] - pos[A3]);
    const ab = Math.hypot(bx, by, bz), ap = Math.hypot(px, py, pz), flip = px * ex + py * ey + pz * ez < -0.2 * ab * ap, big = ap > 4 * ab;
    if (flip && ARGS.shot) { for (const [q, w] of [[A3, 0], [C3, 3], [E3, 6]]) { redPos[inv * 9 + w] = pos[q]; redPos[inv * 9 + w + 1] = pos[q + 1]; redPos[inv * 9 + w + 2] = pos[q + 2]; } }
    // (all three corners ride one ring each: the tubes' quads fold there just the same)
    if (flip && B.cnt[a] === 1 && B.cnt[c] === 1 && B.cnt[e] === 1) rigid++;
    if (flip || big) { const k = near((pos[A3] + pos[C3] + pos[E3]) / 3, (pos[A3 + 1] + pos[C3 + 1] + pos[E3 + 1]) / 3, (pos[A3 + 2] + pos[C3 + 2] + pos[E3 + 2]) / 3); where[k] = (where[k] || 0) + 1; if (flip) inv++; else str++; }
  }
  tot += inv; totS += str; if (inv || str) out.poses[name] = `${inv} folded, ${str} stretched · ${Object.entries(where).map(([k, v]) => `${k} ${v}`).join(', ')}`;
  if (ARGS.shot) { // the hero lit dark on a card, the folds red over it (hidden ones stay hidden)
    red.geometry.setDrawRange(0, inv * 3); red.geometry.attributes.position.needsUpdate = true; P.fig.dress.parent.add(red);
    const W = R.world, FXG = R.fxGroup, cam = R.camera, fov0 = cam.fov; R.world = new THREE.Group(); R.fxGroup = new THREE.Group(); W.visible = false; FXG.visible = false; World.fogDensity = 0; cam.fov = 9; cam.updateProjectionMatrix();
    for (const a of [0, Math.PI / 4, Math.PI / 2, Math.PI]) {
      const yaw = P.yaw + a, cy = P.y + 1.0; cam.position.set(P.x + Math.sin(yaw) * 14, cy, P.z + Math.cos(yaw) * 14); cam.lookAt(P.x, cy, P.z); cam.updateMatrixWorld();
      const orig = P.render; P.render = function () { orig.call(this); P.fig.dress.parent.add(red); for (const ch of R.actors.children) if (ch !== this.fig.group) ch.visible = false; for (const w of this.fig.weaponParts || []) w.g.visible = false; }; Game.draw(0); P.render = orig;
      const gl = document.getElementById('gl'), mPerPx = 2 * 14 * Math.tan(9 * Math.PI / 360) / gl.height, k2 = gl.width / R.w, c0 = R.toScreen(P.x, cy, P.z), win = 2.1 / mPerPx, c = document.createElement('canvas'); c.width = 220; c.height = 220;
      const g = c.getContext('2d'); g.drawImage(gl, c0[0] * k2 - win / 2, c0[1] * k2 - win / 2, win, win, 0, 0, 220, 220);
      // (how much of a fold shows: its red pixels)
      { const d = g.getImageData(0, 0, 220, 220).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] < 90 && d[i + 2] < 90) n++; seen[name] = (seen[name] || 0) + n; seenT += n; }
      g.fillStyle = '#fff'; g.font = '11px monospace'; g.fillText(`${name} ${inv}`, 4, 12); cells.push(c);
      for (const ch of R.actors.children) ch.visible = true;
    }
    R.world = W; R.fxGroup = FXG; W.visible = true; FXG.visible = true; cam.fov = fov0; cam.updateProjectionMatrix(); red.parent && red.parent.remove(red);
  }
}
if (cells.length) { const S = document.createElement('canvas'), cols = 8; S.width = cols * 220; S.height = Math.ceil(cells.length / cols) * 220; const g = S.getContext('2d'); cells.forEach((c, i) => g.drawImage(c, (i % cols) * 220, Math.floor(i / cols) * 220)); await fetch(`/shot?name=folds_${HERO}.png`, { method: 'POST', body: S.toDataURL('image/png') }); out.png = `dev/shots/folds_${HERO}.png`; }
solveRig = solve0; hold = null;
out.total = `${tot} folded (${rigid} of them on rings that move rigidly, as the tubes' do), ${totS} stretched, over ${list.length} poses (${I.length / 3} triangles each)`; if (ARGS.shot) { out.seen = seenT; out.seenBy = seen; } out.errs = __errs.slice(0, 3);
return out;
