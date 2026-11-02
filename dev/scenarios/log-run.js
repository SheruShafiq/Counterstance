// Day 3 08:00, where it went wrong, reached by play from the 06:17 save: hidden in the mouth through the wave, on to 08:00; HOLD F (as Vee
// beside Clyde, as Clyde in the mouth); the module's log as a walk-and-talk, the held shot on his face with the lens's lines, Vee's "Rafe.",
// the glide home; the save, and the far exit's 10:30 card. Solo, as Vee or Clyde, the stand-in beside you. The sheet's frames.
//   node dev/tools/run.mjs dev/scenarios/log-run.js --size 1280x720 [--arg hero=clyde] → dev/shots/log_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = { log: [] }, log = (s) => info.log.push(`${Campaign.clockText()} ${Campaign.place} ${s}`);
Settings.set('hero', hero); P.setHero(hero, true);
const shot = async (n) => { await __shot(`log_${hero}_${n}`); out.push(n); };
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aimYaw = (x, z) => { Cam.yaw += wrap(Math.atan2(x - Cam.pos.x, z - Cam.pos.z) - camF()) * 0.5; };
const goTo = (x, z, maxS = 25, r = 0.9) => { for (let i = 0; i < maxS * 60; i++) { if (Math.hypot(x - P.x, z - P.z) < r) { hold('KeyW', false); return true; } aimYaw(x, z); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); return false; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const F = () => OldStrip.scene && OldStrip.scene.f, line = () => Dialogue.asides[0] && Dialogue.asides[0].text;
PG.invulnerable = true;
// --arg at=far3: the far exit at 03:00 (no 08:00 code runs there), to see the place's own look at the spot of the 10:30 card
if (ARGS.at === 'far3') { Campaign.start({ v: 1, place: 'strip', stage: 5, clock: 183600, explore: false, serial: 0 }); __run(1); P.x = 0; P.z = -76; P.y = World.groundAt(0, -76, 1); P.yaw = Math.PI; Cam.yaw = 0; __run(1.5); for (const e of Enemies.list) if (e.alive && !e.still) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1.5); await shot('far0300'); await Promise.all(window.__shots); return { out, info: { at: [P.x, P.y, P.z], clock: Campaign.clockText() }, errs: __errs.slice(0, 5) }; }
// the 06:17 save, in the mouth: the wave waited out
Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.WAVE, explore: false, serial: 0, got: ['grapple', 'chargedJump', 'bigAir', 'lance', 'dive'] }); __run(1); log('06:17');
until(() => Campaign.clockText() === '08:00', 60); __run(0.6); log(`morning: ${F() && F().ph}`); info.obj0 = Campaign.objective(); await shot('0800');
__run(2.4); await shot('mouth');
// HOLD F: as Vee, beside him
if (hero === 'vee') { const C = OldStrip.hero('clyde'); goTo(C.x + 1.2, C.z, 6, 0.6); }
info.offer = Dialogue.offerOn && Dialogue.offerOn.label; hold('KeyF', true); __run(0.25); await shot('hold'); __run(0.8); hold('KeyF', false); log(`asked: ${F() && F().ph}`);
__run(2.0); await shot('talk'); info.talk = line();
until(() => line() === 'There was one. Six weeks ago.', 30); __run(1.2); await shot('lens'); info.lensCine = !!Cam.cine;
until(() => line() === 'Operator credentials: R. Okafor.', 30); __run(1.4); await shot('okafor');
until(() => line() === 'Rafe.', 20); __run(0.6); await shot('rafe'); info.rafeCine = !!Cam.cine;
until(() => F() && F().lens && F().lens.done, 20); __run(0.3); await shot('glide'); __run(1.2); await shot('home');
until(() => F() && F().ph === 'onward', 40); info.obj1 = Campaign.objective(); info.saved = (() => { const s = store.get(Campaign.SAVE, null); return s && [s.place, Campaign.clockText(s.clock)]; })();
// the far exit (z -80): down the strip, beside the pylons
goTo(-3, 60, 30, 1.5); goTo(-3, -70, 60, 1.5); goTo(0, -80, 10, 1.2); info.foughtAt = Enemies.list.filter((e) => e.alive && !e.still).length; for (const e of Enemies.list) if (e.alive && !e.still) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(2.5); // (the ones the walk woke: the player's fight, cut short here)
info.card = Game.banner && [Game.banner.over, Game.banner.text]; await shot('far');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
