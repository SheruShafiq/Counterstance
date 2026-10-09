// Vee's motion pass, every move from every side (CS-207, 2026-10-09; the user: "extensively review every single animation from all sides and
// prespectives, nothin should slip your notice"). With Try options → Vee → Motion pass on (or off: --arg v=off for today's, to compare),
// each section films one move: the game's look from the side, the front, behind and the play camera, and the x-ray (the joints as sticks
// from the side, behind and above: R red, L blue, the blade gold, the scabbard at her hip violet, each foot's trail) so the dark look
// hides nothing. One sheet per section: dev/shots/vm_<tag>_<section>.png.
//   node dev/tools/run.mjs dev/scenarios/vee-motion.js [--arg only=grips,ladder,hurt,trans,walk,run,rush,air,fall,slide,dash,dive,coil] [--arg v=on|off] [--arg tag=x]
const P = Player, V3 = THREE.Vector3, MODE = ARGS.v || 'on', TAG = (ARGS.tag || MODE), ONLY = String(ARGS.only || 'grips,ladder,hurt,trans,walk,run,rush,air,fall,slide,dash,dive,coil').split(',');
const keepV = Variant.get('veeMotion'); Variant.set('veeMotion', MODE);
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero('vee', true); window.__cells = [];
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC', 'KeyR'];
const fresh = (grip) => { for (const k of KEYS) hold(k, false); place(-95, 7, Math.PI); P.yaw = Math.PI; P.vx = P.vz = P.vy = 0; P.state = 'free'; P.walkToggle = false; Cam.yaw = Math.PI; Cam.pitch = 0.1; P.hp = P.maxHp; P.anim.clip = null; P.vm = null; P.vGrip = grip || 1; __run(0.6); if (grip) { P.vGrip = grip; if (P.vm) { P.vm.tr = null; if (grip !== 1) { P.vm.lastCut = P.time + 99; } } } __run(0.4); };
const side = (label, a = -Math.PI / 2, D = 4.2, h = 0.05, size = +(ARGS.size || 600)) => { const T = new V3(P.x, P.y + 0.9, P.z), y = P.yaw + a, c = R.camera; c.position.set(T.x + Math.sin(y) * D, T.y + h, T.z + Math.cos(y) * D); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, size); };
const play = (label, size = 420) => { Game.draw(0); __cell(label, P.x, P.y + 1.0, P.z, size); };
const views = (label) => { side(label + ' · side'); side(label + ' · front', 0); side(label + ' · back', Math.PI, 4.2, 0.6); side(label + ' · 3/4', -0.7); play(label + ' · play cam'); };
// the x-ray (moves.js's, with the scabbard): view 'side' (her right; ahead to the right), 'behind' (her right on the right), 'top'
const XR = { trail: { R: [], L: [] }, o: null };
const xray = (label, view = 'side') => {
  const J = P.J, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 300, 300);
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -fz, rz = fx, S = 105, ox = 150, oy = 262, O = XR.o || P;
  const pt = (v) => { const dx = v.x - O.x, dz = v.z - O.z, a = view === 'side' ? dx * fx + dz * fz : dx * rx + dz * rz; return view === 'top' ? [ox + (dx * rx + dz * rz) * S * 1.4, 150 - (dx * fx + dz * fz) * S * 1.4] : [ox + a * S, oy - (v.y - P.y) * S]; };
  g.strokeStyle = '#3a3f4a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, oy); g.lineTo(300, oy); g.stroke();
  const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, i) => { const [x, y] = pt(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  for (const k of ['R', 'L']) { const T = XR.trail[k]; T.push(J['ft' + k].clone()); if (T.length > 30) T.shift(); g.fillStyle = k === 'R' ? '#ff6a5a' : '#5aa8ff'; for (const v of T) { const [x, y] = pt(v); g.fillRect(x - 1, y - 1, 2, 2); } }
  line('#5aa8ff', 3, J.hpL, J.knL, J.ftL); line('#3d6fb0', 3, J.shL, J.elL, J.haL);
  line('#d8d2c4', 4, J.hip, J.neck); line('#d8d2c4', 2, J.hpL, J.hpR); line('#d8d2c4', 2, J.shL, J.shR);
  line('#ff6a5a', 3, J.hpR, J.knR, J.ftR); line('#b04a3d', 3, J.shR, J.elR, J.haR);
  const f = P.fig, hand = f && f.weaponParts[0]; if (!hand || hand.g.visible) line('#ffcf5a', 3, J.pom, J.haR, J.tip);
  if (f && f.vHip && f.vHip.visible) { const m = new V3(), d = new V3(); VeeMove.hip(P, P.anim.pose, m, d); line('#b07aff', 3, m, m.clone().addScaledVector(d, 1.0)); if (P.vGrip === 1) line('#ffcf5a', 3, m, m.clone().addScaledVector(d, -0.26)); }
  const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 0.1 * S, 0, TAU); g.stroke();
  const [nx, ny] = pt(J.head.clone().addScaledVector(J.faceF, 0.14)); g.beginPath(); g.moveTo(hx, hy); g.lineTo(nx, ny); g.stroke();
  g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 6, 16); g.fillText(view, 250, 16); window.__cells.push(c);
};
const xviews = (label) => { xray(label, 'side'); xray(label, 'behind'); xray(label, 'top'); };
const strip = (name, sec, n, fn) => { for (let i = 0; i < n; i++) { __run(sec / n); fn(`${name} ${Math.round((i + 1) * sec / n * 1000)}ms`); } };
const out = {}; const sheet = async (sec) => { if (window.__cells.length) await __sheet(`vm_${TAG}_${sec}`, 6); };
const act = (k) => { const m = VeeMove.st(P); VeeMove.startAct(P, m, k); return m.act ? m.act.T : 1; };

