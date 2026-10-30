// The middle layer's kit (HQ 2026-10-30: "the kit pieces at 3 m and 8 m in a lamp's pool"): for each piece, the one the Long Streets placed
// nearest a lamp, from 3 m and from 8 m at eye height, in the night look. → dev/shots/kit_<kind>_<3|8>.png and the names in the result
await import('/dev/drive.js');
const NAMES = ['crates', 'vending', 'bike', 'planter', 'bins', 'barrels', 'bollards', 'lockers', 'cart'], out = [], info = {};
Settings.set('hero', 'vee'); Player.setHero('vee', true); Settings.set('perfHud', false);
const d = TOMBAUGH.find((t) => t.id === ARGS.place || t.id === 'approach'); Campaign.start({ v: 1, explore: true, serial: 0, place: d.id, stage: 0, clock: d.clock || 86400 }); __run(0.5);
const lamps = TownHaze.list.filter((v) => !v.k), Pl = Player; Pl.x = 0; Pl.z = 400; Pl.y = 0;
for (let k = 0; k < NAMES.length; k++) {
  const all = TownArt.furnished.filter((f) => f[2] === k); if (!all.length) { info[NAMES[k]] = 'none placed'; continue; }
  const dist = (f) => Math.min(...lamps.map((l) => Math.hypot(l.x - f[0], l.z - f[1]))), best = all.sort((a, b) => dist(a) - dist(b))[0], [x, z] = best, sx = Math.sign(x) || 1;
  info[NAMES[k]] = { at: [x, z], lamp: +dist(best).toFixed(1), n: all.length };
  for (const r of [3, 8]) { __cam([x - sx * r * 0.8, 1.6, z + r * 0.6], [x, 0.7, z]); __run(0.2); await __shot(`kit_${NAMES[k]}_${r}`); out.push(`${NAMES[k]}_${r}`); }
}
__cam(null); await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
