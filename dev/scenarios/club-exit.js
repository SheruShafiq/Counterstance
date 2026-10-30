// The club's way out seen from where its last fight ends (HQ 2026-10-30, FB-1172: "The club's exit has to be seen where the player stands
// when its last fight ends"): the story's club at stage 4 (the police wave down, the breakout), from three spots on the dance floor, facing
// the bar, sideways and away. → dev/shots/clubexit_<spot>_<facing>.png
await import('/dev/drive.js');
const P = Player, out = [];
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
Campaign.start({ v: 1, place: 'club', stage: 4, clock: 87600, explore: false, serial: 0 }); __run(1.5); Game.banner = null;
for (const e of Enemies.list) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; PG.invulnerable = true;
for (const [n, x, z] of [['mid', 0, -6], ['left', -9, 4], ['near', 4, 18]]) for (const [f, yaw] of [['bar', Math.PI], ['side', -Math.PI / 2], ['away', 0]]) {
  P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; Cam.yaw = yaw + Math.PI; Cam.pitch = 0.05; __run(0.8); Game.banner = null; __run(0.05);
  await __shot(`clubexit_${n}_${f}`); out.push(`${n}_${f}`);
}
await Promise.all(window.__shots || []); return { out, stage: Campaign.stage, errs: __errs.slice(0, 5) };
