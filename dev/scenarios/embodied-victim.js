// CS-234: real hit routes and a controlled heavy-brace ladder; no authored poses changed.
Settings.v.motionFx = ARGS.motion ?? 1;
if (ARGS.victim === 0) Reactive.victimScale = () => 0; // isolated comparison: leave other motion effects and their cosmetic random stream alone
const result = { throws: [], brace: [], play: {} };
Game.startPlayground(9); __run(.3); Dojo.clear(); Player.setHero('vee', true); place(-95, 7, 0);
const P = Player;
for (const type of ['ronin', 'brute']) {
  const e = Enemies.spawn(type, P.x + 3, P.z, { spawn: 'none' }); e.hp = e.maxHp = 1000; e.cooldown = 99; __run(.1);
  e.takeHit({ dmg: 10, kind: 'slash', power: 2.5, dir: [0, 1] }); e.takeThrow();
  result.throws.push({ type, state: e.state, vx: e.vx, vy: e.vy, vz: e.vz, spin: e.tumble?.w || 0 });
  __run(.4); e.alive = false;
}
Dojo.clear(); P.state = 'free'; P.onGround = true; P.vx = P.vz = 0; P.anim.setProc(() => basePose()); P.embodied = null;
for (let n = 0; n < 3; n++) {
  Embodied.receive(P, 0, 1, 2.5, .65, true);
  const samples = [];
  for (let i = 0; i < 35; i++) { P.anim.update(1/60, P); solveRig(P, P.J); Embodied.step(P, 1/60); Game.draw(0); samples.push({ t: (i+1)/60, hip: Embodied.joints(P).hip.y - P.y, dip: Embodied.pose(P).hy - P.anim.pose.hy, head: Embodied.pose(P).hdP }); }
  result.brace.push(samples);
}
for (const hero of ['vee', 'clyde']) {
  Game.startPlayground(9); __run(.3); Dojo.clear(); P.setHero(hero, true); place(-95, 7, 0);
  const e = Enemies.spawn('gunner', -95, hero === 'vee' ? 5.5 : 4, { spawn: 'none' });
  const states = {}; let ink = 0; const orig = FX.ink; FX.ink = function (...args) { ink++; return orig.apply(this,args); };
  try {
    for (let i=0; i<180; i++) { if(i%24===0) tap('Mouse0'); __run(1/60); states[e.state]=(states[e.state]||0)+1; }
  } finally { FX.ink = orig; }
  result.play[hero] = { states, ink, heroHP:P.hp, enemyHP:e.hp };
}
return result;
