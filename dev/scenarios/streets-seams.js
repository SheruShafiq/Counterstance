// The first hour's two seams (HQ 2026-11-01, the first-hour playthrough) and the Long Streets' line from the bike (CS-029): out of home by its
// back way, walking the playthrough's line from the room to the way out (0, -35.8); the Long Streets' pocket at z -70 walked through at x 14.4;
// the 00:52 flight's Long Streets leg ridden by the stand-in's driving, a frame where it passes each run of the movement line, and its crashes.
//   node dev/tools/run.mjs dev/scenarios/streets-seams.js --size 1280x720 → dev/shots/seam_*.png
await import('/dev/drive.js');
const P = Player, o = {}; P.setHero('vee', true); PG.invulnerable = true; Settings.set('perfHud', false);
// (on the floor: place() stands you on the highest ground, home's roof deck at 8 m)
const walk = (x, z, tx, tz, sec) => { place(x, z, 0); P.y = World.groundAt(x, z, 1.5); __run(0.2); const y0 = P.y; let t = 0; trace(sec, (i) => { Cam.yaw = 0; const dx = tx - P.x, dz = tz - P.z; hold('KeyW', dz < -0.5); hold('KeyS', dz > 0.5); hold('KeyA', dx < -0.4); hold('KeyD', dx > 0.4); t = i / 60; return Math.hypot(dx, dz) < 1; }); for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) hold(k, false); return { t: +t.toFixed(1), at: [+P.x.toFixed(1), +P.z.toFixed(1)], y0: +y0.toFixed(2) }; };
const h = TOMBAUGH.find((t) => t.id === 'home'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'home', stage: 0, clock: h.clock || 86400 }); __run(0.3);
o.homeFromRoom = walk(0.8, -6, 0, -35.8, 20); o.homeFromShelves = walk(13.6, -6, 0, -35.8, 20);
place(0.5, 5, 0); P.y = World.groundAt(0.5, 5, 1.5); trace(0.8, () => { Cam.yaw = 0; Cam.pitch = 0.1; }); Game.banner = null; await __shot('seam_home_backway');
const a = TOMBAUGH.find((t) => t.id === 'approach'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'approach', stage: 0, clock: a.clock || 86400 }); __run(0.3);
o.street70 = walk(14.4, -60, 14.4, -80, 12);
// the bike: the story's flight from the roof (flight-ride.js's), its Long Streets leg only
const L0 = Partner.local; Partner.local = { active: false, on() {}, off() {} }; o.crashes = 0;
Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(0.3); Cycle.flight(); __run(1.2); Cam.pitch = 0.18; o.crashAt = []; Cycle.on('crash', () => { o.crashes++; o.crashAt.push([+P.x.toFixed(1), +P.z.toFixed(1)]); });
const at = [[-131, 'bay'], [-104, 'escape'], [121, 'bay2'], [150, 'escape2'], [222, 'front']], got = {}; o.bike = []; let stall = 0;
hold('KeyW', true);
for (let i = 0; i < 60 * 90 && Campaign.place === 'approach'; i++) {
  if (P.state !== 'ride' && Cycle.trip && i % 20 === 0) { hold('KeyF', true); __run(2 / 60); hold('KeyF', false); }
  Cycle.botDrive = true; if (Cycle.bike && P.state === 'ride') Cam.yaw += wrapAngle(Cycle.bike.yaw + Math.PI - Cam.yaw) * 0.06;
  __run(1 / 60);
  // (the stand-in's scripted driving stalls in the street's middle on HEAD too, against a barricade: lifted past it to z 95 when it does)
  if (Cycle.bike && P.state === 'ride' && Math.abs(Cycle.bike.v) < 1 && P.z > -90 && P.z < 95) { const b = Cycle.bike; stall = (stall || 0) + 1; if (stall > 60) { b.x = 0; b.z = 95; b.yaw = 0; b.y = b.gy = World.groundAt(0, 95, 3); stall = 0; o.lifted = (o.lifted || 0) + 1; } } else stall = 0;
  for (const [z, n] of at) if (!got[n] && P.z > z + 6) { got[n] = 1; Game.draw(1 / 60); await __shot('seam_bike_' + n); o.bike.push([n, +P.x.toFixed(1), +P.z.toFixed(1), Cycle.bike && +Math.abs(Cycle.bike.v).toFixed(1)]); }
}
Cycle.botDrive = false; hold('KeyW', false); o.leftStreet = Campaign.place; o.end = [+P.x.toFixed(1), +P.z.toFixed(1), P.state, Cycle.bike && +Math.abs(Cycle.bike.v).toFixed(1), Cycle.story && +Cycle.story.u.toFixed(2)]; Partner.local = L0; if (Cycle.story) { Cycle.story = null; Cycle.stop(); }
await Promise.all(window.__shots || []); o.errs = __errs.slice(0, 5); return o;
