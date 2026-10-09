// Vee's arms, audited in every move (CS-207, 2026-10-09; the user: "you should have been able to see that the directions her arms are
// twisting and bending, make no godamn sense"). The x-ray sheets were too small to judge an elbow, so this measures every frame instead:
// each arm in the chest's frame against what a shoulder, elbow and wrist can do, through a tour of everything she does with the motion
// pass on. The checks (each needs the elbow bent past 30°, below that its direction means nothing):
//   twist      the forearm turned round the upper arm past what a shoulder rotates (from the arm's own "forward": the forearm forward of a
//              hanging arm, up of one raised ahead, back of one overhead): more than 110° inward or 120° outward (150° overhead) is an elbow
//              bending the wrong way
//   crush      the elbow folded tighter than 28° (the forearm through the biceps)
//   inBody     the elbow inside her torso; across: the elbow past her middle onto the other side
//   behind     the upper arm swung back past 80° from hanging (a shoulder stops near 60°)
//   inHead     a hand inside her head
//   wrist      the blade against the forearm: forward grip more than 150° (pointing back past the elbow) or under 30° (straight on from it)
//   empty      her left hand on the hilt (grip) while the blade is in its scabbard: the two-hand hold round nothing
// Out: the count per check and section, the worst frames; a big x-ray of each section's worst (front, side, above, the bad arm thick).
//   node dev/tools/run.mjs dev/scenarios/vee-arms.js [--arg only=idle,acts,trans,gait,air,moves,string,parry,airstr,throw,fight] [--arg v=on|off]
const P = Player, V3 = THREE.Vector3, MODE = ARGS.v || 'on', ONLY = String(ARGS.only || 'idle,acts,trans,gait,air,moves,string,parry,airstr,throw,fight').split(',');
const keepV = Variant.get('veeMotion'); Variant.set('veeMotion', MODE); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
const d2 = (r) => Math.round(r * 180 / Math.PI), _q = new THREE.Quaternion(), DOWN = new V3();
const U = new V3(), Rx = new V3(), Fz = new V3(), u = new V3(), f = new V3(), r = new V3(), t1 = new V3(), t2 = new V3();
const tally = {}, worst = {}, shots = []; let SEC = '';
const segDist = (p, a, b) => { t1.subVectors(b, a); const L2 = t1.lengthSq() || 1; const k = Math.max(0, Math.min(1, t2.subVectors(p, a).dot(t1) / L2)); return t2.copy(a).addScaledVector(t1, k).distanceTo(p); };
function arm(J, k, sg, out) {
  const S = J['sh' + k], E = J['el' + k], H = J['ha' + k];
  u.subVectors(E, S); const la = u.length(); u.divideScalar(la); f.subVectors(H, E); const lf = f.length(); f.divideScalar(lf);
  const bend = Math.acos(Math.max(-1, Math.min(1, u.dot(f)))), interior = Math.PI - bend;
  // the arm's own "forward": chest-forward carried by the swing that takes a hanging arm to this one
  DOWN.copy(U).negate(); _q.setFromUnitVectors(DOWN, u); r.copy(Fz).applyQuaternion(_q);
  const fp = t1.copy(f).addScaledVector(u, -f.dot(u)), rp = t2.copy(r).addScaledVector(u, -r.dot(u));
  let tw = 0; if (fp.lengthSq() > 1e-6 && rp.lengthSq() > 1e-6) { fp.normalize(); rp.normalize(); tw = Math.atan2(-sg * new V3().crossVectors(rp, fp).dot(u), rp.dot(fp)); } // + outward (external)
  const up = u.dot(U), lat = sg * (E.clone().sub(J.hip).dot(Rx)), back = Math.atan2(-u.dot(Fz), -up);
  const B = bend > 0.52, ov = up > 0.5;
  if (B && !ov && (tw < -d2r(110) || tw > d2r(120))) out.push(['twist', k, d2(tw)]); // (overhead the arm's "forward" is ambiguous: judged by eye on the sheet)
  if (interior < d2r(28)) out.push(['crush', k, d2(interior)]);
  { segDist(E, J.hip, J.neck); const o = t2.subVectors(E, t2).clone(), lx = o.dot(Rx) / 0.14, lz = o.dot(Fz) / 0.1; if (E.y < J.neck.y && E.y > J.hip.y && lx * lx + lz * lz < 1) out.push(['inBody', k, +Math.hypot(o.dot(Rx), o.dot(Fz)).toFixed(3)]); } // (inside her torso's section at that height: 14 cm wide, 10 deep)
  if (lat < -0.04) out.push(['across', k, +lat.toFixed(2)]);
  if (up < 0.3 && back > d2r(80) && Math.abs(u.dot(Rx)) < 0.6) out.push(['behind', k, d2(back)]);
  if (H.distanceTo(J.head) < 0.1) out.push(['inHead', k, +H.distanceTo(J.head).toFixed(2)]);
  return { bend: d2(bend), tw: d2(tw), up: +up.toFixed(2), back: d2(back) };
}
function audit() {
  const J = P.J; if (!J || !J.shR) return;
  U.copy(J.torsoUp).normalize(); Rx.copy(J.cRt).addScaledVector(U, -J.cRt.dot(U)).normalize(); Fz.crossVectors(U, Rx).normalize(); // (forward = up × right)
  if (Fz.dot(J.cF) < 0) Fz.negate();
  const bad = [], aR = arm(J, 'R', 1, bad), aL = arm(J, 'L', -1, bad);
  const fig = P.fig, hand = fig && fig.weaponParts && fig.weaponParts[0], shown = !hand || hand.g.visible, p = P.anim.pose;
  if (shown) { t1.subVectors(J.haR, J.elR).normalize(); const th = Math.acos(Math.max(-1, Math.min(1, t1.dot(J.bDir)))); if (P.vGrip === 3 && !(P.vm && P.vm.tr) && (th > d2r(150) || th < d2r(30))) bad.push(['wrist', 'R', d2(th)]); }
  if (!shown && p.grip > 0.5) bad.push(['empty', 'L', +p.grip.toFixed(2)]);
  for (const [c, k, v] of bad) {
    const key = SEC + ' · ' + c; tally[key] = (tally[key] || 0) + 1;
    const sev = c === 'twist' ? Math.abs(v) : c === 'crush' ? 60 - v : c === 'behind' ? v : 100;
    if (!worst[key] || sev > worst[key].sev) { worst[key] = { sev, k, v, t: +P.time.toFixed(2), state: P.state, clip: P.anim.clip && !P.anim.done ? (Object.keys(A).find((k) => A[k] === P.anim.clip) || (P.attack && P.attack.key) || "?") : null, act: P.vm && P.vm.act && P.vm.act.k, grip: P.vGrip, aR, aL }; worst[key].img = draw(`${SEC} ${c} ${k} ${v}`, k); }
  }
}
// a big x-ray in her chest's frame: front (her right on the left, as we face her), side (forward to the right), above
function draw(label, badK) {
  const J = P.J, c = document.createElement('canvas'); c.width = 900; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 900, 300);
  const O = J.neck.clone(), S = 170;
  const views = [(v) => [150 - t1.subVectors(v, O).dot(Rx) * S, 110 - t1.subVectors(v, O).dot(U) * S], (v) => [450 + t1.subVectors(v, O).dot(Fz) * S, 110 - t1.subVectors(v, O).dot(U) * S], (v) => [750 - t1.subVectors(v, O).dot(Rx) * S, 150 - t1.subVectors(v, O).dot(Fz) * S]];
  views.forEach((pt, i) => {
    const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, j) => { const [x, y] = pt(v); j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
    line('#d8d2c4', 5, J.hip, J.neck); line('#d8d2c4', 2, J.shL, J.shR); line('#d8d2c4', 2, J.hpL, J.hpR);
    line('#5aa8ff', 2, J.hpL, J.knL); line('#ff6a5a', 2, J.hpR, J.knR);
    line('#3d8fff', badK === 'L' ? 7 : 3, J.shL, J.elL, J.haL); line('#ff4a3d', badK === 'R' ? 7 : 3, J.shR, J.elR, J.haR);
    const fig = P.fig, hand = fig && fig.weaponParts && fig.weaponParts[0]; if (!hand || hand.g.visible) line('#ffcf5a', 2, J.pom, J.haR, J.tip);
    const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 0.1 * S, 0, TAU); g.stroke();
    g.fillStyle = '#888'; g.font = '11px monospace'; g.fillText(['front (her R on the left)', 'side (forward →)', 'above (forward ↑)'][i], i * 300 + 6, 292);
  });
  g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(label, 6, 16); return c;
}
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC', 'KeyR'];
const go = (sec) => __run(sec, () => { audit(); });
const fresh = (grip) => { for (const k of KEYS) hold(k, false); Input.mouse.b[0] = false; place(-95, 7, Math.PI); P.yaw = Math.PI; P.vx = P.vz = P.vy = 0; P.state = 'free'; P.walkToggle = false; Cam.yaw = Math.PI; P.hp = P.maxHp; P.anim.clip = null; P.vm = null; P.vGrip = grip; __run(0.3); };
const ground = () => { Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; P.setHero('vee', true); };
ground();
if (ONLY.includes('idle')) { for (const [g, n] of [[1, 'sheathed'], [2, 'reverse']]) { SEC = 'idle ' + n; fresh(g); go(3); SEC = 'hurt ' + n; fresh(g); P.hp = 20; go(3); P.hp = P.maxHp; } }
if (ONLY.includes('acts')) for (const k of ['lean', 'hair', 'stretch', 'dance']) { SEC = 'act ' + k; fresh(1); const m = VeeMove.st(P); VeeMove.startAct(P, m, k); go(m.act ? m.act.T : 3); }
if (ONLY.includes('trans')) { SEC = 'draw'; fresh(1); VeeMove.grip(P, 2, 'draw'); go(0.5); SEC = 'sheathe'; fresh(2); VeeMove.grip(P, 1, 'sheathe'); go(1.5); SEC = 'flip'; fresh(3); VeeMove.grip(P, 2, 'flip'); go(0.4); }
if (ONLY.includes('gait')) for (const [g, n] of [[1, 'sheathed'], [2, 'reverse'], [3, 'forward']]) {
  SEC = 'walk ' + n; fresh(g); P.walkToggle = true; hold('KeyW', true); __run(0.8); P.vGrip = g; go(1.5);
  SEC = 'run ' + n; fresh(g); hold('KeyW', true); __run(0.8); P.vGrip = g; go(1.5);
  SEC = 'rush ' + n; fresh(g); hold('KeyW', true); __run(0.5); tap('ShiftLeft'); __run(0.3); hold('ShiftLeft', true); P.vGrip = g; go(1.5); hold('ShiftLeft', false); }
