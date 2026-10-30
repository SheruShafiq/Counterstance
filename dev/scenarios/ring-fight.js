// The Lower Ring's square from its fight's own camera (HQ 2026-10-30: "Show me the square from the fight's own camera before and after"):
// Day 2's market (the street scene at 18:00, its crowd and strings), the play camera where Hal's fight runs: walking in, the middle facing on,
// the middle turned back, and from the square's side. → dev/shots/ringfight_<view>.png; info: what stands knee-high in the fight room
await import('/dev/drive.js');
const P = Player, out = [], info = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: 0 }); __run(1.5); Game.banner = null; Dialogue.asides && (Dialogue.asides.length = 0); PG.invulnerable = true;
for (const [v, x, z, yaw] of [['walkin', 0, 40, Math.PI], ['middle', 0, 12, Math.PI], ['back', 0, 0, 0], ['side', 9, 10, -Math.PI / 2]]) {
  P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; Cam.yaw = yaw + Math.PI; Cam.pitch = 0.05; __run(1); Game.banner = null; __run(0.05);
  await __shot(`ringfight_${v}`); out.push(v);
}
// anything solid between knee and chest in the fight room (x ±10, z -20 to 42), the market's own aside
info.inRoom = World.boxes.filter((b) => !b.off && b.y1 > 0.3 && b.y0 < 1.2 && b.x1 > -10 && b.x0 < 10 && b.z1 > -20 && b.z0 < 42 && !(b.town && b.town.ground)).length;
info.kit = TownArt.furnished.filter(([x, z]) => Math.abs(x) < 11 && z > -24 && z < 46).length;
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
