// CS-234: compare visual support against authored motion, then inspect ordinary combat from multiple views.
// --arg mode=A|B|C --arg hero=vee|clyde --arg shots=1. The probe is isolated; the fight keeps guards, AI and cooldowns.
const mode = ARGS.mode || 'B', hero = ARGS.hero || 'vee';
Variant.set('embodiedMotion', mode); Variant.set('embodiedImpact', ARGS.impact || 'A'); Variant.set('embodiedMaterials', ARGS.materials || 'A');
Game.startPlayground(9); __run(0.3); Player.setHero(hero, true); place(-95, 7, 0);
const draw = R.render; if (!ARGS.shots) R.render = () => {};
const e = { x: -95, y: Player.y, z: 7, yaw: 0, vx: 0, vy: 0, vz: 0, onGround: true, scale: 1, build: BUILD[hero], hero, state: 'attack', anim: new Animator(), J: newJoints() };
copyPose(A.STANCE, e.anim.pose); solveRig(e, e.J); Embodied.step(e, 1 / 120);
const clip0 = hero === 'vee' ? A.slash1 : A.hKick; e.anim.play(clip0); let before = 0, after = 0, contact = null, supportFrames = 0, anchor = null, rawAnchor = null;
const frames = [], cells = [];
function xray(label, J, origin, front = false) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 330; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 320, 330);
  const point = v => [160 + (front ? -(v.x - origin.x) : v.z - origin.z) * 110, 292 - (v.y - origin.y) * 110];
  const line = (col, names) => { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); names.forEach((n, i) => { const v = point(J[n]); i ? g.lineTo(...v) : g.moveTo(...v); }); g.stroke(); };
  line('#fc6d55', ['ftR', 'knR', 'hpR', 'hip', 'neck', 'shR', 'elR', 'haR']); line('#589dff', ['ftL', 'knL', 'hpL', 'hip', 'neck', 'shL', 'elL', 'haL']);
  line('#ebe3d0', ['hip', 'neck', 'head']); line('#ffcb69', ['pom', 'haR', 'tip']); g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 8, 18); cells.push(c);
}
for (let i = 0; i < 60; i++) {
  const dt = 1 / 120; e.vz = i < 22 ? 2.4 : 0; e.z += e.vz * dt; e.anim.update(dt, e); solveRig(e, e.J); Embodied.step(e, dt);
  const s = e.embodied, F = s && s.foot;
  if (F && s.support > 0.999) {
    const j = s.joints['ft' + F], raw = e.J['ft' + F]; if (!anchor) { anchor = j.clone(); rawAnchor = raw.clone(); }
    before = Math.max(before, raw.distanceTo(rawAnchor)); after = Math.max(after, j.distanceTo(anchor)); supportFrames++;
  }
  if (Math.abs(e.anim.clipT - strikeT(clip0)) < 1 / 120) contact = { error: s ? s.contactError : 0, time: e.anim.clipT };
  if ([3, 8, 15, 24, 40, 59].includes(i)) {
    frames.push({ time: e.anim.clipT, support: s ? s.support : 0, hipOffset: s ? s.joints.hip.distanceTo(e.J.hip) : 0 });
    if (ARGS.shots) { const o = { x: e.x, y: e.y, z: 7 }; xray(`${mode} authored ${(e.anim.clipT * 1000).toFixed(0)}ms`, e.J, o); xray(`${mode} visual`, Embodied.joints(e), o); }
  }
}
if (ARGS.shots) { window.__cells = cells; await __sheet(`embodied_${hero}_${mode}_support`, 6); }
// Actual fight. No guard overrides, no auto-parry and no invulnerability. Captures are evidence of scripted play, not a taste verdict.
Game.startPlayground(9); __run(0.3); Player.setHero(hero, true); place(-95, 7, 0);
const foe = Enemies.spawn('ronin', -95, 4.8, { spawn: 'none' });
const out = { mode, hero, supportFrames, authoredSlipCm: before * 100, visualSlipCm: after * 100, contact, frames };
const fight = { minHp: Player.hp, minFoeHp: foe.hp, parries: 0, bodyFrames: 0 }; const answer = Combat.answer; Combat.answer = function (...a) { fight.parries++; return answer.apply(this, a); };
if (ARGS.shots) {
  R.render = draw; window.__cells = [];
  for (let i = 0; i < 24; i++) {
    if (i % 3 === 0) tap('Mouse0'); if (i % 4 === 0) tap('Mouse2');
    __run(0.18, () => { fight.minHp = Math.min(fight.minHp, Player.hp); fight.minFoeHp = Math.min(fight.minFoeHp, foe.hp); if (foe.inBody()) fight.bodyFrames++; });
    if (i % 2) continue;
    const P = Player, v = i < 12 ? -1.2 : 0.3; __cam([P.x + Math.sin(v) * 4, P.y + 2, P.z + Math.cos(v) * 4], [P.x, P.y + 0.9, P.z]); Game.draw(0);
    __cell(`${mode} play ${i}`, P.x, P.y + 1, P.z, 380);
  }
  await __sheet(`embodied_${hero}_${mode}_play`, 4);
}
R.render = draw; out.errors = __errs; Combat.answer = answer; out.fight = { ...fight, hp: Player.hp, foeHp: foe.hp }; return out;
