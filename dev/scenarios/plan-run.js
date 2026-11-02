// Day 3 13:00, the plan, by play from the 12:30 save: toward the gates (13:00), the five lines as they walk, "I'm fine.", the save, the gates'
// 15:00 card. Solo, as Vee or Clyde. --arg flick=1 stages the co-op tell on Clyde's frame at "I'm fine." (it fires only in co-op, on his
// machine), to show what his player sees.
//   node dev/tools/run.mjs dev/scenarios/plan-run.js --size 1280x720 [--arg hero=clyde] [--arg flick=1] → dev/shots/plan_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = {};
Settings.set('hero', hero); P.setHero(hero, true); PG.invulnerable = true;
const shot = async (n) => { await __shot(`plan_${hero}_${n}`); out.push(n); };
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aimYaw = (x, z) => { Cam.yaw += wrap(Math.atan2(x - Cam.pos.x, z - Cam.pos.z) - camF()) * 0.5; };
const goTo = (x, z, maxS = 25, r = 0.9, stop = () => false) => { for (let i = 0; i < maxS * 60; i++) { if (Math.hypot(x - P.x, z - P.z) < r || stop()) { hold('KeyW', false); return true; } aimYaw(x, z); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); return false; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const F = () => Port.scene && Port.scene.f, line = () => Dialogue.asides[0] && Dialogue.asides[0].text;
Campaign.start({ v: 1, place: 'port', stage: 5, clock: PORT.END, explore: false, serial: 0 }); __run(1.5); info.obj0 = Campaign.objective();
const G = PORT.GATES; goTo(G[0], G[2] + 20, 40, 1.5); await shot('toward');
goTo(G[0], G[2] + 3, 20, 1.0, () => F().ph === 'plan'); hold('KeyW', false); __run(0.8); info.clock = Campaign.clockText(); await shot('1300');
until(() => line() === 'Through the quarantine line.', 30); __run(0.8); await shot('line');
until(() => line() === 'I\'m fine.', 30); __run(0.5); if (ARGS.flick) for (const [k, dt] of [['a', 0.02], ['b', 0.06], ['c', 0.17]]) { ClydeTell.flickAt = Time.real - dt + 1 / 60; __run(1 / 60); await shot('fine_' + k); } else await shot('fine');
until(() => F().ph === 'gone', 20); info.obj1 = Campaign.objective(); info.saved = (() => { const s = store.get(Campaign.SAVE, null); return s && Campaign.clockText(s.clock); })();
P.x = G[0]; P.z = G[2] + 1; P.vx = P.vz = 0; __run(1.2); info.card = Game.banner && [Game.banner.over, Game.banner.text]; await shot('gates');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
