// Audit (chars) prototype: Vee's body as a signed-distance field (round cones and spheres through the SAME solved joints, joined by a
// smooth minimum, Inigo Quilez style), meshed per frame with three's MarchingCubes, drawn with the same shadow material, captured
// beside the current lofted figure from the same camera, same pose, same light. Scratch only: nothing in the repo changes.
//   node run.mjs sdf.js [--arg res=56]
const { MarchingCubes } = await import('three/addons/objects/MarchingCubes.js');
const RES = ARGS.res || 56, P = Player, out = { res: RES };
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
P.setHero('vee', true); place(-95, 7, 0); __run(1.0);

// ── the whole body, as data: [kind, a, b, ra, rb]; a/b are functions of the joints (J) → a point. 14 lines for a body. ──
const V = THREE.Vector3, at = (J, k, up = 0, fw = 0, rt = 0) => new V().copy(J[k]).addScaledVector(J.torsoUp, up).addScaledVector(J.cF, fw).addScaledVector(J.cRt, rt);
const BODY = [
  ['cone', (J) => at(J, 'hip', -0.12), (J) => at(J, 'hip', 0.1), 0.15, 0.13, 'flat'], // the seat and hips (squashed front to back)
  ['cone', (J) => at(J, 'hip', 0.14), (J) => at(J, 'hip', 0.36), 0.095, 0.13, 'flat'], // the waist up into the ribs
  ['cone', (J) => at(J, 'neck', -0.16), (J) => at(J, 'neck', -0.05), 0.13, 0.11, 'flat'], // the chest and shoulders
  ['sph', (J) => at(J, 'neck', -0.2, 0.05, 0.055), null, 0.055], ['sph', (J) => at(J, 'neck', -0.2, 0.05, -0.055), null, 0.055], // bust
  ['cone', (J) => J.neck, (J) => J.head, 0.035, 0.035], ['sph', (J) => J.head, null, 0.095], // neck, head
  ['cone', (J) => J.shR, (J) => J.elR, 0.05, 0.042], ['cone', (J) => J.elR, (J) => J.haR, 0.04, 0.028], ['sph', (J) => J.haR, null, 0.036],
  ['cone', (J) => J.shL, (J) => J.elL, 0.05, 0.042], ['cone', (J) => J.elL, (J) => J.haL, 0.04, 0.028], ['sph', (J) => J.haL, null, 0.036],
  ['cone', (J) => J.hpR, (J) => J.knR, 0.1, 0.085], ['cone', (J) => J.knR, (J) => J.ftR, 0.085, 0.13], // the wide trousers: flaring to the floor
  ['cone', (J) => J.hpL, (J) => J.knL, 0.1, 0.085], ['cone', (J) => J.knL, (J) => J.ftL, 0.085, 0.13],
];
const K = 0.045; // the smooth union's blend radius (metres): how much one shape melts into the next

