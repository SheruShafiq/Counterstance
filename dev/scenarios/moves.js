// A hero's basics in ordinary play (CS-207, 2026-10-07; the user: "better walk run, jump etc etc all the basics"): idle, the walk,
// the run, a strafe, a backpedal, a start, a stop, a turn back, the jump (take-off, rise, top, fall, landing) and the slide; a strip
// of frames from the side (the craft: weight, the stride, the arms) and some from the play camera (what the player sees), plus the
// numbers: the hips' rise and fall per stride, the head's, how far the gun swings, the feet's slip on the ground.
//   node dev/tools/run.mjs dev/scenarios/moves.js --arg hero=clyde [--arg only=idle,walk,run,strafe,back,stop,turn,jump,slide] [--arg name=x] [--arg v=key:val,...]
const P = Player, HERO = ARGS.hero || 'clyde', ONLY = String(ARGS.only || 'idle,walk,run,strafe,back,stop,turn,pivot,jump,slide').split(','), V3 = THREE.Vector3;
const keep = {};
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); keep[k] = Variant.get(k); Variant.set(k, val); }
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(HERO, true); window.__cells = [];
const fresh = () => { place(-95, 7, 0); P.vx = P.vz = P.vy = 0; P.state = 'free'; P.walkToggle = false; Cam.yaw = Math.PI; Cam.pitch = 0.1; P.hp = P.maxHp; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC']) hold(k, false); __run(0.6); };
const side = (label, a = -Math.PI / 2, D = 4.2, size = +(ARGS.size || 600)) => { // beside him, square to his facing, the whole body
  const T = new V3(P.x, P.y + 0.9, P.z), y = P.yaw + a, c = R.camera; c.position.set(T.x + Math.sin(y) * D, T.y + 0.05, T.z + Math.cos(y) * D); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, size); };
const play = (label, size = 360) => { Game.draw(0); __cell(label, P.x, P.y + 1.0, P.z, size); }; // the game's own camera
const strip = (name, sec, n, view = side) => { const out = []; for (let i = 0; i < n; i++) { __run(sec / n); view(`${name} ${Math.round((i + 1) * sec / n * 1000)} ms`); } return out; };
const track = (sec, fn) => { const s = { hy: [1e9, -1e9], head: [1e9, -1e9], gun: 0, slip: 0, n: 0 }; let lastG = null; const ft = { R: null, L: null };
  __run(sec, () => { const p = P.anim.pose; s.hy[0] = Math.min(s.hy[0], P.J.hip.y - P.y); s.hy[1] = Math.max(s.hy[1], P.J.hip.y - P.y); s.head[0] = Math.min(s.head[0], P.J.head.y - P.y); s.head[1] = Math.max(s.head[1], P.J.head.y - P.y);
    const g = P.J.haR; if (lastG) s.gun += g.distanceTo(lastG); lastG = g.clone(); s.n++;
    for (const [k, j] of [['R', P.J.ftR], ['L', P.J.ftL]]) { const down = j.y - P.y < 0.03; if (down && ft[k]) s.slip = Math.max(s.slip, Math.hypot(j.x - ft[k].x, j.z - ft[k].z)); ft[k] = down ? (ft[k] || j.clone()) : null; } fn && fn(); });
  return { hipsRange: +((s.hy[1] - s.hy[0]) * 100).toFixed(1) + ' cm', headRange: +((s.head[1] - s.head[0]) * 100).toFixed(1) + ' cm', handTravel: +(s.gun / sec).toFixed(2) + ' m/s', footSlip: +(s.slip * 100).toFixed(1) + ' cm' }; };
