// Clyde's parries, each limb (CS-222, FB-1019, 2026-10-19; Try options → His parries): every limb the choice picks, in the motion it
// picks it in (planted, running, in the air), through the real hooks (Clyde's parryClip, heavyParry for the heavy ones, with the blow's
// source as the fight would give it: an ordinary enemy, the brute, a boss) and played as player.js plays it (planted: the whole body;
// moving or airborne: over the legs' own motion). Each case twice (FB-1035, the films: the stop and the after-pose): 3 frames after the
// contact, and at the after-pose or the hold; clay, at 0.7 m from the limb that meets the blow (front, front 3/4, side, back 3/4),
// then whole from the side, and from the play camera.
//   node dev/tools/run.mjs dev/scenarios/clyde-parry-gate.js [--arg opt=<tag>] [--arg only=knee] → dev/shots/clyde_parry_gate_<tag>.png (the films' since FB-1043; opt only names the sheet), two rows per case
const P = Player, V3 = THREE.Vector3, OPT = ARGS.opt || 'C';
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero('clyde', true);
const KEYS = ['KeyW', 'Space'];
const fresh = () => { place(-95, 7, 0); P.vx = P.vz = P.vy = 0; P.state = 'free'; Cam.yaw = Math.PI; Cam.pitch = 0.1; P.hp = P.maxHp; P.limbAt = -9; P.limbN = 0; P.limbT = 0; for (const k of KEYS) hold(k, false); __run(0.4); };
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
  const g = cv.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, CELL, CELL); g.fillStyle = '#fff'; g.font = '16px monospace'; g.fillText(label, 8, 22); window.__cells.push(cv);
};
const VIEWS = [['front', 0], ['front 3/4', Math.PI / 4], ['left side', Math.PI / 2], ['back 3/4', 3 * Math.PI / 4]]; // (his left: the side his limbs parry on; from his right the other leg hides them)
const C_JOINT = { chop: 'haL', fist: 'haL', bar: 'haL', elbowDn: 'elL', elbow: 'elL', kneeUp: 'knL', knee: 'knL', kickOff: 'ftL', kick: 'ftL', sole: 'ftL', arm: 'elL', bigkick: 'ftL', catch: 'haL' };
function shoot(tag) {
  const J = P.J, fov0 = c.fov, T = J[C_JOINT[P.limb] || 'haL'].clone(), size = Math.round(R.h * 0.95);
  look('clay'); c.fov = 55; c.updateProjectionMatrix();
  for (const [nm, a] of VIEWS) { const y = P.yaw + a; c.position.set(T.x + Math.sin(y) * 0.7, T.y + 0.04, T.z + Math.cos(y) * 0.7); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); R.scene.overrideMaterial = CLAY; grab(`${tag} · ${nm} 0.7 m`, T, size); }
  const B = new V3(P.x, P.y + 0.9, P.z), y = P.yaw - Math.PI / 2; c.fov = 30; c.updateProjectionMatrix();
  c.position.set(B.x + Math.sin(y) * 5, B.y + 0.1, B.z + Math.cos(y) * 5); c.lookAt(B); c.updateMatrixWorld(); Game.draw(0); R.scene.overrideMaterial = CLAY; grab(`${tag} · whole, side`, B, size);
  look('game'); c.fov = fov0; c.updateProjectionMatrix(); Game.draw(0); grab(`${tag} · play camera`, new V3(P.x, P.y + 0.6, P.z), Math.round(R.h * 0.6));
}
async function sheet(name) { const n = window.__cells.length, cols = 6, s = document.createElement('canvas'); s.width = cols * CELL; s.height = Math.ceil(n / cols) * CELL; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); window.__cells.forEach((cv, i) => g.drawImage(cv, (i % cols) * CELL, Math.floor(i / cols) * CELL)); window.__cells = []; await fetch('/shot?name=' + name, { method: 'POST', body: s.toDataURL('image/png') }); }
// [label, how, the blow's class, its height off his chest, a quick run's step, the blow's source (cfg, dmg), when the after-pose is shot]
const ordinary = { src: { cfg: { build: 'ronin' }, alive: false }, dmg: 20 }, brute = { src: { cfg: { build: 'brute' }, alive: false }, dmg: 22 };
const boss = (dmg) => ({ src: { cfg: { build: 'ronin', boss: true }, alive: false }, dmg });
const CASES = [['hand, planted', 'planted', 'light', 0, 0, null, 0.2], ['forearm, planted (medium)', 'planted', 'medium', 0, 1, null, 0.2], ['elbow down, planted (light, high)', 'planted', 'light', 0.4, 0, null, 0.2],
  ['knee, running', 'moving', 'light', 0, 0, null, 0.2], ['kick off, running', 'moving', 'medium', 0, 0, null, 0.2],
  ['heavy knee, planted', 'planted', 'heavy', 0, 0, ordinary, 0.3], ['heavy arm, the brute', 'planted', 'heavy', 0.4, 0, brute, 0.3],
  ['the catch, a boss', 'planted', 'heavy', 0, 0, boss(18), 0.38], ["the catch to the knee, a boss's heaviest", 'planted', 'heavy', 0, 0, boss(999), 0.38]];
const res = [];
for (const [label, how, cls, dy, n, s, after] of CASES) {
  if (ARGS.only && !label.includes(ARGS.only)) continue;
  fresh(); P.limbN = n || 0;
  if (how === 'moving') { hold('KeyW', true); __run(1.0); } if (how === 'air') { hold('KeyW', true); __run(0.5); tap('Space'); __run(0.22); }
  const planted = P.onGround && P.state === 'free' && Math.hypot(P.vx, P.vz) < 3;
  const cl = cls === 'heavy' ? P.def.heavyParry(P, dy, s) : P.def.parryClip(P, cls, dy, (arr) => arr[0], s);
  P.lastParryAt = P.time; // (a parry owns his arms for 0.4 s: the gun's hold stays off through the after-pose, as in play)
  if (planted) P.anim.play(cl, 1); else P.anim.playOverlay(cl);
  __run(3 / 60); const clip = Object.keys(A).find((k) => A[k] === cl); res.push(`${label}: ${P.limb} (${clip}, ${planted ? 'whole body' : 'over his legs'}; push ${cl.push ?? 'default'})`);
  shoot(`${label}: ${clip} · stop`);
  __run(after - 3 / 60); shoot(`${label}: ${clip} · after ${after} s`);
  hold('KeyW', false);
}
await sheet(`clyde_parry_gate_${OPT}`);
Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]);
return { res, errs: __errs.slice(0, 5) };