// IQ's round cone: sdRoundCone(p, a, b, r1, r2)
const _ba = new V(), _pa = new V();
function sdRoundCone(px, py, pz, a, b, r1, r2) {
  const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z, l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - a.x, pay = py - a.y, paz = pz - a.z, y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y, x2 = xx * xx + xy * xy + xz * xz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

const mat = makeShadow('#1c1a22', { rimK: 1.15 });
const mc = new MarchingCubes(RES, mat, false, false, 90000); mc.isolation = 0; mc.frustumCulled = false; R.actors.add(mc);
const lo = new V(), hi = new V(), ctr = new V(), half = new V(), tq = new V();
function build(J) {
  const t0 = performance.now();
  // resolve the primitives for this pose
  const prims = BODY.map(([kind, fa, fb, ra, rb, flat]) => ({ kind, a: fa(J), b: fb ? fb(J) : null, ra, rb: rb ?? ra, flat }));
  lo.set(1e9, 1e9, 1e9); hi.set(-1e9, -1e9, -1e9); for (const p of prims) for (const q of [p.a, p.b]) if (q) { lo.min(q); hi.max(q); }
  lo.subScalar(0.22); hi.addScalar(0.22); ctr.addVectors(lo, hi).multiplyScalar(0.5); half.subVectors(hi, lo).multiplyScalar(0.5);
  mc.position.copy(ctr); mc.scale.copy(half); mc.updateMatrixWorld();
  mc.reset(); const F = mc.field, n = RES, hs = n / 2, cF = J.cF, cR = J.cRt, U = J.torsoUp, H = J.hip;
  for (let z = 0; z < n; z++) { const wz = ctr.z + ((z - hs) / hs) * half.z;
    for (let y = 0; y < n; y++) { const wy = ctr.y + ((y - hs) / hs) * half.y;
      for (let x = 0; x < n; x++) { const wx = ctr.x + ((x - hs) / hs) * half.x; let d = 1e9;
        for (let i = 0; i < prims.length; i++) { const p = prims[i]; let px = wx, py = wy, pz = wz, e;
          if (p.flat) { // an elliptical section: squeeze the space front-to-back about the spine (the torso is wider than it is deep)
            const ox = px - H.x, oy = py - H.y, oz = pz - H.z, f = ox * cF.x + oy * cF.y + oz * cF.z; px -= cF.x * f * -0.55; py -= cF.y * f * -0.55; pz -= cF.z * f * -0.55; }
          if (p.kind === 'sph') { const dx = px - p.a.x, dy = py - p.a.y, dz = pz - p.a.z; e = Math.sqrt(dx * dx + dy * dy + dz * dz) - p.ra; }
          else e = sdRoundCone(px, py, pz, p.a, p.b, p.ra, p.rb);
          d = i === 0 ? e : smin(d, e, K);
        }
        F[x + y * n + z * n * n] = -d * 40; // inside positive (MarchingCubes' convention), scaled for its gradient normals
      } } }
  const t1 = performance.now(); mc.update(); const t2 = performance.now();
  return { fieldMs: t1 - t0, meshMs: t2 - t1, tris: mc.count / 3 };
}

// captures: the same moment twice, the current figure then the SDF body in its place
const cells = [];
const cell = (label, size = 460) => { const gl = document.getElementById('gl'), p = R.toScreen(P.x, P.y + 0.95, P.z), k = gl.width / R.w, c = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, 360, 360); g.fillStyle = '#fff'; g.font = '15px monospace'; g.fillText(label, 8, 20); cells.push(c); };
const sheet = (name, cols) => { const rows = Math.ceil(cells.length / cols), s = document.createElement('canvas'); s.width = cols * 360; s.height = rows * 360; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); cells.forEach((c, i) => g.drawImage(c, (i % cols) * 360, Math.floor(i / cols) * 360)); cells.length = 0; return fetch('/shot?name=' + name, { method: 'POST', body: s.toDataURL('image/png') }); };
const origUpdate = HeroFigure.prototype.update; let sdfMode = false;
P.fig.update = function (J, ent) { origUpdate.call(this, J, ent); if (sdfMode) { this.dress.visible = false; for (const m of this.prim) m.visible = false; } mc.visible = sdfMode; };
const pair = (label, camFn, size) => { // the current figure, then the SDF one, the same frame
  camFn(); sdfMode = false; Game.draw(0); cell(label + ' · now', size);
  const b = build(P.J); out.builds.push(b); sdfMode = true; Game.draw(0); cell(label + ' · SDF', size); sdfMode = false;
};
if (ARGS.fix) for (const m of inkMats) { m.vertexShader = m.vertexShader.replace('vN = normalize(mat3(modelMatrix) * normal);', 'vN = normalize((vec4(normalMatrix * normal, 0.0) * viewMatrix).xyz);'); m.needsUpdate = true; }
const playCam = () => Cam.update(1 / 60, null);
const camAt = (yawOff, dist = 3.0, h = 1.3) => () => { const a = P.yaw + yawOff, cam = R.camera; cam.position.set(P.x + Math.sin(a) * dist, P.y + h, P.z + Math.cos(a) * dist); cam.lookAt(P.x, P.y + 0.95, P.z); cam.updateMatrixWorld(); };
out.builds = [];
// idle
pair('idle front¾', camAt(0.6)); pair('idle side', camAt(Math.PI / 2)); pair('idle play', playCam, 380);
// mid-run
hold('KeyW', true); __run(0.75); pair('run side', camAt(-Math.PI / 2)); pair('run front¾', camAt(0.5)); pair('run play', playCam, 380); hold('KeyW', false);
await sheet(ARGS.fix ? 'chars_sdf_vs_loft_fixnormals' : 'chars_sdf_vs_loft', 4);
// the cost, warmed: 30 builds
const times = []; for (let i = 0; i < 30; i++) times.push(build(P.J)); times.sort((a, b) => a.fieldMs + a.meshMs - b.fieldMs - b.meshMs);
out.median = times[15]; out.prims = BODY.length; out.errs = __errs.slice(0, 3);
P.fig.update = origUpdate; R.actors.remove(mc);
return out;