// the x-ray of live play (2026-10-07): the joints as sticks, from the side (his right; ahead to the right) or the front, the gun gold, the
// right side red, the left blue, the ground grey, each foot's last half second as a trail (a planted foot is a dot; a skating one a line)
const XR = { trail: { R: [], L: [] } };
const xray = (label, view = 'side') => {
  const J = P.J, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 300, 300);
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -fz, rz = fx, S = 118, ox = 150, oy = 268;
  const pt = (v) => { const dx = v.x - (XR.o ? XR.o.x : P.x), dz = v.z - (XR.o ? XR.o.z : P.z), a = view === 'side' ? dx * fx + dz * fz : dx * rx + dz * rz; return view === 'top' ? [ox + (dx * rx + dz * rz) * S * 1.6, 150 - (dx * fx + dz * fz) * S * 1.6] : [ox + a * S, oy - (v.y - P.y) * S]; }; // (top: from above, ahead up, a fixed origin when XR.o is set)
  g.strokeStyle = '#3a3f4a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, oy); g.lineTo(300, oy); g.stroke();
  const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, i) => { const [x, y] = pt(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  for (const k of ['R', 'L']) { const T = XR.trail[k]; T.push(J['ft' + k].clone()); if (T.length > 30) T.shift(); g.fillStyle = k === 'R' ? '#ff6a5a' : '#5aa8ff'; for (const v of T) { const [x, y] = pt(v); g.fillRect(x - 1, y - 1, 2, 2); } }
  line('#5aa8ff', 3, J.hpL, J.knL, J.ftL); line('#3d6fb0', 3, J.shL, J.elL, J.haL);
  line('#d8d2c4', 4, J.hip, J.neck); line('#d8d2c4', 2, J.hpL, J.hpR); line('#d8d2c4', 2, J.shL, J.shR);
  line('#ff6a5a', 3, J.hpR, J.knR, J.ftR); line('#b04a3d', 3, J.shR, J.elR, J.haR);
  const gb = J.haR.clone().addScaledVector(J.bDir, -0.3), gm = J.haR.clone().addScaledVector(J.bDir, 0.56); line('#ffcf5a', 3, gb, gm);
  const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 0.11 * S, 0, TAU); g.stroke();
  const [nx, ny] = pt(J.head.clone().addScaledVector(J.faceF, 0.14)); g.beginPath(); g.moveTo(hx, hy); g.lineTo(nx, ny); g.stroke();
  g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 6, 16); window.__cells.push(c); };
const xstrip = (name, sec, n, view = 'side') => { XR.trail.R.length = XR.trail.L.length = 0; for (let i = 0; i < n; i++) { __run(sec / n); xray(`${name} ${Math.round((i + 1) * sec / n * 1000)}`, view); } };
const out = {}, TAG = HERO + (ARGS.name ? '_' + ARGS.name : '');
const page = async (sec) => { if (window.__cells.length) await __sheet(`moves_${TAG}_${sec}`, 6); }; // one sheet per section (dev/shots/moves_<hero>_<name>_<section>.png)
if (ONLY.includes('idle')) { fresh(); __run(2); side('idle, side'); side('idle, front', 0); side('idle, 3/4', -0.7); play('idle, play camera'); out.idle = track(3); } await page('idle');
if (ONLY.includes('walk')) { fresh(); P.walkToggle = true; hold('KeyW', true); __run(1.2); out.walk = track(1.2); strip('walk', 1.2, 10); play('walk, play camera'); hold('KeyW', false); } await page('walk');
if (ONLY.includes('run')) { fresh(); hold('KeyW', true); __run(1.2); out.run = { v: +Math.hypot(P.vx, P.vz).toFixed(1), ...track(1) }; strip('run', 0.6, 10); side('run, front', 0); side('run, back', Math.PI); play('run, play camera'); hold('KeyW', false); } await page('run');
if (ONLY.includes('strafe')) { fresh(); hold('KeyD', true); __run(1.2); out.strafe = track(0.8); strip('strafe right', 0.6, 5, (l) => side(l, 0)); play('strafe, play camera'); hold('KeyD', false); } await page('strafe');
if (ONLY.includes('back')) { fresh(); hold('KeyS', true); __run(1.2); out.back = track(0.8); strip('backpedal', 0.6, 5); play('backpedal, play camera'); hold('KeyS', false); } await page('back');
if (ONLY.includes('stop')) { fresh(); hold('KeyW', true); __run(0.15); strip('start', 0.3, 5); __run(1); hold('KeyW', false); strip('stop', 0.6, 8); } await page('stop');
if (ONLY.includes('turn')) { fresh(); hold('KeyW', true); __run(1.2); hold('KeyW', false); hold('KeyS', true); strip('turn back', 0.5, 8, (l) => side(l, -Math.PI / 2 + (P.yaw - P.yaw))); hold('KeyS', false); } await page('turn');
if (ONLY.includes('pivot')) { fresh(); __run(1); const y0 = P.yaw, T = new V3(P.x, P.y + 0.9, P.z), c = R.camera, steps = { n: 0 }, s0 = Sound.step; Sound.step = (...a) => { steps.n++; return s0(...a); };
  const look = (l) => { const y = y0 - 0.5; c.position.set(T.x + Math.sin(y) * 4.2, T.y + 1.4, T.z + Math.cos(y) * 4.2); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(l, T.x, T.y - 0.1, T.z, +(ARGS.size || 600)); };
  for (let i = 0; i < 14; i++) { __run(0.1, () => { Cam.yaw += 1.6 / 60; }); look(`turn on the spot ${(i + 1) * 100} ms · ${Math.round((P.yaw - y0) * 180 / Math.PI)}°`); }
  __run(0.8); look('settled'); Sound.step = s0; out.pivot = { turned: Math.round((P.yaw - y0) * 180 / Math.PI) + '°', steps: steps.n, twist: +((P.anim.pose.yaw) * 180 / Math.PI).toFixed(1) + '°' }; } await page('pivot');
