// The first hour's seams in their real places (docs/SEAMLESS.md; dev/refs/lanes/2026-11-06-seamless.md): the club's vestibule built into the
// Long Streets' end (A) and the club's start (B), seen from the play camera on the way in, at its landmark both ways and on the way out, in
// each place; and by the numbers: the way through walkable in both, nothing of the place standing in it, and the landmarks' offset.
//   node dev/tools/run.mjs dev/scenarios/seam-look.js --size 1280x720 [--arg hero=clyde] [--arg noshots=1]
await import('/dev/drive.js');
const P = Player, hero = ARGS.hero || 'vee', out = {}; Settings.set('hero', hero); P.setHero(hero, true); Settings.set('perfHud', false); PG.invulnerable = true;
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const look = (x, z, tx, tz) => { P.x = x; P.z = z; P.y = Math.max(0, World.groundAt(x, z, 2)); P.vx = P.vz = 0; P.yaw = Math.atan2(tx - x, tz - z); Cam.pitch = 0.04;
  for (let i = 0; i < 90; i++) { Cam.yaw += wrap(Math.atan2(tx - Cam.pos.x, tz - Cam.pos.z) - camF()) * 0.3; P.x = x; P.z = z; __run(1 / 60); } Game.banner = null; __run(0.1); };
const walk = (c) => { let stuck = 0, low = 0; const pts = []; for (let k = 0; k + 1 < c.path.length; k++) { const [ax, az] = c.path[k], [bx, bz] = c.path[k + 1], L = Math.hypot(bx - ax, bz - az);
  for (let s = 0.4; s < L - 0.1; s += 0.25) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; if (World.solidAt(x, 1, z) || World.solidAt(x, 0.4, z)) { stuck++; pts.push([+x.toFixed(1), +z.toFixed(1)]); } if (World.groundAt(x, z, 2) < -0.2) low++; } }
  return { stuck, low, at: pts.slice(0, 6) }; };
const go = (id, clock) => Campaign.start({ v: 1, place: id, stage: 0, clock, explore: false, serial: Campaign.serial, got: [] });
for (const [id, clock, side] of [['approach', 87000, 'a'], ['club', 87360, 'b']]) {
  go(id, clock); __run(0.5); for (const e of Enemies.list) if (e.alive) e.alive = false;
  const c = side === 'a' ? TownArt.seamA : TownArt.seamB; if (!c) { out[id] = 'no connector'; continue; }
  const [p0, p1] = [c.path[0], c.path[c.path.length - 1]], lm = c.landmark;
  out[id] = { landmark: lm.map((v) => +v.toFixed(2)), out: c.out.map((v) => +v.toFixed(2)), ends: [p0, p1].map((p) => p.map((v) => +v.toFixed(1))), ...walk(c) };
  if (ARGS.noshots) continue;
  const [ax, az] = p0, [bx, bz] = p1;
  look(ax, az + 6, ax, az - 4); await __shot(`seam_${hero}_${id}_in`);
  look(lm[0], lm[1] + 1.5, lm[0], lm[1] - 6); await __shot(`seam_${hero}_${id}_landfwd`);
  look(lm[0], lm[1] - 1.5, lm[0], lm[1] + 6); await __shot(`seam_${hero}_${id}_landback`);
  look(bx, bz + 1, bx, bz - 8); await __shot(`seam_${hero}_${id}_out`);
}
if (out.approach && out.club && out.approach.landmark) out.offset = [out.club.landmark[0] - out.approach.landmark[0], out.club.landmark[1] - out.approach.landmark[1]];
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
