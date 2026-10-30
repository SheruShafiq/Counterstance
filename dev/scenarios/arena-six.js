// The arcade's rooftop, old against new (HQ 2026-10-30: "six heroes readable at the play camera (wave 5, arcade6), the parapet's edge clear
// when you're near a drop, and one desktop number, frame time at wave 5 old against new"): wave 5 with five more heroes' bodies round the
// player (the story's Vee and Clyde, as a seat's look: the bodies, not six browsers), from the play camera; standing a step from the parapet
// looking along it; and the frame's cost (gl.finish, medians of 60) with each rooftop. --arg time=1 for the cost (run it in the slot)
//   node dev/tools/run.mjs dev/scenarios/arena-six.js --size 1920x1080 → dev/shots/six_<A|B>_<fight|edge>.png
await import('/dev/drive.js');
const P = Player, out = [], info = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const gpu = () => { const gl = R.renderer.getContext(), ms = []; for (let i = 0; i < 60; i++) { gl.finish(); const t0 = performance.now(); R.render(); gl.finish(); ms.push(performance.now() - t0); } ms.sort((a, b) => a - b); return +ms[30].toFixed(2); };
for (const v of ['A', 'B']) {
  Variant.v.arena = v; World.layout = null; Game.start(5); __run(3); Game.banner = null;
  const others = [['clyde', 2.2, 1.5], ['vee', -2.4, 2], ['clyde', 4, -2.5], ['vee', -4.2, -1.8], ['clyde', 0.5, -4.5]].map(([h, dx, dz]) => new Kid(h, 'adult', { x: P.x + dx, y: 0, z: P.z + dz, yaw: Math.PI, world: true }));
  P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.08; for (let i = 0; i < 60; i++) { for (const k of others) k.update(1 / 60); __run(1 / 60); }
  info[v] = { enemies: Enemies.list.filter((e) => e.alive).length, night: World.arenaNight };
  if (ARGS.time) info[v].ms = gpu(); else { await __shot(`six_${v}_fight`); out.push(`${v}_fight`); }
  P.x = World.HALF - 1.6; P.z = 4; P.y = 0; P.yaw = 0; Cam.yaw = Math.PI; Cam.pitch = 0.18; __run(0.8); Game.banner = null; // (a step from the east parapet, looking along it: the drop to the right)
  Cam.yaw = Math.PI * 0.62; __run(0.4); if (!ARGS.time) { await __shot(`six_${v}_edge`); out.push(`${v}_edge`); }
  for (const k of others) k.dispose();
}
Variant.v.arena = undefined;
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