if (ONLY.includes('jump')) { fresh(); hold('KeyW', true); __run(1); hold('Space', true); __run(1 / 60); hold('Space', false); let top = 0, y0 = P.y; const fr = []; for (let i = 0; i < 120; i++) { __run(1 / 30); top = Math.max(top, P.y - y0); if (i % 3 === 0 || (P.onGround && i > 2 && fr.length < 30)) { side(`jump ${Math.round((i + 1) * 1000 / 30)} ms · vy ${P.vy.toFixed(1)}${P.onGround ? ' · ground' : ''}`); fr.push(i); } if (P.onGround && i > 6) { strip('landed', 0.4, 4); break; } } out.jump = { rose: +top.toFixed(2) + ' m' }; hold('KeyW', false); } await page('jump');
if (ARGS.xray) { // the sticks: a stride of each gait, a stop, a jump, a strafe from the front
  fresh(); P.walkToggle = true; hold('KeyW', true); __run(1.2); xstrip('walk', 0.9, 12); hold('KeyW', false); await page('xwalk');
  fresh(); hold('KeyW', true); __run(1.2); xstrip('run', 0.6, 12); hold('KeyW', false); xstrip('stop', 0.6, 6); await page('xrun');
  // the sprint and the charged rush (2026-10-15, CS-238's pilot: the user, "No charged sprint, or Vee's whole locomotion"): a tap of Shift
  // latches the sprint; held while sprinting it coils, let go it bursts
  fresh(); hold('KeyW', true); __run(0.3); tap('ShiftLeft'); __run(1.5); xstrip(`sprint ${Math.hypot(P.vx, P.vz).toFixed(0)} m/s`, 0.5, 6); hold('ShiftLeft', true); __run(1.1); xstrip('coil', 0.2, 3); hold('ShiftLeft', false); __run(0.35); xstrip(`rush ${Math.hypot(P.vx, P.vz).toFixed(0)} m/s`, 0.45, 9); hold('KeyW', false); await page('xsprint');
  fresh(); hold('KeyS', true); __run(1.2); xstrip('back', 0.6, 6); hold('KeyS', false); fresh(); hold('KeyD', true); __run(1.2); xstrip('strafe', 0.6, 6, 'front'); hold('KeyD', false); await page('xback');
  fresh(); __run(0.8); XR.o = { x: P.x, z: P.z }; const yw = P.yaw; XR.trail.R.length = XR.trail.L.length = 0; for (let i = 0; i < 12; i++) { __run(0.1, () => { Cam.yaw += 1.6 / 60; }); const k = P.yaw; P.yaw = yw; xray(`turn ${Math.round((k - yw) * 57.3)}° (top)`, 'top'); P.yaw = k; } XR.o = null; await page('xpivot');
  fresh(); hold('KeyW', true); __run(1); hold('Space', true); __run(1 / 60); hold('Space', false); XR.trail.R.length = XR.trail.L.length = 0; for (let i = 0; i < 24; i++) { __run(1 / 30); xray(`jump ${Math.round((i + 1) * 33)} vy ${P.vy.toFixed(0)}`); } hold('KeyW', false); await page('xjump');
}
if (ONLY.includes('slide')) { fresh(); hold('KeyW', true); __run(1.2); tap('KeyC'); strip('slide', 0.9, 6); out.slide = { state: P.state }; hold('KeyW', false); } await page('slide');
for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC']) hold(k, false);
for (const k in keep) Variant.set(k, keep[k]); Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]); P.setHero('vee', true);
return { out, errs: __errs.slice(0, 5) };
