// The oath's gate (oath.js; HQ, 2026-10-26): a body lying out cold beside the hero, a blow at the hero that passes through its reach, and the
// body's parry: at 0.7 m from four sides (its front, its back, each flank) at three frames (the contact, two frames on, eight on), lying on
// its back and on its side, then from the play camera; and the pose's numbers, measured before anything is looked at: the elbow's bend, the
// arm's reach against its length (the IK never clamped), the wrist (the blade against the forearm), nothing under the ground, the tip's
// distance from the blow's path; the hero unharmed. The body here is the partner's hero figure, laid down through Oath.test, no link
// needed; the co-op step over a real link is dev/oath-coop.mjs.
//   node dev/tools/run.mjs dev/scenarios/oath-gate.js [--arg body=clyde|vee] [--arg sides=back,side] → dev/shots/oath_gate_<side>.png
const P = Player, V3 = THREE.Vector3, BODY = ARGS.body || 'clyde', SIDES = String(ARGS.sides || 'back,side').split(','), out = { errs: [] }, d = (r) => +(r * 57.2958).toFixed(1);
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
// the 0.7 m cells in clay (vee-gate's manner: the surface itself, the parry's own flare and dark kept out of the way); the ground kept, so
// the body is seen lying on it
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#4a4440'); gr.addColorStop(1, '#2a2624'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
let HIDE = []; // (the standing hero and the attacker, out of the close cells: the body's pose alone)
const close = (label, at, from, size = 620) => { const c = R.camera, fx = R.fxGroup.visible, bg = R.bg.clone(), f = World.fogDensity, bl = R.bloom.enabled, fov = c.fov, vis = HIDE.map((o) => o.visible);
  const sf = ['flash', 'redFlash', 'dark', 'chroma', 'blur', 'blink'].map((k) => [k, FX[k]]), lit = FX.lit; for (const [k] of sf) FX[k] = 0; FX.lit = 1; // (the screen's own flash and dark: the play camera's cells keep them)
  HIDE.forEach((o) => { o.visible = false; }); c.fov = 55; c.updateProjectionMatrix(); R.fxGroup.visible = false; World.fogDensity = 0; R.bloom.enabled = false; R.bg.set('#3a3c42');
  c.position.set(at[0] + from[0], at[1] + from[1], at[2] + from[2]); c.lookAt(at[0], at[1], at[2]); c.updateMatrixWorld(); R.scene.overrideMaterial = CLAY; Game.draw(0); R.scene.overrideMaterial = CLAY; HIDE.forEach((o) => { o.visible = false; }); R.render(); __cell(label, at[0], at[1], at[2], size);
  for (const [k, v] of sf) FX[k] = v; FX.lit = lit; HIDE.forEach((o, i) => { o.visible = vis[i]; }); c.fov = fov; c.updateProjectionMatrix(); R.scene.overrideMaterial = null; R.fxGroup.visible = fx; World.fogDensity = f; R.bloom.enabled = bl; R.bg.copy(bg); };
