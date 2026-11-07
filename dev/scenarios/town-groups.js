// The people in groups (CS-191, the cast lane on loan in js/townlife.js, HQ's reset 2026-11-06): Chapel Square at 23:57 (the pair at the
// flower stall talking, a smoker under the lanterns, a family heading home) and the Long Streets on Day 2 (a pair by a stall, a smoker, a
// family walking), from about the play camera.  node dev/tools/run.mjs dev/scenarios/town-groups.js --size 1600x900 → dev/shots/tg_*.png
const P = Player, out = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const at = (x, z, yaw = Math.PI) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; };
const who = () => TownFolk.list.map((w) => ({ k: w.kind, s: w.spot.scene || w.spot.pick || '', x: +w.x.toFixed(1), z: +w.z.toFixed(1), smoke: !!(w.fig.persona && w.fig.persona.smoke), h: +(w.scale || 1).toFixed(2) }));
return (async () => {
if (!ARGS.streets) { Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 0 }); __run(1.5); Game.banner = null;
out.chapel = who().filter((w) => w.s); if (P.fig) P.fig.setVisible(false);
at(-2, 10); __cam([0.5, 3.2, 12], [-5.6, 1.0, 6.8]); __run(1 / 60); await __shot('tg_chapel_smoker');
__cam([-1.5, 3.2, 40], [-5, 1.0, 32.8]); __run(1 / 60); await __shot('tg_chapel_talk');
__cam([5.6, 3.2, -4], [5.6, 0.9, -13.2]); __run(1 / 60); await __shot('tg_chapel_family');
__cam(null); }
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 130620, explore: false, serial: 0 }); __run(1.5); Game.banner = null;
out.approach = who().filter((w) => w.s); out.apN = [TownFolk.list.length, TownFolk.spots.length, Campaign.place, TownLife.day1(), World.layout && World.layout.id]; if (P.fig) P.fig.setVisible(false);
at(0, 130); __cam([-2, 3.2, 128], [-9.6, 1.0, 121.5]); __run(1 / 60); await __shot('tg_streets_talk');
__cam([5, 3.2, -59], [12.3, 1.0, -64.6]); __run(1 / 60); await __shot('tg_streets_smoker');
await Promise.all(window.__shots || []); return { ...out, errs: __errs.slice(0, 5) };
})();
