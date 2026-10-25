// (FB-1042, 2026-10-25: also measures the stride, both feet's trails in her body frame, for the restore of the first pass's sprint)
// One stride of Vee's max-speed sprint, her charged sprint (the rush) or her wall run, from the side (clay) and the play camera, 8 frames
// evenly over one cycle (right footfall to right footfall), for the archaeology of FB-1033. Written to run in every snapshot since 10-10.
//   --arg move=sprint|rush|wall --arg grip=S|R --arg v=veeMotion:on,veeSprint:skim --arg name=tag
const P = Player, V3 = THREE.Vector3, MOVE = ARGS.move || 'sprint', G = ARGS.grip || 'R', TAG = ARGS.name || 'x', CELL = 360;
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); try { Variant.set(k, val); } catch (e) {} }
try { Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); } catch (e) {}
const VGs = typeof VG !== 'undefined' ? VG : { SHEATH: 1, REV: 2 }, g = G === 'S' ? VGs.SHEATH : VGs.REV;
const keepGrip = () => { try { if (typeof VeeMove === 'undefined' || !VeeMove.st) return; const m = VeeMove.st(P); if (P.vGrip !== g) { P.vGrip = g; m.tr = null; } m.calm = g === VGs.SHEATH ? 99 : 0; m.lastCut = P.time - 2; } catch (e) {} };
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC'];
const step = (sec, fn) => { for (let i = 0, n = Math.round(sec * 60); i < n; i++) { keepGrip(); if (fn) fn(); __run(1 / 60); } };
const info = { move: MOVE, grip: G };
let wallMv = null;
if (MOVE === 'wall') {
  Campaign.start(null, 'approach'); P.setHero('vee', true); __run(0.3);
  Object.assign(P, { x: 16.51, y: 1.2, z: 80, vx: 2, vy: 0, vz: -12, onGround: false, state: 'free', jumpCut: true, wallCD: 0 });
  P.move(1 / 120); info.caught = P.tryWallRun([0.15, -1]); wallMv = [0.15, -1];
} else {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); P.vx = P.vz = P.vy = 0; P.state = 'free'; P.walkToggle = false; Cam.yaw = Math.PI; Cam.pitch = 0.1; for (const k of KEYS) hold(k, false); __run(0.3);
  hold('KeyW', true); step(1.3); tap('ShiftLeft'); step(MOVE === 'sprint' ? 1.6 : 1.3);
  if (MOVE === 'rush') { hold('ShiftLeft', true); step(1.1); hold('ShiftLeft', false); step(0.15); }
}
// the wall run steps itself (as checks.js's townImpact does), the rest is ordinary play
const adv = () => { keepGrip(); if (wallMv && P.state === 'wallrun') { P.stateT += 1 / 60; P.stateWallRun(1 / 60, wallMv); if (P.anim && P.updateAnim) try { P.updateAnim(1 / 60); } catch (e) {} } __run(1 / 60); };
// one cycle: the right foot's touchdowns, by its height against its own lowest
const hR = () => P.J.ftR.y - P.y; let lo = 1e9, hi = -1e9; const H = [];
for (let i = 0, n = wallMv ? 4 : 18; i < n; i++) { adv(); // (the wall run: 4, so the stride is on the wall; at 18 the 2026-10-24 sheet's row ran past the run's end, ~50 frames, into her landing)
  const h = hR(); H.push(h); lo = Math.min(lo, h); hi = Math.max(hi, h); }
