// Chapter 5, 18:17: "The whole crowd turns at once." From the 18:10 save, out onto the fight floor: the clock's 18:17, the turn rolling from
// the centre of town up the road (frames as it goes), the fight (the bot's blows aren't this run's question: they're cut down by script in
// turn), its end, the card where they'll sit. The tick timed through the fight's peak. Solo, as Vee or Clyde.
//   node dev/tools/run.mjs dev/scenarios/turn-run.js --size 1280x720 [--arg hero=clyde] → dev/shots/turn_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = { ms: [] };
Settings.set('hero', hero); P.setHero(hero, true); PG.invulnerable = true; store.set('roadWoke', null);
const shot = async (n) => { await __shot(`turn_${hero}_${n}`); out.push(n); };
const F = () => Road.scene && Road.scene.f;
Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH5.LEG3, explore: false, serial: 0 }); __run(2);
for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1);
P.x = 0; P.z = -20; P.y = World.groundAt(0, -20, 1); P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(0.5); info.turn = [F().ph, Campaign.clockText()]; await shot('1817');
// the held look down the road as it starts (1, 2 and 3 s in), then home; the fight with the mass closing at 10 and 20 s, the tick measured
__run(0.5); await shot('look1'); __run(1); await shot('look2'); __run(1); await shot('look3'); info.turnedAt3 = Road.scene.crowd.filter((w) => w.turned).length;
for (let i = 0; i < 600 && F().ph !== 'fight'; i++) __run(1 / 60); info.ph = F().ph; __run(1.5); await shot('home');
__run(8); await shot('fight10'); { const tick = () => { let t = 0; for (let i = 0; i < 120; i++) { const t0 = performance.now(); __run(1 / 60); t += performance.now() - t0; Game.draw && Game.draw(0); } return +(t / 120).toFixed(2); }; const a = tick(), C0 = Road.scene.crowd, vis = C0.map((w) => w.fig.group.visible); for (const w of C0) w.fig.group.visible = false; for (const K of Object.values(CastFar.kinds)) if (K.pin) K.pin.mesh.visible = false; Road.scene.crowd = []; const b = tick(); Road.scene.crowd = C0; C0.forEach((w, i) => (w.fig.group.visible = vis[i])); for (const K of Object.values(CastFar.kinds)) if (K.pin) K.pin.mesh.visible = true; info.ms.push({ at: 'fight, the mass closing', crowd: a, none: b, alive: Enemies.list.filter((e) => e.alive).length }); } // (the fight's tick with the crowd against the same fight with the crowd list emptied)
__run(6); await shot('fight20'); info.ring = Road.scene.crowd.filter((w) => w.ground && !w.gone && Math.hypot(w.x - TownArt.LINE.turn[0], w.z - TownArt.LINE.turn[1]) < CH5.RING + 1).length;
// cut down in turn till the end
for (let i = 0; i < 60 * 240 && F().ph === 'fight'; i++) { if (i % 30 === 0) for (const e of Enemies.list) if (e.alive && e.road && Math.random() < 0.5) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1 / 60); }
info.kills = F().kills; info.end = [F().ph, Campaign.clockText()]; info.obj = Campaign.objective();
const q = TownArt.LINE.seats[0]; P.x = q[0] + 0.6; P.z = q[1] + 1.2; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; __run(1.2); info.card = Game.banner && [Game.banner.over, Game.banner.text]; await shot('card');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
