// Vee's locomotion gate (CS-238, 2026-10-19, FB-1018; the user, on the rush HQ had passed from side silhouettes: "her face is turned upwards
// ... breaking her neck ... and an arm that just constantly pointing forward like a rod ... Do you not check anything?"): the run, the
// sprint and the charged sprint (the rush), sheathed and drawn, in ordinary play. Every frame the neck's bend is measured against a real
// neck's (back 40°, forward 50°, turned 60°) and the lead arm against a locked rod (the elbow straighter than 165°, or the hand still over a
// stride); a breach fails the run. At three moments of a stride (contact, passing, flight) the body is shot close at 0.7 m from the front,
// the front 3/4, the side and the back 3/4, shaded (clay: the surface itself), then whole from the side, and from the play camera.
//   node dev/tools/run.mjs dev/scenarios/vee-gate.js [--arg only=rush,run,sprint] [--arg grips=S,R] [--arg shots=0]
//   → dev/shots/vee_gate_<grip>_<state>.png, one sheet each: a row per moment
const P = Player, V3 = THREE.Vector3, ONLY = String(ARGS.only || 'rush,run,sprint').split(','), GRIPS = String(ARGS.grips || 'S,R').split(','), SHOTS = ARGS.shots !== '0' && ARGS.shots !== 0;
const NECK = { back: 40, fwd: 50, turn: 60 }, ROD = 165;
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero('vee', true);
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC'];
const fresh = () => { place(-95, 7, 0); P.vx = P.vz = P.vy = 0; P.state = 'free'; P.walkToggle = false; Cam.yaw = Math.PI; Cam.pitch = 0.1; P.hp = P.maxHp; for (const k of KEYS) hold(k, false); __run(0.3); };
// the grip held as the eye's takes hold it (dev/tools/eye.mjs): sheathed out of a fight, drawn in one
const gripOf = { S: VG.SHEATH, R: VG.REV }, keepGrip = (g) => { const m = VeeMove.st(P); if (P.vGrip !== g) { P.vGrip = g; m.tr = null; } m.calm = g === VG.SHEATH ? 99 : 0; m.lastCut = P.time - 2; };
const step = (sec, g, fn) => { for (let i = 0, n = Math.round(sec * 60); i < n; i++) { keepGrip(g); __run(1 / 60); if (fn) fn(); } };
// ── the measures ──
const _u = new V3(), _tf = new V3(), _x = new V3(), _y = new V3(), _hu = new V3(), UP = new V3(0, 1, 0), d = (r) => r * 57.2958;
function neck() { // the head as dress.js draws it (its basis: the face ahead, the up from neck to head), against the spine
  const J = P.J; _u.subVectors(J.neck, J.hip).normalize(); _hu.subVectors(J.head, J.neck).normalize();
  const sl = J.torsoUp.dot(J.cF); _tf.copy(J.cF).multiplyScalar(J.torsoUp.y).addScaledVector(UP, -sl).normalize(); // the torso's front
  _x.crossVectors(_hu, J.faceF).normalize(); _y.crossVectors(J.faceF, _x).normalize(); // the head's up
  const pitch = d(Math.atan2(_y.dot(_tf), _y.dot(_u))), turn = d(Math.atan2(J.faceF.dot(J.cRt), Math.max(1e-3, J.faceF.dot(_tf)))); // + forward (a nod), − back
  return { pitch, turn };
}
const elbowL = () => { const J = P.J; return d(new V3().subVectors(J.shL, J.elL).angleTo(new V3().subVectors(J.haL, J.elL))); };
const fwd = (v) => (v.x - P.x) * Math.sin(P.yaw) + (v.z - P.z) * Math.cos(P.yaw);
// ── the pictures ──
const c = R.camera, CELL = 400; window.__cells = [];
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#4a4440'); gr.addColorStop(1, '#2a2624'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), sv = {};
const look = (k) => {
  if (sv.w) { R.world = sv.w; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.f; R.scene.overrideMaterial = null; R.bloom = sv.b; R.bloom.enabled = true; sv.w = null; }
  if (k === 'game') return;
  sv.w = R.world; sv.w.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); sv.f = World.fogDensity; World.fogDensity = 0; sv.b = R.bloom; sv.b.enabled = false; R.bloom = { enabled: true };
  R.bg.set('#3a3c42'); R.scene.overrideMaterial = CLAY;
};
const grab = (label, T, size) => { // a square of the frame round T, CELL px, labelled
  const gl = document.getElementById('gl'), p = R.toScreen(T.x, T.y, T.z), k = gl.width / R.w, cv = document.createElement('canvas'); cv.width = cv.height = CELL;
  const g = cv.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, CELL, CELL); g.fillStyle = '#fff'; g.font = '17px monospace'; g.fillText(label, 8, 22); window.__cells.push(cv);
};
const VIEWS = [['front', 0], ['front 3/4', -Math.PI / 4], ['side', -Math.PI / 2], ['back 3/4', -3 * Math.PI / 4]];
function shoot(tag, m) { // one moment: four close views and the whole body from the side (clay), the play camera (the game's look)
  const J = P.J, fov0 = c.fov, T = J.neck.clone().lerp(J.head, 0.3).addScaledVector(new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), 0.12), size = Math.round(R.h * 0.95);
  look('clay'); c.fov = 55; c.updateProjectionMatrix();
  for (const [nm, a] of VIEWS) { const y = P.yaw + a; c.position.set(T.x + Math.sin(y) * 0.7, T.y + 0.04, T.z + Math.cos(y) * 0.7); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); R.scene.overrideMaterial = CLAY; grab(`${tag} · ${m} · ${nm} 0.7 m`, T, size); }
  const B = new V3(P.x, P.y + 0.45, P.z).addScaledVector(new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), 0.15), y = P.yaw - Math.PI / 2; c.fov = 30; c.updateProjectionMatrix();
  c.position.set(B.x + Math.sin(y) * 4.4, B.y + 0.1, B.z + Math.cos(y) * 4.4); c.lookAt(B); c.updateMatrixWorld(); Game.draw(0); R.scene.overrideMaterial = CLAY; grab(`${tag} · ${m} · whole, side`, B, size);
  look('game'); c.fov = fov0; c.updateProjectionMatrix(); Game.draw(0); grab(`${tag} · ${m} · play camera`, new V3(P.x, P.y + 0.6, P.z), Math.round(R.h * 0.6));
}
async function sheet(name) { const n = window.__cells.length, cols = 6, s = document.createElement('canvas'); s.width = cols * CELL; s.height = Math.ceil(n / cols) * CELL; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); window.__cells.forEach((cv, i) => g.drawImage(cv, (i % cols) * CELL, Math.floor(i / cols) * CELL)); window.__cells = []; await fetch('/shot?name=' + name, { method: 'POST', body: s.toDataURL('image/png') }); }
// ── each state, each grip: get to speed as a player does, then a window of frames measured and three moments shot ──
const out = {}, fails = [];
for (const G of GRIPS) for (const S of ONLY) {
  const g = gripOf[G]; fresh(); hold('KeyW', true); step(1.3, g); // run
  if (S !== 'run') { tap('ShiftLeft'); step(1.3, g); } // the sprint
  if (S === 'rush') { hold('ShiftLeft', true); step(1.1, g); hold('ShiftLeft', false); step(0.3, g); } // the charge, released: the rush
  const r = { v: 0, pitch: [1e9, -1e9], turn: 0, elbowMin: 1e9, elbowMax: -1e9, handY: [1e9, -1e9], frames: 0 }, shot = {}, tag = `${G === 'S' ? 'sheathed' : 'drawn'} ${S}`;
  let prevUp = null, prevSgn = null;
  step(0.6, g, () => {
    const J = P.J, n = neck(), e = elbowL(), hy = J.haL.y - J.hip.y; r.frames++; r.v += Math.hypot(P.vx, P.vz);
    r.pitch[0] = Math.min(r.pitch[0], n.pitch); r.pitch[1] = Math.max(r.pitch[1], n.pitch); r.turn = Math.max(r.turn, Math.abs(n.turn));
    r.elbowMin = Math.min(r.elbowMin, e); r.elbowMax = Math.max(r.elbowMax, e); r.handY[0] = Math.min(r.handY[0], hy); r.handY[1] = Math.max(r.handY[1], hy);
    if (!SHOTS) return;
    const hR = J.ftR.y - P.y, hL = J.ftL.y - P.y, up = [hR > 0.07, hL > 0.07], sgn = Math.sign(fwd(J.ftR) - fwd(J.ftL));
    if (!shot.contact && prevUp && ((prevUp[0] && !up[0]) || (prevUp[1] && !up[1]))) { shot.contact = 1; shoot(tag, 'contact'); }
    else if (!shot.passing && shot.contact && prevSgn !== null && sgn !== prevSgn) { shot.passing = 1; shoot(tag, 'passing'); }
    else if (!shot.flight && shot.contact && up[0] && up[1]) { shot.flight = 1; shoot(tag, 'flight'); }
    prevUp = up; prevSgn = sgn;
  });
  hold('KeyW', false);
  const R2 = { v: +(r.v / r.frames).toFixed(1), neckPitch: r.pitch.map((x) => Math.round(x)), neckTurn: Math.round(r.turn), elbowL: [Math.round(r.elbowMin), Math.round(r.elbowMax)], leadHandTravel_cm: Math.round((r.handY[1] - r.handY[0]) * 100), shots: Object.keys(shot).join(',') || 'none' };
  if (r.pitch[0] < -NECK.back) fails.push(`${tag}: the neck bent back ${-Math.round(r.pitch[0])}° (a real one stops at ${NECK.back}°)`);
  if (r.pitch[1] > NECK.fwd) fails.push(`${tag}: the neck bent forward ${Math.round(r.pitch[1])}° (a real one stops at ${NECK.fwd}°)`);
  if (r.turn > NECK.turn) fails.push(`${tag}: the head turned ${Math.round(r.turn)}° (a real one stops at ${NECK.turn}°)`);
  if (G === 'R' || S === 'rush') { if (r.elbowMax > ROD) fails.push(`${tag}: the lead arm locked straight (the elbow ${Math.round(r.elbowMax)}°)`); } // (the free hand still at a run and a sprint: the user's, FB-1004, "her other hand going back and forth looks goofy"; the rush's reaching hand moves with the stride)
  // The scabbard hand is pinned by design; the free drawn hand is the one that must move (HQ-2026-11-02-001).
  if (S === 'rush' && G === 'R') { if ((r.handY[1] - r.handY[0]) < 0.02) fails.push(`${tag}: the lead hand frozen (${Math.round((r.handY[1] - r.handY[0]) * 100)} cm over a stride)`); }
  out[tag] = R2; if (SHOTS && window.__cells.length) await sheet(`vee_gate_${G}_${S}`);
}
for (const k of KEYS) hold(k, false); Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]);
if (fails.length) throw new Error('the gate failed: ' + fails.join('; ') + ' · ' + JSON.stringify(out));
return { out, limits: { neck: NECK, rodElbow: ROD }, errs: __errs.slice(0, 5) };