if (ONLY.includes('grips')) { for (const [g, n] of [[1, 'sheathed'], [2, 'reverse']]) { fresh(g); __run(1.2); views(n); xviews(n); } await sheet('grips'); }
if (ONLY.includes('ladder')) { for (const k of ['lean', 'hair', 'stretch', 'dance']) { fresh(1); const T = act(k); strip(k, T * 0.92, 6, (l) => side(l, -0.5)); __run(0.01); } await sheet('ladder');
  for (const k of ['lean', 'hair', 'dance']) { fresh(1); const T = act(k); __run(T * 0.45); views(k); xviews(k); } await sheet('ladder2'); }
if (ONLY.includes('hurt')) { fresh(2); P.hp = 20; __run(1.5); views('hurt'); xviews('hurt'); P.hp = P.maxHp; await sheet('hurt'); }
if (ONLY.includes('trans')) {
  fresh(2); VeeMove.grip(P, 1, 'sheathe'); strip('sheathe', 1.3, 10, (l) => side(l, -0.6)); fresh(2); VeeMove.grip(P, 1, 'sheathe'); strip('sheathe x', 1.3, 8, (l) => xray(l, 'behind'));
  fresh(1); VeeMove.grip(P, 2, 'draw'); strip('draw', 0.33, 6, (l) => side(l, -0.6)); fresh(3); VeeMove.grip(P, 2, 'flip'); strip('flip', 0.26, 6, (l) => side(l, -0.6)); await sheet('trans'); }
