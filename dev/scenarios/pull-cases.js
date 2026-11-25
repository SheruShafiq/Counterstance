// Clyde's PULL (js/pull.js) through its edge cases, headless: each case starts the Counter and runs it out, then checks he is free
// again, the world's clock back to pace, his own clock off, no enemy left held on the chain. Prints a row per case.
//   node dev/tools/anim-film.mjs is for looking; this is for checking: node dev/scenarios/pull-cases.mjs
const out = [];
Sound.init(); Sound.setVolume(0); await Samples.load(); await Samples.decode(); // (a running context, nothing out of the speakers: the takes are played for real)
const fresh = (k) => { if (Player.pull) Pull.abort(Player); Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Player.setHero('clyde', true); place(-95, 7, 0); __run(0.3); Combat.debt = 14; Player.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = -0.2; };
const foe = (type, dz, dx = 0) => { const P = Player, e = Enemies.spawn(type, P.x + dx, P.z - dz, { spawn: 'none' }); e.cooldown = 99; e.guards = () => false; e.hp = e.maxHp = 400; return e; };
const run = (name, setup, during) => {
  let err = null, maxT = 0, phases = new Set(), hits = 0; const e0 = Samples.n || 0;
  try {
    fresh(); const ctx = setup() || {}; __run(0.2);
    Gun.startForm('kagura', ctx.level || 1);
    for (let i = 0; i < 420; i++) { __run(1 / 60); if (Player.pull) phases.add(Player.pull.phase); if (during) during(i, ctx); if (Player.pull && Player.pull.phase === 'hang' && i % 12 === 0) tap('Mouse0'); maxT = i; if (!Player.pull && i > 10) break; }
    __run(1);
  } catch (x) { err = String(x.stack || x).slice(0, 300); }
  const held = Enemies.list.filter((q) => q.pulled || q.noPhys && q.state !== 'splat').length;
  out.push({ name, ok: !err && Player.state !== 'pull' && !Player.pull && Time.slow > 0.99 && !Time.ownClock && !held, state: Player.state, slow: +Time.slow.toFixed(2), own: Time.ownClock, held, phases: [...phases].join('>'), frames: maxT, sounds: (Samples.n || 0) - e0, err });
};
run('ronin at 7 m', () => { foe('ronin', 7); });
run('wall between', () => { foe('ronin', 7); World.raycast0 = World.raycast0 || World.raycast; World.raycast = (x, y, z, dx, dy, dz, L) => (L > 2 ? { d: 2 } : World.raycast0(x, y, z, dx, dy, dz, L)); });
World.raycast = World.raycast0;
run('ronin at 1.8 m (no hook)', () => { foe('ronin', 1.8); });
run('nobody', () => {});
run('brute at 6 m', () => { foe('brute', 6); });
run('three in a row', () => { foe('ronin', 6); foe('ronin', 6.5, 1.2); foe('gunner', 7, -1.4); });
run('level 3', () => { foe('ronin', 8); return { level: 3 }; });
run('killed on the chain', () => { const e = foe('ronin', 9); return { e }; }, (i, c) => { if (i === 14 && c.e.alive) c.e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); });
run('hero changed mid-move', () => { foe('ronin', 7); }, (i) => { if (i === 40) Player.setHero('vee', true); });
run('dies mid-hang', () => { foe('ronin', 7); }, (i) => { if (Player.pull && Player.pull.phase === 'hang' && Player.hp > 0) { Player.hp = 1; Player.state = 'dead'; } });
run('Spree option (A)', () => { foe('ronin', 7); Variant.set('cPull', 'A'); });
out[out.length - 1].spree = Player.gun && Player.gun.form === 'spree';
Variant.set('cPull', 'B');
return out;
