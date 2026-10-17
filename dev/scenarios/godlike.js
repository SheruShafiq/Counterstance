// "mid testing she suddenly became this godlike figure" (the user, 2026-10-17): Vee lit solid white in the Playground, and stayed so.
// Each event of ordinary Playground testing, then 2 s of standing, and what her materials hold: the hit flash (uHit), the rim, the
// world light (uLit), the parry's light (uFlashI), the suit's lines; the worst value of each after it settles.
// Her look in the user's screenshot is reproduced by holding the parry's light at ~7-10 in its warm white beside her (a grey fill, a
// thick glowing rim, the ground lit), or less closely by the hit flash (uHit) held at 0.35-1; no event here holds either (the check
// 'godlike' in dev/checks.js). If it happens again: ` saves the moment, and a moment replays exactly (js/replay.js).
//   node dev/tools/run.mjs dev/scenarios/godlike.js
Game.startPlayground(9); __run(0.5); if (Player.hero !== 'vee') Player.setHero('vee', true); __run(0.5);
const F = () => Player.fig, read = () => { const ms = F().mats, U = (k) => Math.max(...ms.map((m) => m.uniforms[k] ? +m.uniforms[k].value : 0));
  return { hit: +U('uHit').toFixed(3), rimI: +U('uRimI').toFixed(3), lit: +U('uLit').toFixed(3), flashI: +U('uFlashI').toFixed(3), lineI: +U('uLineI').toFixed(3), iframes: +Player.iframes.toFixed(2), state: Player.state, vis: Player.visible, pos: [Player.x, Player.y, Player.z, Player.vx, Player.vy, Player.vz].map((v) => +(+v).toFixed(2)), errs: window.__errs.length }; };
const out = { rest: read(), after: {} };
const settle = (name) => { __run(2); out.after[name] = read(); };
for (let i = 0; i < 20; i++) { PG.addWeight(); __run(0.05); } settle('G x20');
const e = Enemies.spawn('ronin', Player.x + 2, Player.z, { spawn: 'none' }); e.cooldown = 0; __run(0.1);
tap('Mouse2'); __run(0.5); settle('parry press');
tap('Mouse0'); __run(0.3); tap('Mouse0'); __run(0.3); settle('attacks');
hold('KeyE', true); __run(0.3); hold('KeyE', false); settle('gather cancelled');
Player.takeHit({ dmg: 5, fx: Player.x + 1, fz: Player.z, friendly: true }); __run(0.1); settle('hit taken');
for (const x of Enemies.list) if (x.alive) x.takeHit({ dmg: 9999, dir: [1, 0], power: 2, kind: 'cut' }); settle('kill');
if (typeof Time !== 'undefined' && Time.freeze) Time.freeze(0.2); settle('freeze');
Player.setHero('clyde'); __run(0.5); Player.setHero('vee'); settle('swap');
out.errs = window.__errs.slice(0, 3);
return out;
