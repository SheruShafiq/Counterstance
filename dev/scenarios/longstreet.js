// The Long Streets made long (FB-1173, HQ 2026-10-30): the story's night walk to the club by keys, start to the club's door: how long it
// takes at a walk and at a sprint, where it snags, the five lines heard on the way, and the play camera's frames every 100 m.
//   node dev/tools/run.mjs dev/scenarios/longstreet.js --size 1280x720 → dev/shots/long_<z>.png
await import('/dev/drive.js');
const P = Player, out = [], info = { lines: [] };
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
const d = TOMBAUGH.find((t) => t.id === 'approach');
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: d.clock || 86400, explore: false, serial: 0 }); __run(1); Game.banner = null;
info.start = [P.x, +P.z.toFixed(1)]; info.nodes = TownStructure.nodes.length;
P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.05; let lastZ = P.z, stuck = 0, said = null, nextShot = Math.floor(P.z / 100) * 100; let t = 0;
Input.keys.add('KeyW'); if (ARGS.sprint) Input.keys.add('ShiftLeft');
for (let i = 0; i < 60 * 240 && P.z > d.exit[1] + 3; i++) {
  Cam.yaw = 0; P.x += (0 - P.x) * 0.02; __run(1 / 60); t += 1 / 60;
  if (Campaign.dialogue && Campaign.dialogue !== said) { said = Campaign.dialogue; info.lines.push([+P.z.toFixed(0), +t.toFixed(1), said.slice(0, 40)]); }
  if (i % 120 === 119) { if (lastZ - P.z < 1) stuck++; lastZ = P.z; }
  if (P.z < nextShot && !ARGS.sprint) { Input.keys.delete('KeyW'); Game.banner = null; await __shot(`long_${nextShot}`); out.push(nextShot); nextShot -= 100; Input.keys.add('KeyW'); }
}
Input.keys.delete('KeyW'); Input.keys.delete('ShiftLeft');
info.talkI = Campaign.talkI; info.explore = Campaign.explore; info.stage = Campaign.stage; info.scene = typeof Day2 !== 'undefined' && Day2.scene && Day2.scene.id; info.end = +P.z.toFixed(1); info.secs = +t.toFixed(1); info.stuck = stuck; info.place = Campaign.place;
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