if (ONLY.includes('air')) for (const [g, n] of [[1, 'sheathed'], [2, 'reverse'], [3, 'forward']]) {
  SEC = 'jump ' + n; fresh(g); hold('Space', true); __run(1 / 60); hold('Space', false); go(1.2);
  SEC = 'fall ' + n; fresh(g); P.y += 34; P.apexY = P.y; P.onGround = false; P.vy = 0; go(2.6); }
if (ONLY.includes('moves')) for (const [g, n] of [[1, 'sheathed'], [2, 'reverse']]) {
  SEC = 'slide ' + n; fresh(g); hold('KeyW', true); __run(1.2); tap('KeyC'); go(1.2);
  SEC = 'dash ' + n; fresh(g); hold('KeyW', true); __run(0.5); tap('ShiftLeft'); go(0.4);
  SEC = 'backstep ' + n; fresh(g); tap('ShiftLeft'); go(0.4);
  SEC = 'coil ' + n; fresh(g); hold('Space', true); go(1.4); hold('Space', false); SEC = 'launch ' + n; go(1.2);
  SEC = 'dive ' + n; fresh(g); P.y += 14; P.apexY = P.y; P.onGround = false; P.vy = 0; __run(0.1); hold('KeyC', true); go(1.8); hold('KeyC', false); SEC = 'dive landing ' + n; go(1.0); }