const gait = async (name, setup, sec = 0.7) => { for (const [g, n] of [[1, 'sheathed'], [2, 'reverse']]) { fresh(g); setup(); __run(1.2); P.vGrip = g; strip(`${name} ${n}`, sec, 6, (l) => side(l)); side(`${name} ${n} · back`, Math.PI, 4.2, 0.6); play(`${name} ${n} · play`); XR.trail.R.length = XR.trail.L.length = 0; strip(`${name} ${n}`, sec, 4, (l) => xray(l, 'side')); xray(`${name} ${n}`, 'behind'); for (const k of KEYS) hold(k, false); } await sheet(name); };
if (ONLY.includes('walk')) await gait('walk', () => { P.walkToggle = true; hold('KeyW', true); }, 1.0);
if (ONLY.includes('run')) await gait('run', () => { hold('KeyW', true); });
if (ONLY.includes('rush')) await gait('rush', () => { hold('KeyW', true); __run(0.5); tap('ShiftLeft'); __run(0.3); hold('ShiftLeft', true); __run(1.0); hold('ShiftLeft', false); }, 0.5);
if (ONLY.includes('air')) { for (const [g, n] of [[1, 'sheathed'], [2, 'reverse']]) { fresh(g); hold('Space', true); __run(1 / 60); hold('Space', false); strip(`jump ${n}`, 0.75, 6, (l) => side(l)); fresh(g); hold('KeyW', true); __run(1); hold('Space', true); __run(1 / 60); hold('Space', false); strip(`run-jump ${n}`, 0.75, 6, (l) => side(l)); } await sheet('air'); }
if (ONLY.includes('fall')) { for (const [h, n] of [[4, '4m'], [12, '12m'], [34, '34m']]) { fresh(2); P.y += h; P.apexY = P.y; P.onGround = false; P.vy = 0; strip(`fall ${n}`, Math.min(1.5, Math.sqrt(h / 15) + 0.2), 4, (l) => side(l, -0.6)); xray(`fall ${n}`, 'behind'); }
  fresh(2); P.y += 8; P.apexY = P.y; P.onGround = false; P.vy = 0; __run(0.1); tap('KeyC'); strip('armed', 0.5, 4, (l) => side(l, -0.6)); await sheet('fall'); }
if (ONLY.includes('slide')) { for (const [g, n] of [[1, 'sheathed'], [2, 'reverse']]) { fresh(g); hold('KeyW', true); __run(1.2); tap('KeyC'); XR.trail.R.length = XR.trail.L.length = 0; strip(`slide ${n}`, 1.2, 8, (l) => side(l)); fresh(g); hold('KeyW', true); __run(1.2); tap('KeyC'); __run(0.25); side(`slide ${n} · back`, Math.PI, 4.2, 0.6); play(`slide ${n} · play`); xviews(`slide ${n}`); } await sheet('slide'); }
if (ONLY.includes('dash')) { for (const [g, n] of [[2, 'reverse'], [1, 'sheathed']]) { fresh(g); hold('KeyW', true); __run(0.5); tap('ShiftLeft'); strip(`dash ${n}`, 0.2, 4, (l) => side(l)); fresh(g); hold('KeyW', true); __run(0.5); tap('ShiftLeft'); __run(0.07); xviews(`dash ${n} 70ms`); hold('KeyW', false); } fresh(2); tap('ShiftLeft'); strip('backstep', 0.2, 4, (l) => side(l)); fresh(2); tap('ShiftLeft'); __run(0.06); xviews('backstep 60ms'); await sheet('dash'); }
if (ONLY.includes('dive')) { fresh(3); P.y += 14; P.apexY = P.y; P.onGround = false; P.vy = 0; __run(0.1); hold('KeyC', true); strip('dive', 0.6, 6, (l) => side(l, -0.6)); xviews('dive'); hold('KeyC', false); await sheet('dive'); }
if (ONLY.includes('coil')) { for (const [g, n] of [[2, 'reverse'], [1, 'sheathed']]) { fresh(g); hold('Space', true); strip(`coil ${n}`, 1.2, 4, (l) => side(l, -0.6)); xviews(`coil ${n}`); hold('Space', false); strip(`launch ${n}`, 0.5, 4, (l) => side(l, -0.6)); } await sheet('coil'); }
for (const k of KEYS) hold(k, false);
Variant.set('veeMotion', keepV); Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]);
return { out, errs: __errs.slice(0, 8) };
