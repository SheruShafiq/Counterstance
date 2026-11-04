// The connectors (CS-029, SEAMLESS stage 4, HQ 2026-11-04): every kind built in an emptied copy of the line (a demo yard, the patch's only
// caller until the seamless lane's airlocks exist), each from the play camera on A's side looking in, at the landmark both ways along the
// cross leg (the swap: neither opening in view), from B's side looking back; and by the numbers: the S's centre line walkable, every
// sight line from within 2 m of the landmark to either opening blocked.
//   node dev/tools/run.mjs handoff/2026-11-04-connectors/conn-sheet.js --size 1280x720 [--arg hero=clyde] [--arg only=vestibule]
await import('/dev/drive.js');
const P = Player, hero = ARGS.hero || 'vee', out = {}; Settings.set('hero', hero); P.setHero(hero, true); Settings.set('perfHud', false); PG.invulnerable = true;
// the yard: the line's 86 x 220 emptied (its own build skipped), the connectors in two rows inside its bounds
const KINDS = Object.keys(TownArt.CONNECT), at = (i) => i < 4 ? [-36 + 22 * i, 80] : [-30 + 22 * (i - 4), 10];
const ln = TownArt.lineNight; TownArt.lineNight = function (G, L) { this.demo = KINDS.map((k, i) => ({ k, ...this.connector(k, ...at(i), 0) })); if (ARGS.bcheck) this.demoB = this.demo.map((c) => ({ k: c.k, ...this.connector(c.k, c.out[0], c.out[1], 0, 'b') })); };
if (ARGS.bcheck) ARGS.only = 'none';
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
  // the swap, as the camera sees it (the seamless lane: the boom about 5 m behind and 2-3 m up, lagging on turns): the camera anywhere on
  // the way within 6 m of the landmark, either way, looking along the way; no opening's corner or middle (1 and 3 m up) in a 55-degree
  // cone, and no sky over the walls (rays at 5 to 25 degrees up across the cone must meet the connector within 40 m)
  const path = [[x0, z0], [x0, z0 - C.L1 - C.W / 2], [x0 + C.L2, z0 - C.L1 - C.W / 2], [ox, oz]], segL = path.slice(1).map((p2, k) => Math.hypot(p2[0] - path[k][0], p2[1] - path[k][1])), tot = segL.reduce((a2, b2) => a2 + b2, 0);
  const atS = (sA) => { let k = 0; while (k < segL.length - 1 && sA > segL[k]) { sA -= segL[k]; k++; } const t = Math.min(1, sA / segL[k]), a2 = path[k], b2 = path[k + 1]; return [a2[0] + (b2[0] - a2[0]) * t, a2[1] + (b2[1] - a2[1]) * t, (b2[0] - a2[0]) / segL[k], (b2[1] - a2[1]) / segL[k]]; };
  const sLm = segL[0] + segL[1] / 2; let seen = 0, sky = 0; const ops = [[x0, z0 + 0.1], [ox, oz - 0.1]];
  for (const dir of [1, -1]) for (let back = 0; back <= 6; back += 1) { const [cx, cz, tx, tz] = atS(sLm - dir * back), fx = tx * dir, fz = tz * dir, cam = [cx, 2.6, cz];
    for (const [qx, qz] of ops) for (const du of [-C.W / 2 + 0.3, 0, C.W / 2 - 0.3]) for (const y of [1, 3]) for (const ax of [0, 1]) { const o = ax ? [qx, Math.min(y, C.H - 0.3), qz + du] : [qx + du, Math.min(y, C.H - 0.3), qz], vx = o[0] - cam[0], vz = o[2] - cam[2];
      if ((vx * fx + vz * fz) / Math.hypot(vx, vz) > Math.cos(55 * Math.PI / 180) && !blocked(cam, o)) seen++; }
    for (const el of [5, 15, 25]) for (let az = -45; az <= 45; az += 15) { const a3 = az * Math.PI / 180, dx = fx * Math.cos(a3) - fz * Math.sin(a3), dz = fx * Math.sin(a3) + fz * Math.cos(a3), e = el * Math.PI / 180;
      if (!World.raycast(cam[0], cam[1], cam[2], dx * Math.cos(e), Math.sin(e), dz * Math.cos(e), 40)) sky++; } }
  r.sky = sky;
  r.seen = seen; out[c.k] = r;
  look(x0, z0 + 6, x0, z0 - 6); await __shot(`conn_${hero}_${c.k}_in`);
  look(lx - 1.5, lz, lx + 6, lz); await __shot(`conn_${hero}_${c.k}_landfwd`);
  look(lx + 1.5, lz, lx - 6, lz); await __shot(`conn_${hero}_${c.k}_landback`);
  look(ox, oz - 6, ox, oz + 6); await __shot(`conn_${hero}_${c.k}_out`);
}
const bEnd = (TownArt.demoB || []).map((b2, i2) => { const a2 = TownArt.demo[i2]; return [b2.k, +Math.hypot(b2.landmark[0] - a2.landmark[0], b2.landmark[1] - a2.landmark[1]).toFixed(3), +Math.hypot(b2.out[0] - a2.out[0], b2.out[1] - a2.out[1]).toFixed(3)]; });
await Promise.all(window.__shots || []); return { out, bEnd, demo: TownArt.demo.map((c) => [c.k, c.landmark.map((v) => +v.toFixed(1)), c.out.map((v) => +(+v).toFixed(1)), c.spots.length]), errs: __errs.slice(0, 5) };