if (ONLY.includes('string')) { const e = __stage('ronin', 0, 1.6); e.cooldown = 99; e.ai = false; e.hp = e.maxHp = 9999; e.guards = () => false; P.vm = null; P.vGrip = 2;
  SEC = 'string'; for (let i = 0; i < 6; i++) { tap('Mouse0'); go(0.32); } go(1.0); SEC = 'after the string'; go(3); }
if (ONLY.includes('parry')) for (const [g, n] of [[2, 'reverse'], [3, 'forward'], [1, 'sheathed']]) { const e = __stageSingle(); __auto = true; P.vm = null; P.vGrip = g; e.cooldown = 0; SEC = 'parry ' + n; go(4); __auto = false; }
if (ONLY.includes('parry')) { const d = __stageWall(); P.vm = null; P.vGrip = 2; SEC = 'wall'; go(6); }
if (ONLY.includes('airstr')) { const e = __stage('ronin', 0, 2.2); e.cooldown = 99; e.hp = e.maxHp = 9999; e.guards = () => false; P.vm = null; P.vGrip = 3;
  const gy = World.groundAt(e.x, e.z); e.y = gy + 3; e.onGround = false; e.vy = 0; P.y = gy + 3; P.onGround = false; P.vy = 0; P.faceTo(e.x, e.z);
  SEC = 'air string'; for (const key of ['air', 'air2', 'air3', 'airEnd']) { e.y = Math.max(e.y, gy + 2.6); e.vy = 0; P.vy = Math.max(P.vy, 0); P.startAttack(key, [0, 0]); go(0.3); } SEC = 'plunge'; P.startAttack('plummet', [0, 0]); go(1.0); }
