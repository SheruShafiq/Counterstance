// Clyde played like a player would (CS-005 bug hunt): idle, run, shoot moving, jump-shoot, dash, slide, reload, get attacked, Counter
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; Player.setHero('clyde', true); place(-95, 7, Math.PI); __run(0.4);
let k = 0; const log = []; const cell = (l) => { if (k++ < 48) __cell(l, P.x, P.y + 1.1, P.z, ARGS.z || 560); };
const e = Enemies.spawn('ronin', P.x + 2, P.z - 9, { spawn: 'none' }); e.hp = e.maxHp = 1e4; __run(0.2);
const seg = (name, sec, every, fn) => __run(sec, (i) => { if (fn) fn(i); if (i % every === 0) cell(`${name} ${(i / 60).toFixed(2)}`); if (__errs.length) log.push(name + ': ' + __errs[0].slice(0, 120)); });
seg('idle', 0.6, 15);
hold('KeyW', true); seg('run', 0.6, 12); seg('run+shoot', 0.8, 8, (i) => { if (i % 12 === 0) tap('Mouse0'); }); hold('KeyW', false);
tap('Space'); seg('jump+shoot', 0.8, 8, (i) => { if (i % 15 === 5) tap('Mouse0'); });
seg('land', 0.3, 10);
hold('KeyD', true); tap('ShiftLeft'); seg('dash', 0.4, 8); hold('KeyD', false);
hold('KeyW', true); __run(0.3); tap('KeyC'); seg('slide', 0.6, 10, (i) => { if (i === 15) tap('Mouse0'); }); hold('KeyW', false);
P.gun.ammo = 1; tap('Mouse0'); __run(0.2); tap('Mouse0'); seg('reload', 1.4, 10);
e.cooldown = 0; seg('attacked', 2.5, 10, (i) => { if (i % 6 === 0) tap('Mouse2'); });
Combat.debt = 13; hold('KeyE', true); seg('gather', 0.9, 15); hold('KeyE', false); seg('form', 1.2, 12, (i) => { if (i % 30 === 10) tap('Mouse0'); });
await __sheet('clyde_play', 8);
return { log: [...new Set(log)], errs: __errs.slice(0, 5), state: P.state, ammo: P.gun.ammo, form: P.gun.form, smearOn: P.smear.mesh.visible, katanaVisible: P.fig.weaponParts.some((w) => w.g.visible) };
