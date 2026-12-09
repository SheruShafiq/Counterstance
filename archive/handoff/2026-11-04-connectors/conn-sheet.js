// The connectors (CS-029, SEAMLESS stage 4, HQ 2026-11-04): every kind built in an emptied copy of the line (a demo yard, the patch's only
// caller until the seamless lane's airlocks exist), each from the play camera on A's side looking in, at its turn both ways (the swap),
// from B's side looking back; and by the numbers: its way through walkable; from the camera anywhere within 6 m of the landmark along the
// way, either way (2.6 m up, looking along it), no opening in a 55-degree cone and no sky over its walls; B's copy where A's is.
//   node dev/tools/run.mjs handoff/2026-11-04-connectors/conn-sheet.js --size 1280x720 [--arg hero=clyde] [--arg only=vestibule] [--arg bcheck=1]
await import('/dev/drive.js');
const P = Player, hero = ARGS.hero || 'vee', out = {}; Settings.set('hero', hero); P.setHero(hero, true); Settings.set('perfHud', false); PG.invulnerable = true;
const KINDS = Object.keys(TownArt.CONNECT), AT = { vestibule: [-36, 80], alley: [-14, 82], garage: [6, 80], lane: [26, 82], tunnel: [20, 10], braces: [-30, 10], gates: [28, 12] };
TownArt.lineNight = function (G, L) { this.demo = KINDS.map((k) => ({ k, ...this.connector(k, ...AT[k], 0) })); if (ARGS.bcheck) this.demoB = this.demo.map((c) => ({ k: c.k, ...this.connector(c.k, c.out[0], c.out[1], 0, 'b') })); };
const d = TOMBAUGH.find((t) => t.id === 'line'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'line', stage: 0, clock: d.clock }); __run(0.5);
for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(0.5);
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const look = (x, z, tx, tz) => { P.x = x; P.z = z; P.y = Math.max(0, World.groundAt(x, z, 2)); P.vx = P.vz = 0; P.yaw = Math.atan2(tx - x, tz - z); Cam.pitch = 0.04;
  for (let i = 0; i < 90; i++) { Cam.yaw += wrap(Math.atan2(tx - Cam.pos.x, tz - Cam.pos.z) - camF()) * 0.3; P.x = x; P.z = z; __run(1 / 60); } Game.banner = null; __run(0.1); };
const blocked = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); return !!World.raycast(a[0], a[1], a[2], dx / L, dy / L, dz / L, L - 0.3); };
for (const c of TownArt.demo) {
  if (ARGS.only && ARGS.only !== c.k) continue;
  const C = TownArt.CONNECT[c.k], path = c.path, r = {}, segL = path.slice(1).map((p2, k) => Math.hypot(p2[0] - path[k][0], p2[1] - path[k][1])), tot = segL.reduce((a, b) => a + b, 0);
  const atS = (s) => { s = Math.max(0, Math.min(tot - 1e-6, s)); let k = 0; while (k < segL.length - 1 && s > segL[k]) { s -= segL[k]; k++; } const t = s / segL[k], a = path[k], b = path[k + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / segL[k], (b[1] - a[1]) / segL[k]]; };
  let sLm = 0, best = 1e9; for (let s = 0; s <= tot; s += 0.1) { const [px, pz] = atS(s), dd = Math.hypot(px - c.landmark[0], pz - c.landmark[1]); if (dd < best) { best = dd; sLm = s; } }
  let stuck = 0; for (let s = 0.4; s < tot - 0.4; s += 0.25) { const [px, pz] = atS(s); if (World.solidAt(px, 1, pz) || World.solidAt(px, 0.4, pz)) stuck++; } r.stuck = stuck;
  // the two mouths: their middles and corners across the way, 1 m and 3 m up
  const mouth = (s, sign) => { const [px, pz, tx, tz] = atS(s), nx = -tz, nz = tx, m = []; for (const du of [-C.W / 2 + 0.3, 0, C.W / 2 - 0.3]) for (const y of [1, 3]) m.push([px + nx * du + tx * sign * 0.1, Math.min(y, C.H - 0.3), pz + nz * du + tz * sign * 0.1]); return m; };
  const ops = [...mouth(0, -1), ...mouth(tot, 1)]; let seen = 0, sky = 0;
  for (const dir of [1, -1]) for (let back = 0; back <= 6; back += 1) { const [cx, cz, tx, tz] = atS(sLm - dir * back), fx = tx * dir, fz = tz * dir, cam = [cx, 2.6, cz];
    for (const o of ops) { const vx = o[0] - cam[0], vz = o[2] - cam[2]; if ((vx * fx + vz * fz) / Math.hypot(vx, vz) > Math.cos(55 * Math.PI / 180) && !blocked(cam, o)) { seen++; if ((r.why || (r.why = [])).length < 4) r.why.push([dir, back, cam.map((v) => +v.toFixed(1)), o.map((v) => +v.toFixed(1))]); } }
    for (const el of [5, 15, 25]) for (let az = -45; az <= 45; az += 15) { const a3 = az * Math.PI / 180, dx = fx * Math.cos(a3) - fz * Math.sin(a3), dz = fx * Math.sin(a3) + fz * Math.cos(a3), e = el * Math.PI / 180;
      if (!World.raycast(cam[0], cam[1], cam[2], dx * Math.cos(e), Math.sin(e), dz * Math.cos(e), 40)) sky++; } }
  r.seen = seen; r.sky = sky; r.len = +tot.toFixed(1); out[c.k] = r;
  if (ARGS.noshots) continue;
  const [ax, az, atx, atz] = atS(0), [bx, bz, btx, btz] = atS(tot), [lx, lz, ltx, ltz] = atS(sLm);
  look(ax - atx * 6, az - atz * 6, ax + atx * 4, az + atz * 4); await __shot(`conn_${hero}_${c.k}_in`);
  look(lx - ltx * 1.5, lz - ltz * 1.5, lx + ltx * 6, lz + ltz * 6); await __shot(`conn_${hero}_${c.k}_landfwd`);
  look(lx + ltx * 1.5, lz + ltz * 1.5, lx - ltx * 6, lz - ltz * 6); await __shot(`conn_${hero}_${c.k}_landback`);
  look(bx + btx * 6, bz + btz * 6, bx - btx * 4, bz - btz * 4); await __shot(`conn_${hero}_${c.k}_out`);
}
const bEnd = (TownArt.demoB || []).map((b2, i2) => { const a2 = TownArt.demo[i2]; return [b2.k, +Math.hypot(b2.landmark[0] - a2.landmark[0], b2.landmark[1] - a2.landmark[1]).toFixed(3), +Math.hypot(b2.out[0] - a2.out[0], b2.out[1] - a2.out[1]).toFixed(3)]; });
await Promise.all(window.__shots || []); return { out, bEnd, ext: TownArt.demo.map((c) => [c.k, c.ext.map((v) => +v.toFixed(1))]), errs: __errs.slice(0, 5) };