if (ONLY.includes('throw')) { const e = __stage('ronin', 0, -7); e.cooldown = 99; e.hp = e.maxHp = 9999; e.guards = () => false; P.vm = null; P.vGrip = 2; P.hardLock = e; P.target = e; SEC = 'throw b'; tap('Mouse0'); go(1.4); P.hardLock = null; }
// a real fight: three ronin and a dancer, her parries automatic, the string pressed, moving round them (the empty two-hand hold was seen in play)
if (ONLY.includes('fight')) { const e = __stage('ronin', 0, -3); for (const [t, x, z] of [['ronin', 3, 0], ['ronin', -3, 1], ['dancer', 0, 5]]) Enemies.spawn(t, x, z, { spawn: 'none' }); __run(0.4); __auto = true; P.vm = null; P.vGrip = 1; SEC = 'fight';
  const plan = ['Mouse0', 'Mouse0', 'Mouse0', 'KeyD', 'Mouse0', 'ShiftLeft', 'Mouse0', 'Mouse0', 'KeyA', 'Space', 'Mouse0', 'KeyC', 'Mouse0'];
  for (let i = 0; i < 70; i++) { const k = plan[i % plan.length]; if (k === 'KeyD' || k === 'KeyA') { hold(k, true); go(0.4); hold(k, false); } else { tap(k); go(0.25); } if (P.hp < 40) P.hp = P.maxHp; }
  __auto = false; SEC = 'after the fight'; for (const q of Enemies.list) q.alive = false; go(8); }
for (const k of KEYS) hold(k, false);
// the sheet: each section's worst per check
for (const w of Object.values(worst)) window.__cells.push(w.img);
if (window.__cells.length) { const n = window.__cells.length, s = document.createElement('canvas'); s.width = 1800; s.height = Math.ceil(n / 2) * 300; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); window.__cells.forEach((c, i) => g.drawImage(c, (i % 2) * 900, Math.floor(i / 2) * 300)); window.__cells = []; await fetch('/shot?name=va_arms_' + MODE, { method: 'POST', body: s.toDataURL('image/png') }); }
Variant.set('veeMotion', keepV);
const rows = Object.entries(worst).map(([k, w]) => `${k}: ${tally[k]} frames · worst ${w.k} ${w.v} (t ${w.t}, ${w.state}${w.clip ? ' clip ' + w.clip : ''}${w.act ? ' act ' + w.act : ''}, grip ${w.grip}) R bend ${w.aR.bend} tw ${w.aR.tw} · L bend ${w.aL.bend} tw ${w.aL.tw}`);
return { frames: Object.values(tally).reduce((a, b) => a + b, 0), rows, errs: __errs.slice(0, 5) };
