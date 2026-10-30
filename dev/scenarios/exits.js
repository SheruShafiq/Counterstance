// Every exit reads as one (FB-1172, HQ 2026-10-30): each place from its start at the desktop play camera, facing in (is the way out seen?),
// and from 12 m short of its exit (the doorway, its name, its light). --arg only=club, --arg all=1 (every place, not only the first hour's)
//   node dev/tools/run.mjs dev/scenarios/exits.js --size 1280x720 → dev/shots/exit_<place>_<start|near>.png
await import('/dev/drive.js');
const P = Player, out = [], info = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
const ids = ARGS.only ? [ARGS.only] : ARGS.all ? TOMBAUGH.map((d) => d.id) : ['chapel', 'approach', 'club', 'home'];
for (const id of ids) {
  const d = TOMBAUGH.find((t) => t.id === id); __cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: d.clock || 86400 }); __run(0.5);
  const L = Campaign.def || d, [sx, sz] = L.start, [ex, ez] = L.exit;
  for (const [v, x, z] of [['start', sx, sz], ['near', ex, ez + 12]]) {
    P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.05; __run(1.2); Game.banner = null; __run(0.1);
    await __shot(`exit_${id}_${v}`); out.push(`${id}_${v}`);
  }
  info[id] = { start: L.start, exit: L.exit, run: Math.round(Math.hypot(ex - sx, ez - sz)) };
}
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
