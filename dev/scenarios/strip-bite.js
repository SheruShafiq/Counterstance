// Where the approved grapple lands a body on the old strip (CS-029, HQ 2026-10-30: "put the bite points where the approved pull lands a body:
// boards or beams above and a little beyond the landing ... A point the swing flings you past is moved, never the grapple"). Each link: stand,
// a board put up (h above the landing's top, b beyond its near edge), the camera turned and pitched till the dot bites it, X held and let go,
// and where the body comes to rest. --arg built=1: the boards the place builds (TownArt's strip), no candidates.
//   node dev/tools/slot.mjs -- node dev/tools/run.mjs dev/scenarios/strip-bite.js
await import('/dev/drive.js');
const P = Player, out = { links: {} };
Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, explore: true, serial: 0, place: 'strip', stage: 0, clock: 183600 }); __run(0.5); Game.banner = null;
Unlocks.grant && Unlocks.grant('grapple'); PG.invulnerable = true;
// link: from, the approach axis and sign, the landing's near edge on that axis, its top, the cross coordinate, and the footprint it must end on
const LINKS = { // (the play camera aims up to about 0.4 rad over the level: a pull is a climb of a few metres from 18 to 24 m off, so the way up is
  // the street → a hotel deck → the monorail's track → a hotel roof, and the bridges onto the track's north end)
  ground_deck: { from: [-8, 0, 37], ax: 'x', s: 1, edge: 12, top: 8.4, at: 37, fp: [12, 20, 26.5, 47.5] },
  ground_deck_w: { from: [8, 0, -23], ax: 'x', s: -1, edge: -12, top: 8.4, at: -23, fp: [-20, -12, -33.5, -12.5] },
  deck_track: { from: [16, 8.4, 28], ax: 'x', s: -1, edge: 2, top: 12.7, at: 28, fp: [-2, 2, 13, 47] },
  deck_track_w: { from: [-16, 8.4, -28], ax: 'x', s: 1, edge: -2, top: 12.7, at: -28, fp: [-2, 2, -52, -13] },
  bridge_track: { from: [0, 8.4, 60], ax: 'z', s: -1, edge: 47, top: 12.7, at: 0, fp: [-2, 2, 13, 47] },
  track_roof: { from: [0, 12.7, -50], ax: 'x', s: 1, edge: 19.5, top: 16.8, at: -60, fp: [19.5, 36.5, -79.5, -58.5] },
};
const tries = ARGS.built ? [[null, null]] : [1.5, 2.5, 3.5].flatMap((h) => [1, 2.5, 4, 6].map((b) => [h, b]));
const aimAt = (box) => { // the pitch swept, the yaw put on the board from the camera's own view (it sits over the shoulder: aimed from the
  // body, the dot passes 2 m wide at 25 m), till the dot bites it
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, cz = (box.z0 + box.z1) / 2, d = new THREE.Vector3(), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  Cam.yaw = Math.atan2(-(cx - P.x), -(cz - P.z));
  for (let p = 0.3; p >= -0.9; p -= 0.03) {
    Cam.pitch = p; for (let k = 0; k < 3; k++) { __run(0.1); const c = R.camera.position; R.camera.getWorldDirection(d); Cam.yaw += wrap(Math.atan2(cx - c.x, cz - c.z) - Math.atan2(d.x, d.z)); }
    __run(0.1); P.updateAim(); if (P.aim && P.aim.ok && (P.aim.box === box || (P.aim.box && P.aim.box.town && box.town && P.aim.box.town.bite === box.town.bite))) return true; }
  return false;
};
for (const [id, L] of Object.entries(LINKS)) {
  if (ARGS.only && ARGS.only !== id) continue;
  const rows = out.links[id] = [];
  for (const [h, b] of tries) {
    let box = null;
    if (h !== null) { const c = L.edge + L.s * b, y0 = L.top + h; box = L.ax === 'z' ? World.box({ x0: L.at - 1.5, x1: L.at + 1.5, y0, y1: y0 + 1.5, z0: c - .15, z1: c + .15 }) : World.box({ x0: c - .15, x1: c + .15, y0, y1: y0 + 1.5, z0: L.at - 1.5, z1: L.at + 1.5 }); }
    else box = World.boxes.find((k) => k.town && k.town.bite === id && k.town.mat === 'dark');
    P.x = L.from[0]; P.z = L.from[2]; P.y = World.groundAt(P.x, P.z, L.from[1] + 1); P.vx = P.vz = P.vy = 0; P.onGround = true; P.state = 'free'; P.grappleCharge = MV.GRAPPLE_CHARGES; P.hook = null; P.grapple = null; P.ledgePop = null; __run(0.4);
    const row = { h, b, aimed: !!box && aimAt(box) };
    if (row.aimed) { hold('KeyX', true); __run(0.2); hold('KeyX', false); let air = false, i = 0;
      for (; i < 300; i++) { __run(1 / 60); if (!P.onGround) air = true; if (air && P.onGround && P.state !== 'grapple' && !P.hook) break; }
      __run(0.3); const [x0, x1, z0, z1] = L.fp; row.at = [+P.x.toFixed(1), +P.y.toFixed(2), +P.z.toFixed(1)]; row.t = +(i / 60).toFixed(2);
      row.ok = Math.abs(P.y - L.top) < 0.3 && P.x > x0 && P.x < x1 && P.z > z0 && P.z < z1; }
    rows.push(row);
    if (h !== null) { const k = World.boxes.indexOf(box); if (k >= 0) World.boxes.splice(k, 1); }
  }
}
out.errs = window.__errs.slice(0, 4);
return out;
