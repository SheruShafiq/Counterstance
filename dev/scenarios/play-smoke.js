// A short smoke of the moves a cleanup can break, played through the game's own inputs on the GPU, every console error counted
// (2026-12-10, the Try options cleanup). Each case reports what it saw and the sounds that played (Sound.* by name).
//   node dev/tools/run.mjs dev/scenarios/play-smoke.js [--arg cases=boot,pull,cast,slide,veeHit,clydeHit]
// boot: Clyde's boot (hKick) into a swordsman · pull: his Counter at 12 Weight (PULL) on one at 7 m · cast: the cast's people (an enemy and
// a townsperson on their cast bodies) · slide: Clyde runs and slides · veeHit / clydeHit: a cut / a blast landing on a swordsman
await import('/dev/drive.js');
const CASES = String(ARGS.cases || 'boot,pull,cast,slide,veeHit,clydeHit').split(','), out = {}, P = Player;
const snd = []; { let depth = 0; for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function' && !/^(ctx|deep|init|prepare|unlock|resume|now|bake|setPulse|tickAmbience|setAmbience|step|footstep|wind|_)/.test(k)) { const fn = Sound[k];
  Sound[k] = function (...a) { if (!depth) snd.push(k + (k === 'say' ? ':' + a[0] : '')); depth++; try { return fn.apply(this, a); } finally { depth--; } }; } }
const fresh = (hero) => { Game.startPlayground(9); __run(0.3); for (const e of Enemies.list) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; P.setHero(hero, true); place(-95, 7, Math.PI); P.yaw = 0; __run(0.3); snd.length = 0; };
const dummy = (type, dz) => { const e = Enemies.spawn(type, P.x, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; e.yaw = Math.PI; return e; };
const sounds = () => [...new Set(snd)].slice(0, 24);
for (const c of CASES) {
  try {
    if (c === 'boot') { fresh('clyde'); const e = dummy('ronin', 2.2); __run(0.1); const h = e.hp; P.startAttack('hKick', null); __run(0.7);
      out.boot = { dmg: Math.round(h - e.hp), keyT3: A.hKick.keys[3].t, sounds: sounds() }; }
    if (c === 'pull') { fresh('clyde'); const e = dummy('ronin', 7); __run(0.1); Combat.debt = 13; const h = e.hp; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false); __run(0.3);
      const got = P.pull ? 'pull' : P.gun && P.gun.form; for (let i = 0; i < 600 && P.pull; i++) __run(1 / 60); out.pull = { got, dmg: Math.round(h - e.hp), sounds: sounds() }; }
    if (c === 'cast') { fresh('vee'); const e = Enemies.spawn('brute', P.x, P.z + 5, { spawn: 'none', boss: true, bossId: 'hal' }); e.cooldown = 99; const w = Cast.person('townsfolk', P.x + 3, P.z + 4, 0, { seed: 21 }); __run(0.6);
      out.cast = { hal: e.fig && e.fig.constructor.name, verts: e.fig && e.fig.verts, townsperson: w && w.fig && w.fig.constructor.name }; e.alive = false; e.dispose(); if (w && w.fig) w.fig.dispose(); }
    if (c === 'slide') { fresh('clyde'); hold('KeyW', true); __run(0.8); const st = []; tap('KeyC'); for (let i = 0; i < 40; i++) { __run(1 / 60); if (!st.includes(P.state)) st.push(P.state); } hold('KeyW', false); __run(0.5);
      out.slide = { states: st, sounds: sounds() }; }
    if (c === 'veeHit') { fresh('vee'); const e = dummy('ronin', 2.2); __run(0.1); const h = e.hp; for (let i = 0; i < 3; i++) { tap('Mouse0'); __run(0.35); } out.veeHit = { dmg: Math.round(h - e.hp), sounds: sounds() }; }
    if (c === 'clydeHit') { fresh('clyde'); const e = dummy('ronin', 4); __run(0.2); const h = e.hp; for (let i = 0; i < 2; i++) { tap('Mouse0'); __run(0.7); } out.clydeHit = { dmg: Math.round(h - e.hp), sounds: sounds() }; }
  } catch (err) { out[c] = { threw: String(err && err.stack || err).slice(0, 400) }; }
}
return { out, errs: __errs.slice(0, 8) };