function measure(B, L) {
  const J = B.J, b = B.build, s = B.scale || 1, W = L.W, ua = new V3().subVectors(J.elR, J.shR), fa = new V3().subVectors(J.haR, J.elR), bl = new V3().subVectors(J.tip, J.haR);
  const gy = World.groundAt(B.x, B.z, B.y + 1);
  return { elbow: d(Math.PI - ua.angleTo(fa)), reach: +(new V3().subVectors(J.haR, J.shR).length() / ((b.ua + b.fa) * s)).toFixed(3), wrist: d(fa.angleTo(bl)),
    lowest: +(Math.min(W.haR.y, W.elR.y, W.tip.y, W.shR.y) - gy).toFixed(3), bladeToPath: (() => { const a = W.haR, b2 = W.tip, q = L.arm.at, ab = new V3().subVectors(b2, a), t = clamp01(new V3(q[0] - a.x, q[1] - a.y, q[2] - a.z).dot(ab) / ab.lengthSq()); return +a.clone().addScaledVector(ab, t).distanceTo(new V3(...q)).toFixed(3); })(), raise: d(new V3().subVectors(J.haR, J.shR).angleTo(new V3().subVectors(J.hip, J.neck))) };
}
// --arg part=cost (at the phone's size, --size 852x393): a body lying and parrying every 0.4 s against the same body standing while the hero
// parries the same blows herself (the parry's own effects on both sides), in turns of 60 frames, every frame timed with gl.finish
if (ARGS.part === 'cost') {
  __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Dojo.clear();
  P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; Cam.yaw = Math.PI; Cam.pitch = 0.2; __run(0.3);
  const H = HEROES.clyde, B = { hero: 'clyde', def: H, build: H.build, scale: 1, x: P.x + 0.95, y: P.y, z: P.z + 0.35, yaw: Math.PI * 0.5, state: 'dead', time: 0, vx: 0, vz: 0, out: true, anim: { pose: copyPose(A.STANCE) }, J: newJoints(), fig: new HeroFigure(H.build, H.look, { rim: '#ffc2d2', weapon: 'katana', accessories: ['headband'] }) };
  B.fig.setVisible(true); Oath.test = B; __run(1); const e = Enemies.spawn('ronin', P.x + 0.4, P.z + 2.3, { spawn: 'drop' }); __run(0.8); e.cooldown = 99;
  const g = R.renderer.getContext(), on = [], off = [], blow = () => Combat.strike({ src: e, kind: 'melee', weight: 'light', dmg: 0, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: P.y + 1.3, fz: e.z });
  for (let turn = 0; turn < 10; turn++) for (const [list, down] of [[on, true], [off, false]]) { B.out = down; for (let i = 0; i < 60; i++) { P.hp = P.maxHp; e.state = 'idle'; place(-95, 7, 0); if (i % 24 === 0) { if (down) blow(); else Combat.parry({ src: e, kind: 'melee', weight: 'light', dmg: 0, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: P.y + 1.3, fz: e.z }); } const t0 = performance.now(); if (!down) { solveRig(B, B.J); B.fig.update(B.J, B); } __run(1 / 60); g.finish(); list.push(performance.now() - t0); } } // (standing, it is drawn as the partner's render draws it, once a frame)
  const st = (ms) => { const s = ms.slice().sort((a, b) => a - b); return { p50: +s[Math.floor(0.5 * (s.length - 1))].toFixed(2), mean: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(3) }; };
  out.cost = { lyingAndParrying: st(on), standing: st(off), size: [R.w, R.h], parries: Oath.count };
  return out;
}
for (const side of SIDES) {
  try {
    __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Dojo.clear();
    P.setHero(BODY === 'clyde' ? 'vee' : 'clyde', true); place(-95, 7, 0); P.yaw = 0; P.vx = P.vz = 0; P.hp = P.maxHp; Cam.yaw = Math.PI; Cam.pitch = 0.2; __run(0.4); FX.reset();
    if (Oath.test) { Oath.test.fig.setVisible(false); Oath.clear(); }
    // the body: the partner's own hero figure, as co-op draws it (net.js Partner.useFig), down (its eyes out: dress.js reads state 'dead')
    const H = HEROES[BODY], B = { hero: BODY, def: H, build: H.build, scale: 1, x: P.x + 0.95, y: P.y, z: P.z + 0.35, yaw: Math.PI * 0.5, state: 'dead', time: 0, vx: 0, vz: 0, out: true, oathSide: side,
      anim: { pose: copyPose(A.STANCE) }, J: newJoints(), fig: new HeroFigure(H.build, H.look, { rim: '#ffc2d2', weapon: 'katana', accessories: ['headband'] }) };
    B.fig.setVisible(true); Oath.test = B;
    for (let i = 0; i < 90; i++) __run(1 / 60); // (down: the kneel, then it lies)
    const L = Oath.bodies.get(B); if (!L || L.u < 0.99) throw Error(`the body did not lie down (u ${L && L.u})`);
    const e = Enemies.spawn('ronin', P.x + 0.4, P.z + 2.3, { spawn: 'drop' }); __run(0.8); e.state = 'idle'; e.cooldown = 99;
    const hp0 = P.hp, n0 = Oath.count, r = Combat.strike({ src: e, kind: 'melee', weight: ARGS.weight || 'medium', dmg: 12, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: P.y + 1.3, fz: e.z });
    const m = L.arm ? measure(B, L) : null, at = L.arm ? [L.W.elR.x, L.W.elR.y, L.W.elR.z] : [P.x, P.y + 1, P.z]; // (the views on the raised arm's elbow)
    HIDE = [P.fig.group, e.fig && e.fig.group].filter(Boolean);
    out[side] = { result: r, parried: Oath.count - n0, pose: m };
    const Bw = [B.x, B.y + 0.3, B.z], fr = Math.atan2(at[0] - Bw[0], at[2] - Bw[2]); // (the four sides about the contact: toward the body, away, and each flank)
    const sides4 = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => [Math.sin(fr + a) * 0.7, 0.15, Math.cos(fr + a) * 0.7]);
    const shots = [];
    for (const [k, f] of [[0, 'contact'], [2, '+2 frames'], [8, '+8 frames']]) {
      if (k) for (let i = 0; i < k - (shots.length ? [0, 2][shots.length - 1] : 0); i++) __run(1 / 60); shots.push(k);
      sides4.forEach((o, i) => close(`${side} · ${f} · ${['body side', 'flank R', 'far side', 'flank L'][i]} 0.7 m`, at, o));
      const hp = [L.W.hip.x, L.W.hip.y + 0.3, L.W.hip.z]; close(`${side} · ${f} · whole, 2.6 m`, hp, [Math.sin(fr + Math.PI / 2) * 2.6, 0.5, Math.cos(fr + Math.PI / 2) * 2.6], 700);
    }
    __run(0.5); out[side].hpAfter = P.hp; out[side].unharmed = P.hp >= hp0;
    // the play camera, a moment after
    Cam.yaw = Math.PI; Cam.pitch = 0.22; for (let i = 0; i < 6; i++) __run(1 / 60); const r2 = Combat.strike({ src: e, kind: 'melee', weight: 'medium', dmg: 12, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: P.y + 1.3, fz: e.z });
    Game.draw(0); __cell(`${side} · play camera · contact`, P.x + 0.5, P.y + 0.8, P.z + 0.3, 900); __run(2 / 60); Game.draw(0); __cell(`${side} · play camera · +2`, P.x + 0.5, P.y + 0.8, P.z + 0.3, 900);
    for (let i = 0; i < 6; i++) __run(1 / 60); Game.draw(0); __cell(`${side} · play camera · +8`, P.x + 0.5, P.y + 0.8, P.z + 0.3, 900); out[side].second = r2;
    __cell(`${side} · (blank)`, P.x, P.y, P.z, 10); __cell(`${side} · (blank)`, P.x, P.y, P.z, 10);
    await __sheet(`oath_gate_${BODY}_${side}`, 5);
    e.alive = false; e.dispose && e.dispose();
  } catch (e) { out.errs.push(`${side}: ${e && e.stack || e}`); }
}
// nothing while both stand: the body up, the same blow is the hero's to answer
try { Oath.test.out = false; __run(0.1); const e = Enemies.spawn('ronin', P.x + 0.4, P.z + 2.3, { spawn: 'drop' }); __run(0.8); e.state = 'idle'; e.cooldown = 99; const n0 = Oath.count; Combat.strike({ src: e, kind: 'melee', weight: 'light', dmg: 1, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: P.y + 1.3, fz: e.z }); out.standing = { parried: Oath.count - n0 }; } catch (e) { out.errs.push(`standing: ${e}`); }
Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]);
out.harness = __errs.slice(0, 3);
return out;
