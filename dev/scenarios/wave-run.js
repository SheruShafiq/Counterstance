// Day 3 06:17, the wave (CS-030), reached by play from 05:30's save (05:34, the talk done): back into the tunnel's mouth, the strip's card at
// 06:17, the two of them in the warm dark facing out; the bed and the ripple's rings counted as they play, one of the taken past the mouth's light,
// and DAY 3 · 08:00 · TO BE CONTINUED. --arg out=1: step out onto the strip at 10 s, the taken there come.
//   node dev/tools/run.mjs dev/scenarios/wave-run.js --size 1280x720 [--arg hero=clyde] [--arg out=1] → dev/shots/wave_<hero>[_out]_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = { log: [] }, tag = `wave_${hero}${ARGS.out ? '_out' : ''}`, log = (s) => info.log.push(`${Campaign.clockText()} ${s}`);
Settings.set('hero', hero); P.setHero(hero, true);
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); };
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aimYaw = (x, z) => { Cam.yaw += wrap(Math.atan2(x - Cam.pos.x, z - Cam.pos.z) - camF()) * 0.5; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const F = () => OldStrip.scene && OldStrip.scene.f, said = []; { const s0 = Sound.say; Sound.say = function (n, o) { if (n === 'wave_scream') said.push({ t: +(OldStrip.scene ? OldStrip.scene.T : 0).toFixed(1), bed: !!(o && o.bed), d: o && o.d, pan: o && +(o.pan || 0).toFixed(2) }); return s0.apply(this, arguments); }; }
PG.invulnerable = !!ARGS.out;
Campaign.start({ v: 1, place: 'strip', stage: 5, clock: 192840, explore: false, serial: 0, got: [] }); __run(1); log(`arrive ${F().ph}`); info.obj0 = Campaign.objective();
// back into the mouth, walked
for (let i = 0; i < 60 * 12 && Campaign.clock < 195000; i++) { aimYaw(0, 92); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); __run(0.6);
info.card = Game.banner && [Game.banner.over, Game.banner.text]; log(`in ${F().ph}`); info.at = [+P.x.toFixed(1), +P.z.toFixed(1)]; await shot('card');
P.yaw = Math.PI; __run(2.5); info.obj1 = Campaign.objective(); await shot('hide');
if (ARGS.out) { until(() => F().T > 10, 20); hold('KeyW', true); for (let i = 0; i < 60 * 3; i++) { aimYaw(0, 70); __run(1 / 60); } hold('KeyW', false); __run(1.5); info.awake = Enemies.list.filter((e) => e.alive && !e.still).length; await shot('out'); }
until(() => F().passer && F().passer.x < 2, 30); __run(0.2); info.passer = F().passer && [+F().passer.x.toFixed(1), +F().passer.z.toFixed(1), !!F().passer.still]; await shot('passer');
until(() => F().T > 30, 20); await shot('near');
if (!ARGS.out) { until(() => F().cont, 20); __run(0.5); info.cont = Game.banner && [Game.banner.over, Game.banner.text]; await shot('end'); tap('Space'); __run(0.3); info.released = !(Game.banner && Game.banner.strip); }
info.rings = said.filter((s) => !s.bed).length; info.beds = said.filter((s) => s.bed).length; info.said = said.slice(0, 14); info.end = [F().ph, Campaign.clockText()];
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
