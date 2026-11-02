// Day 3 10:30, the port, reached by play from the 08:04 save: the strip's far exit, the port at 10:30, up the hall to Rafe on the west seats
// (12:14), the talk, the lounge's clock (12:16), his eyes at 12:17, the fight (fought by the bot's blows, cut short), down, the tickets, the
// four lines, the save, the gates' 13:00 card. Solo, as Vee or Clyde, the stand-in beside you. The sheet's frames.
//   node dev/tools/run.mjs dev/scenarios/port-run.js --size 1280x720 [--arg hero=clyde] → dev/shots/port_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = { log: [] }, log = (s) => info.log.push(`${Campaign.clockText()} ${Campaign.place} ${s}`);
Settings.set('hero', hero); P.setHero(hero, true);
const shot = async (n) => { await __shot(`port_${hero}_${n}`); out.push(n); };
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aimYaw = (x, z) => { Cam.yaw += wrap(Math.atan2(x - Cam.pos.x, z - Cam.pos.z) - camF()) * 0.5; };
const goTo = (x, z, maxS = 25, r = 0.9) => { for (let i = 0; i < maxS * 60; i++) { if (Math.hypot(x - P.x, z - P.z) < r) { hold('KeyW', false); return true; } aimYaw(x, z); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); return false; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const F = () => Port.scene && Port.scene.f, line = () => Dialogue.asides[0] && Dialogue.asides[0].text;
PG.invulnerable = true;
// the 08:04 save, at the strip's far exit: walked into, on to the port
Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.LOG + 240, explore: false, serial: 0, got: ['grapple', 'chargedJump', 'bigAir', 'lance', 'dive'] }); __run(1);
for (const e of Enemies.list) if (e.alive) e.still = true;
P.x = 0; P.z = -74; P.y = World.groundAt(0, -74, 1); __run(0.3); info.label = Campaign.action(); for (let i = 0; i < 60 * 8 && Campaign.place !== 'port'; i++) { aimYaw(0, -90); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false);
__run(0.8); log(`arrived ${F() && F().ph}`); info.obj0 = Campaign.objective(); await shot('arrive');
// up the hall to the west seats
goTo(-6, 26, 30, 1.2); await shot('see'); goTo(-14, 16.2, 20, 0.6); __run(1.6); log(`found ${F() && F().ph}`); await shot('found');
until(() => line() === 'You sold the key.', 20); __run(1.0); await shot('talk');
until(() => /jar/.test(line() || ''), 40); __run(1.5); await shot('jar');
until(() => F() && F().q && F().q.k === 'clock', 40); __run(1.6); await shot('clock'); info.clockCine = !!Cam.cine; info.c16 = Campaign.clockText();
until(() => /depot build/.test(line() || ''), 30); __run(1.2); await shot('update');
until(() => F() && F().q && F().q.k === 'face', 10); __run(0.8); await shot('blue'); info.c17 = Campaign.clockText();
until(() => F() && F().ph === 'fight' && F().rafeE, 6); __run(1.5); await shot('fight'); info.boss = F().rafeE && [F().rafeE.type, +(F().rafeE.hp).toFixed(1)];
// the fight cut short (the bot's blows aren't this run's question): a few cuts, then down
{ const e = F().rafeE; for (let i = 0; i < 8 && e && e.alive; i++) { e.takeHit({ dmg: e.maxHp * 0.2, dir: [0, 1], power: 1, kind: 'slash' }); __run(0.4); } }
until(() => F() && F().ph === 'down', 6); __run(1.2); await shot('down'); __run(2.0); await shot('brown');
until(() => F() && F().ph === 'after', 8); __run(0.6); info.obj1 = Campaign.objective(); await shot('after');
if (hero === 'vee') { const t = F().tix[0].position; goTo(t.x, t.z + 0.8, 8, 0.6); hold('KeyF', true); __run(1.0); hold('KeyF', false); } else { const t = F().tix[0].position; goTo(t.x + 1.5, t.z + 1.5, 8, 0.8); }
until(() => F() && F().took, 15); __run(1.0); await shot('tickets'); info.closing = line();
until(() => F() && F().ph === 'end', 30); info.saved = (() => { const s = store.get(Campaign.SAVE, null); return s && [s.place, Campaign.clockText(s.clock)]; })(); info.obj2 = Campaign.objective();
goTo(0, -40, 30, 1.5); goTo(0, -53, 10, 1.2); __run(1); info.card = Game.banner && [Game.banner.over, Game.banner.text]; await shot('gates');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
