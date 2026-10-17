// CS-234: a controlled contact sheet, then ordinary combat with guards/AI/cooldowns intact.
Variant.set('embodiedMotion', ARGS.mode || 'B'); Variant.set('embodiedImpact', 'B');
Game.startPlayground(9); __run(.3); Dojo.clear(); Player.setHero('vee', true); place(-95, 7, 0);
const P = Player, result = { probe: [], play: {} }; P.yaw = 0;
const foe = Enemies.spawn('ronin', P.x, P.z + 1.8, { spawn: 'none' }); foe.state = 'idle'; foe.y = P.y; foe.yaw = 0; foe.animate(.1);
P.state = 'attack'; P.attack = { def: ATTACKS.s3, hits: new Set(), t: 0 }; P.anim.play(A.thrust); P.embodied = null;
window.__cells = [];
function xray(label, front, target = foe) {
  const c = document.createElement('canvas'); c.width = 420; c.height = 350; const g = c.getContext('2d');
  g.fillStyle = '#0b0d12'; g.fillRect(0, 0, c.width, c.height);
  const xy = v => [100 + (front ? -(v.x - P.x) : v.z - P.z) * 100, 302 - (v.y - P.y) * 100];
  const rig = (J, color, alpha) => {
    g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = 2.5;
    for (const path of [['ftR', 'knR', 'hpR', 'hip', 'neck', 'shR', 'elR', 'haR'], ['ftL', 'knL', 'hpL', 'hip', 'neck', 'shL', 'elL', 'haL'], ['neck', 'head'], ['haR', 'tip']]) {
      g.beginPath(); path.forEach((n, i) => { const p = xy(J[n]); i ? g.lineTo(...p) : g.moveTo(...p); }); g.stroke();
    }
  };
  rig(target.J, '#8f9caf', .4); rig(Embodied.joints(target), '#73bcff', 1); rig(P.J, '#eee4d1', .4); rig(Embodied.joints(P), '#ffb94c', 1);
  g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 10, 20); g.fillText('grey: raw  amber/blue: both corrected', 10, 40); window.__cells.push(c);
}
for (let i = 0; i < 40; i++) {
  P.anim.update(1 / 120, P); solveRig(P, P.J); Embodied.step(P, 1 / 120); Game.draw(0);
  if ([5, 11, 15, 20, 35].includes(i)) {
    result.probe.push({ ms: (i + 1) * 1000 / 120, authoredGap: ContactRig.surface(P.J, foe), visualGap: ContactRig.surface(Embodied.joints(P), foe), correction: P.embodied.contact.applied });
    xray(`${Math.round((i + 1) * 1000 / 120)} ms side`, false); xray(`${Math.round((i + 1) * 1000 / 120)} ms front`, true);
  }
}
await __sheet('embodied_target_xray', 5);
// Read the scene at real game timings; no overrides of guards, health, attack windows or cooldowns.
for (const hero of ['vee', 'clyde']) {
  Game.startPlayground(9); __run(.3); Dojo.clear(); Player.setHero(hero, true); place(-95, 7, 0);
  const e = Enemies.spawn('ronin', -95, 5.3, { spawn: 'none' }); __run(.5);
  const hp = P.hp, foeHp = e.hp, metrics = { contactFrames: 0, bindFrames: 0, maxWrist: 0 }; window.__cells = [];
  hold('KeyW', true); __run(.3);
  for (let i = 0; i < 36; i++) {
    if (i === 20) hold('KeyW', false);
    if (i < 20 || i % 3 === 0) tap('Mouse0'); if (i >= 20 && i % 7 === 3) tap('Mouse2');
    __run(.12, () => { const c = P.embodied?.contact; if (c?.applied > .001) { metrics.contactFrames++; metrics.maxWrist = Math.max(metrics.maxWrist, c.applied); } if (c?.bindAge < .12) metrics.bindFrames++; });
    if (i % 3 !== 0) continue;
    const a = i < 18 ? -1.2 : .35; __cam([P.x + Math.sin(a) * 4, P.y + 2, P.z + Math.cos(a) * 4], [P.x, P.y + .9, P.z]);
    Game.draw(0); __cell(`${hero} ${i * 120} ms`, P.x, P.y + .9, P.z, 360);
  }
  hold('KeyW', false);
  metrics.heroDamage = hp - P.hp; metrics.enemyDamage = foeHp - e.hp; result.play[hero] = metrics;
  await __sheet(`embodied_target_play_${hero}`, 4); __cam(null);
}
// React to incoming attacks by pressing the normal input in its grace window, never by granting a parry.
Game.startPlayground(9); __run(.3); Dojo.clear(); P.setHero('vee', true); place(-95, 7, 0);
const parryFoe = Enemies.spawn('ronin', -95, 5, { spawn: 'none' }), parryXrays = []; window.__cells = [];
const parry = { presses: 0, answered: 0, aimed: 0, maxWrist: 0 }, answer = Combat.answer;
Combat.answer = function (...args) { const r = answer.apply(this, args); parry.answered++; if (ContactRig.parryActive) parry.aimed++; return r; };
try {
  let seen = 0;
  for (let i = 0; i < 720; i++) {
    __run(1 / 60); if (Combat.pending.length) { Input.press('parry'); parry.presses++; }
    parry.maxWrist = Math.max(parry.maxWrist, P.embodied?.contact.applied || 0);
    if (parry.answered <= seen) continue; seen = parry.answered;
    const a = seen % 2 ? -1.2 : .35;
    __cam([P.x + Math.sin(a) * 3.7, P.y + 1.9, P.z + Math.cos(a) * 3.7], [P.x, P.y + 1, P.z]);
    for (let f = 0; f < 3; f++) { Game.draw(0); __cell(`parry ${seen} +${f * 40}ms`, P.x, P.y + 1, P.z, 360); xray(`parry ${seen} +${f * 40}ms`, seen % 2 === 0, parryFoe); parryXrays.push(window.__cells.pop()); __run(.04); }
  }
  result.parry = parry; await __sheet('embodied_target_parry', 3); window.__cells = parryXrays; await __sheet('embodied_target_parry_xray', 3); __cam(null);
} finally { Combat.answer = answer; }
return result;
