// The arcade's floor at the play camera (HQ 2026-10-30: "take the arcade's floor ... it should sit in the look as the story's places now do",
// "keep the fight readable at the play camera with six players"): the rooftop from the start, its middle, the far side, a wave on it, and a lantern in the fight.
//   node dev/tools/run.mjs dev/scenarios/arena-look.js --size 1280x720 --arg tag=before → dev/shots/arena_<tag>_<view>.png
await import('/dev/drive.js');
const P = Player, tag = ARGS.tag || 'now', out = [];
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
Game.start(1); __run(1.5); Game.banner = null; PG.invulnerable = true;
const stand = (x, z, yaw) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; Cam.yaw = yaw + Math.PI; Cam.pitch = 0.05; __run(0.8); Game.banner = null; };
for (const [v, x, z, yaw] of [['start', 0, 6, Math.PI], ['middle', 0, 0, Math.PI / 2], ['far', -4, -10, 0]]) { stand(x, z, yaw); await __shot(`arena_${tag}_${v}`); out.push(v); }
__run(6); stand(0, 8, Math.PI); await __shot(`arena_${tag}_wave`); out.push('wave');
// a lantern in the fight (HQ 2026-11-01: TownShade's pass draws there): beside the first post, the wave closing in
{ const f = World.fades[0]; stand(f.x + 1.6, f.z + 1.6, Math.atan2(-f.x, -f.z)); __run(1.5); Game.banner = null; await __shot(`arena_${tag}_lantern`); out.push('lantern'); }
await Promise.all(window.__shots || []); return { out, enemies: Enemies.list.filter((e) => e.alive).length, half: World.HALF, errs: __errs.slice(0, 5) };
