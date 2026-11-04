// The connectors (CS-029, SEAMLESS stage 4, HQ 2026-11-04): every kind built in an emptied copy of the line (a demo yard, the patch's only
// caller until the seamless lane's airlocks exist), each from the play camera on A's side looking in, at the landmark both ways along the
// cross leg (the swap: neither opening in view), from B's side looking back; and by the numbers: the S's centre line walkable, every
// sight line from within 2 m of the landmark to either opening blocked.
//   node dev/tools/run.mjs handoff/2026-11-04-connectors/conn-sheet.js --size 1280x720 [--arg hero=clyde] [--arg only=vestibule]
await import('/dev/drive.js');
const P = Player, hero = ARGS.hero || 'vee', out = {}; Settings.set('hero', hero); P.setHero(hero, true); Settings.set('perfHud', false); PG.invulnerable = true;
// the yard: the line's 86 x 220 emptied (its own build skipped), the connectors in two rows inside its bounds
const KINDS = Object.keys(TownArt.CONNECT), at = (i) => i < 4 ? [-36 + 22 * i, 80] : [-30 + 22 * (i - 4), 10];
const ln = TownArt.lineNight; TownArt.lineNight = function (G, L) { this.demo = KINDS.map((k, i) => ({ k, ...this.connector(k, ...at(i), 0) })); };
const d = TOMBAUGH.find((t) => t.id === 'line'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'line', stage: 0, clock: d.clock }); __run(0.5);
for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(0.5);
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const look = (x, z, tx, tz) => { P.x = x; P.z = z; P.y = Math.max(0, World.groundAt(x, z, 2)); P.vx = P.vz = 0; P.yaw = Math.atan2(tx - x, tz - z); Cam.pitch = 0.04;
  for (let i = 0; i < 90; i++) { Cam.yaw += wrap(Math.atan2(tx - Cam.pos.x, tz - Cam.pos.z) - camF()) * 0.3; P.x = x; P.z = z; __run(1 / 60); } Game.banner = null; __run(0.1); };
const blocked = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); const h = World.raycast(a[0], a[1], a[2], dx / L, dy / L, dz / L, L - 0.3); return !!h; };
for (const c of TownArt.demo) {
  if (ARGS.only && ARGS.only !== c.k) continue;
  const C = TownArt.CONNECT[c.k], [x0, z0] = at(KINDS.indexOf(c.k)), [lx, lz] = c.landmark, [ox, oz] = c.out, r = {};
  // the centre line: in, across, out
  const line = [[x0, z0 - 0.5], [x0, z0 - C.L1 - C.W / 2], [x0 + C.L2, z0 - C.L1 - C.W / 2], [ox, oz + 0.5]]; let stuck = 0;
  for (let s = 0; s < line.length - 1; s++) for (let t = 0; t <= 1; t += 0.05) { const px = line[s][0] + (line[s + 1][0] - line[s][0]) * t, pz = line[s][1] + (line[s + 1][1] - line[s][1]) * t; if (World.solidAt(px, 1, pz) || World.solidAt(px, 0.4, pz)) stuck++; }
  r.stuck = stuck;
  // the swap, as the camera sees it: the player crossing the landmark (and a metre either side) either way, the play camera 4.5 m behind
  // and 2.2 m up looking the way they go (55 degrees either side, wider than the frame); no opening's corner or middle, 1 and 3 m up, in view
  let seen = 0; const ops = [[x0, z0 + 0.1], [ox, oz - 0.1]], fwdOf = (dir) => [dir, 0];
  for (const dir of [1, -1]) for (const off of [-1, 0, 1]) { const px = lx + off, cx = px - dir * 4.5, cam = [cx, 2.2, lz];
    for (const [qx, qz] of ops) for (const du of [-C.W / 2 + 0.3, 0, C.W / 2 - 0.3]) for (const y of [1, 3]) { const o = [qx + du, Math.min(y, C.H - 0.3), qz], vx = o[0] - cam[0], vz = o[2] - cam[2];
      const ang = Math.acos((vx * dir) / Math.hypot(vx, vz)); if (ang < 55 * Math.PI / 180 && !blocked(cam, o)) seen++; } }
  r.seen = seen; out[c.k] = r;
  look(x0, z0 + 6, x0, z0 - 6); await __shot(`conn_${hero}_${c.k}_in`);
  look(lx - 1.5, lz, lx + 6, lz); await __shot(`conn_${hero}_${c.k}_landfwd`);
  look(lx + 1.5, lz, lx - 6, lz); await __shot(`conn_${hero}_${c.k}_landback`);
  look(ox, oz - 6, ox, oz + 6); await __shot(`conn_${hero}_${c.k}_out`);
}
await Promise.all(window.__shots || []); return { out, demo: TownArt.demo.map((c) => [c.k, c.landmark.map((v) => +v.toFixed(1)), c.out.map((v) => +(+v).toFixed(1)), c.spots.length]), errs: __errs.slice(0, 5) };
