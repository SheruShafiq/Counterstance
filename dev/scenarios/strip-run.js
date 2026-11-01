// From the works' 01:40 save to 03:00 on the old strip, by the player's own keys (HQ's rule, FB-1145: a beat passes only reached from the
// beat before; the roof's end to the works is the hook lane's dev/flight-story.mjs, the cycle by keys): solo, as Vee or Clyde, the stand-in
// beside you. Down the tunnel to her first bad cut, the hold, the talk by holds; the seam; on to the far exit, walked into; the strip's card; out of the
// mouth to the sign, the glance held; then the ruins: up to one of the taken standing still, who wakes, and a fight.
//   node dev/tools/run.mjs dev/scenarios/strip-run.js --size 1280x720 [--arg hero=clyde]
// → dev/shots/striprun_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = { log: [] }, log = (s) => info.log.push(`${Campaign.clockText()} ${Campaign.place} ${s}`);
Settings.set('hero', hero); P.setHero(hero, true);
const shot = async (n) => { await __shot(`striprun_${hero}_${n}`); out.push(n); };
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aimYaw = (x, z) => { Cam.yaw += wrap(Math.atan2(x - Cam.pos.x, z - Cam.pos.z) - camF()) * 0.5; };
const goTo = (x, z, maxS = 25, r = 0.9) => { for (let i = 0; i < maxS * 60; i++) { if (Math.hypot(x - P.x, z - P.z) < r) { hold('KeyW', false); return true; } aimYaw(x, z); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); return false; };
const holdF = (s) => { hold('KeyF', true); __run(s); hold('KeyF', false); __run(0.1); };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const talk = (n = 10) => { for (let i = 0; i < n && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.5); } };
// the save: 01:40, the works' arrival (the flight's end)
Campaign.start({ v: 1, place: 'works', stage: 5, clock: 178800, explore: false, serial: 0 }); __run(1); log('arrive'); await shot('works');
const W = () => Chapter4.scene && Chapter4.scene.f;
goTo(-6, 20, 30, 1.2); goTo(-10.6, 13.2, 20, 0.6); __run(0.4); if (hero === 'clyde') holdF(0.6);
until(() => Dialogue.cur, 10); __run(1.2); await shot('scorch'); info.scorchCine = !!Cam.cine; talk(8);
until(() => W() && W().ph === 'seam', 6); if (hero === 'vee') { goTo(-10.6, 14.4, 10, 0.5); __run(0.3); holdF(0.6); }
until(() => Dialogue.cur, 12); __run(1.2); await shot('seam'); info.seamCine = !!Cam.cine; talk(10);
until(() => W() && W().ph === 'on', 6); log(`talk: ${W() && W().ph}`);
// down the tunnel to the far exit, walked into: on to the strip (FB-1170: no key)
const ex = Campaign.def.exit; for (let i = 0; i < 60 * 60 && Campaign.place === 'works'; i++) { aimYaw(ex[0], ex[1]); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); info.toExit = Campaign.place; __run(0.8); log('strip'); await shot('strip');
info.card = Game.banner && [Game.banner.over, Game.banner.text]; info.obj0 = Campaign.objective();
const F = () => OldStrip.scene && OldStrip.scene.f, sg = Strip.at.sign;
__run(2.6); info.pre = [F() && F().ph, +P.x.toFixed(1), +P.z.toFixed(1)]; aimYaw(sg[0], sg[2]); aimYaw(sg[0], sg[2]); hold('KeyW', true); until(() => F() && F().look, 4); hold('KeyW', false); info.post = [F() && F().ph, F() && F().look && F().look.t, +P.x.toFixed(1), +P.z.toFixed(1)]; __run(1.4); await shot('glance'); info.glanceCine = !!Cam.cine; info.aside = Dialogue.asides[0] && Dialogue.asides[0].text;
until(() => F() && F().ph === 'free', 10); __run(0.5); await shot('free'); info.obj1 = Campaign.objective(); log(`free ${F() && F().ph}`);
// the ruins: the nearest of the taken standing still, walked up to; it wakes; parry what comes, strike back
const still = () => Enemies.list.filter((e) => e.alive && e.still); info.still0 = still().length;
const T = Enemies.list.filter((e) => e.alive && e.y < 1).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
if (T) { goTo(T.x, T.z, 20, 1.8); info.woke = !T.still; __run(0.4); await shot('wake');
  for (let i = 0; i < 60 * 25 && T.alive; i++) { if (P.hp < P.maxHp * 0.5) P.hp = P.maxHp * 0.5; aimYaw(T.x, T.z); if (T.state === 'attack' && T.stateT > 0.12 && T.stateT < 0.3 && !P.parryWin) tap('Mouse2'); else if (i % 12 === 0) tap('Mouse0'); else __run(1 / 60); }
  info.fight = { down: !T.alive, stillLeft: still().length }; __run(0.6); await shot('spar'); }
// on south to the far exit, walked into
// (since 2026-11-01 the far exit, walked into, passes the night: the strip's card at 05:30, back at the mouth; bcast-run.js goes on from there)
const se = Strip.at.exit; info.toSouth = goTo(se[0], se[2] + 4, 60, 1.5); for (let i = 0; i < 60 * 15 && Campaign.clock < CH4.BCAST; i++) { aimYaw(se[0], se[2]); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); __run(1.0); info.card530 = Game.banner && [Game.banner.over, Game.banner.text]; await shot('night');
info.end = { place: Campaign.place, explore: Campaign.explore, clock: Campaign.clockText() };
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