const thr = lo + Math.max(0.02, (hi - lo) * 0.3);
let up = hR() > thr, f = 0, c1 = -1, c2 = -1;
while (f < 90 && c2 < 0) { adv(); f++; const u = hR() > thr; if (up && !u) { if (c1 < 0) c1 = f; else c2 = f; } up = u; }
const N = c2 > 0 ? c2 - c1 : 12; info.cycleFrames = N; info.cycleFound = c2 > 0; info.v = +Math.hypot(P.vx, P.vz).toFixed(1); info.state = P.state;
// the pictures: clay from her right side at one scale, then the game's own camera
const c = R.camera, mc = document.createElement('canvas'); mc.width = mc.height = 256; { const q = mc.getContext('2d'), gr = q.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#4a4440'); gr.addColorStop(1, '#2a2624'); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const grabAt = (sx, sy, size, label) => { const gl = document.getElementById('gl'), k = gl.width / R.w, cv = document.createElement('canvas'); cv.width = cv.height = CELL; const q = cv.getContext('2d'); q.drawImage(gl, sx * k - size * k / 2, sy * k - size * k / 2, size * k, size * k, 0, 0, CELL, CELL); q.fillStyle = '#fff'; q.font = '15px monospace'; q.fillText(label, 6, 18); return cv; };
const side = [], play = [];
const shoot = (i) => {
  const fw = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), rt = new V3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), T = new V3(P.x, P.y + 0.75, P.z), fov0 = c.fov;
  const W0 = R.world, bg0 = R.bg.clone(), fog0 = World.fogDensity, bl = R.bloom;
  R.world.visible = false; R.world = new THREE.Object3D(); R.bg.set('#3a3c42'); World.fogDensity = 0; R.bloom = { enabled: false }; R.scene.overrideMaterial = CLAY;
  const sd = wallMv ? -1 : 1; c.fov = 30; c.updateProjectionMatrix(); c.position.copy(T).addScaledVector(rt, -5.2 * sd).addScaledVector(fw, 0.3); c.lookAt(T); c.updateMatrixWorld();
  try { Game.draw(0); } catch (e) {} R.scene.overrideMaterial = CLAY;
  side.push(grabAt(R.w / 2, R.h / 2, R.h * 0.92, `${TAG} f${i + 1}/8`));
  R.world = W0; R.world.visible = true; R.bg.copy(bg0); World.fogDensity = fog0; R.bloom = bl; R.scene.overrideMaterial = null; c.fov = fov0; c.updateProjectionMatrix();
  try { Game.draw(0); } catch (e) {} const p = R.toScreen(P.x, P.y + 0.7, P.z); play.push(grabAt(p[0], p[1], R.h * 0.62, `${TAG} f${i + 1}/8 play`));
};
// to the next right touchdown, then 8 frames evenly over N
up = hR() > thr; for (let k = 0; k < 60; k++) { adv(); const u = hR() > thr; if (up && !u) break; up = u; }
// the trails: each foot and the hips against her root, in her own frame (forward, up), every frame of the stride
const tr = { R: [], L: [], hip: [] }, rel = (j) => { const dx = j.x - P.x, dz = j.z - P.z; return [+(dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)).toFixed(3), +(j.y - P.y).toFixed(3)]; };
const rec = () => { const J = P.J; tr.R.push(rel(J.ftR)); tr.L.push(rel(J.ftL)); tr.hip.push(rel(J.hip || J.pelvis || J.root || J.neck)); };
let at = 0; rec(); for (let i = 0; i < 8; i++) { const want = Math.round(i * N / 8); while (at < want) { adv(); at++; rec(); } shoot(i); }
while (at < N) { adv(); at++; rec(); }
const span = (a, k) => { let lo = 1e9, hi = -1e9; for (const p of a) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } return [+lo.toFixed(3), +hi.toFixed(3)]; };
info.trail = { R: tr.R, L: tr.L, hip: tr.hip }; info.reachR = span(tr.R, 0); info.liftR = span(tr.R, 1); info.reachL = span(tr.L, 0); info.hipY = span(tr.hip, 1);
info.stride = +(N / 60 * info.v).toFixed(3); info.footRange = +(info.reachR[1] - info.reachR[0]).toFixed(3);
for (const k of KEYS) try { hold(k, false); } catch (e) {}
const sheet = document.createElement('canvas'); sheet.width = 8 * CELL; sheet.height = 2 * CELL; const q = sheet.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, sheet.width, sheet.height);
side.forEach((cv, i) => q.drawImage(cv, i * CELL, 0)); play.forEach((cv, i) => q.drawImage(cv, i * CELL, CELL));
await fetch('/shot?name=arch_' + TAG, { method: 'POST', body: sheet.toDataURL('image/png') });
return info;
