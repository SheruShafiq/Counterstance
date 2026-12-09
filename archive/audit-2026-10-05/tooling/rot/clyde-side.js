const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Clyde from the side through ordinary play (CS-005): idle, run, run-shoot, jump-shoot, slide, reload, a guarding swordsman, a parry, a Counter
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; Player.setHero('clyde', true); place(-95, 7, Math.PI); __run(0.4); __camSide(4.2, 1.3);
let k = 0; const cell = (l) => { if (k++ < 40) __cell(l, P.x, P.y + 1, P.z, 330); };
const e = Enemies.spawn('ronin', P.x, P.z - 9, { spawn: 'none' }); e.hp = e.maxHp = 1e4; e.cooldown = 99; __run(0.2); P.hardLock = P.target = e;
const seg = (name, sec, every, fn) => __run(sec, (i) => { if (fn) fn(i); if (i % every === 0) cell(`${name} ${(i / 60).toFixed(1)}`); });
seg('idle', 0.4, 12);
hold('KeyA', true); seg('run', 0.5, 10); const h0 = e.hp; seg('run+shoot', 0.8, 8, (i) => { if (i % 12 === 0) tap('Mouse0'); }); hold('KeyA', false);
const guardedDmg = Math.round(h0 - e.hp);
tap('Space'); seg('jump+shoot', 0.7, 7, (i) => { if (i === 10) tap('Mouse0'); });
seg('land', 0.3, 15); hold('KeyA', true); __run(0.3); tap('KeyC'); seg('slide', 0.5, 10); hold('KeyA', false);
P.gun.ammo = 0; tap('Mouse0'); seg('reload', 1.3, 13);
e.cooldown = 0; let parries = 0; const c0 = Combat.stats.parries; seg('parry', 2, 10, (i) => { if (i % 8 === 0) tap('Mouse2'); }); parries = Combat.stats.parries - c0; e.cooldown = 99;
Combat.debt = 13; hold('KeyE', true); seg('gather', 0.8, 20); hold('KeyE', false); __run(0.4); const form = P.gun.form;
seg('form', 1.2, 12, (i) => { if (i % 50 === 5) tap('Mouse0'); });
__cam(null); await __sheet('clyde_side', 8);
return { guardedDmg, parries, form, errs: __errs.slice(0, 3) };
