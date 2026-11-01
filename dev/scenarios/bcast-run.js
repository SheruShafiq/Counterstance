// Day 3 05:30, the broadcast, reached by play from the strip's 03:00 save (HQ's rule, FB-1145): out of the mouth, the glance, down the strip
// to the far exit walked into (the night passes: the strip's card at 05:30, back at the tunnel's mouth), up the north stair onto the bridge,
// Clyde's mesh as a walk-and-talk, the clock held on "We'll have that.", the save, and down to the mouth: DAY 3 · 06:17 · TO BE CONTINUED. Solo, as Vee or Clyde, the stand-in beside you.
//   node dev/tools/run.mjs dev/scenarios/bcast-run.js --size 1280x720 [--arg hero=clyde] → dev/shots/bcast_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = { log: [] }, log = (s) => info.log.push(`${Campaign.clockText()} ${Campaign.place} ${s}`);
Settings.set('hero', hero); P.setHero(hero, true);
const shot = async (n) => { await __shot(`bcast_${hero}_${n}`); out.push(n); };
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aimYaw = (x, z) => { Cam.yaw += wrap(Math.atan2(x - Cam.pos.x, z - Cam.pos.z) - camF()) * 0.5; };
const goTo = (x, z, maxS = 25, r = 0.9, stop = () => false) => { for (let i = 0; i < maxS * 60; i++) { if (Math.hypot(x - P.x, z - P.z) < r || stop()) { hold('KeyW', false); return true; } aimYaw(x, z); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); return false; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const F = () => OldStrip.scene && OldStrip.scene.f;
PG.invulnerable = true; // (the taken still stand on the way; a wake on the walk is the player's, not this run's question)
// the save: 03:00, the strip's arrival
Campaign.start({ v: 1, place: 'strip', stage: 5, clock: 183600, explore: false, serial: 0, got: ['grapple', 'chargedJump', 'bigAir', 'lance', 'dive'] }); __run(1); log('arrive');
goTo(Strip.at.sign[0], Strip.at.sign[2], 8, 0.8); until(() => F() && F().ph === 'free', 12); log(`glance done: ${F() && F().ph}`); info.obj0 = Campaign.objective();
// down the strip to the far exit, beside the pylons (x -3), walked into
goTo(-3, 60, 30, 1.5); goTo(-3, -70, 60, 1.5); info.label = Campaign.action();
const ex = Campaign.def.exit; for (let i = 0; i < 60 * 15 && Campaign.clock < 192000; i++) { aimYaw(ex[0], ex[1]); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false);
__run(0.8); log('05:30'); info.card = Game.banner && [Game.banner.over, Game.banner.text]; info.ph0 = F() && F().ph; info.at0 = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)]; await shot('card');
__run(2.5); info.obj1 = Campaign.objective(); await shot('far_end');
// up: the north stair (x 15, its foot at z 84, its head 8.4 m up at z 68.5), walked, and along onto the bridge at z 60
goTo(15, 85, 12, 0.8); goTo(15, 70, 12, 0.8); info.top = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)];
// the gap from the stair's head (z 68.5) to the bridge (z 62): a running jump, the double jump over it
{ let j = 0, dj = 0; for (let i = 0; i < 240 && !(P.onGround && P.z < 62.5 && P.y > 7); i++) { aimYaw(14, 58); hold('KeyW', true); if (!j && P.z < 69) { j = 1; tap('Space'); } else if (j && !dj && !P.onGround && P.vy < 1) { dj = 1; tap('Space'); } else __run(1 / 60); } hold('KeyW', false); }
info.jumped = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)]; if (P.y > 7) goTo(14, 60.2, 4, 0.6);
info.up = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)]; Cam.pitch = 0;
if (ARGS.upto === 'climb') { await shot('up'); return { out, info, errs: __errs.slice(0, 5) }; }
if (P.y > 7) goTo(2, 60, 8, 0.8); info.onBridge = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)];
until(() => F() && F().ph === 'mesh', 4); log(`talk: ${F() && F().ph}`); __run(2.5); await shot('talk'); info.talkCine = !!Cam.cine; info.aside = Dialogue.asides[0] && Dialogue.asides[0].text;
until(() => F() && F().clk, 40); __run(1.0); info.clk = !!(F() && F().clk); info.clkCine = !!Cam.cine; await shot('clock');
until(() => F() && F().ph === 'back', 10); log(`after: ${F() && F().ph}`); info.obj2 = Campaign.objective(); info.saved = (() => { const s = store.get(Campaign.SAVE, null); return s && [s.place, Campaign.clockText(s.clock)]; })();
info.mate = OldStrip.scene && OldStrip.scene.mate ? [+OldStrip.scene.mate.x.toFixed(1), +OldStrip.scene.mate.y.toFixed(1), +OldStrip.scene.mate.z.toFixed(1)] : null;
// back down the stair to the mouth
goTo(14, 60.5, 6, 0.8); goTo(15, 69, 6, 0.8); goTo(15, 85, 12, 0.8); goTo(0, 87.5, 15, 1.2); __run(1); info.cont = Game.banner && [Game.banner.over, Game.banner.text]; await shot('mouth');
__run(1.5); info.held = !!(Game.banner && Game.banner.strip); tap('Space'); __run(0.3); info.released = !(Game.banner && Game.banner.strip);
// a reload of the save: back at the far end, the talk not again
Campaign.start(store.get(Campaign.SAVE, null)); __run(1); info.reload = [F() && F().ph, Campaign.clockText(), +P.z.toFixed(1)];
info.end = { place: Campaign.place, explore: Campaign.explore, clock: Campaign.clockText() };
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
