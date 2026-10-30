// A first-hour place, drafty to finished (FB-1171, HQ 2026-10-30): the desktop play camera at its start, walking into it, at its middle,
// turned back toward where you came from, and from above; the story's own clock. --arg place=chapel --arg tag=after
//   node dev/tools/run.mjs dev/scenarios/place-look.js --size 1280x720 --arg place=chapel → dev/shots/pl_<place>_<tag>_<view>.png
await import('/dev/drive.js');
const P = Player, id = ARGS.place || 'chapel', tag = ARGS.tag || 'now', out = [], info = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
const d = TOMBAUGH.find((t) => t.id === id); Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: d.clock || 86400 }); Game.mode = 'campaign'; __run(0.8);
const L = Campaign.def || d, [sx, sz] = L.start, [ex, ez] = L.exit, mz = (sz + ez) / 2;
const stand = (x, z, yaw) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; Cam.yaw = yaw + Math.PI; Cam.pitch = 0.05; __run(1.5); Game.banner = null; __run(0.1); };
for (const [v, x, z, yaw] of [['start', sx, sz, Math.PI], ['in', sx, sz - 18, Math.PI], ['middle', sx, mz, Math.PI], ['back', sx, mz, 0]]) { stand(x, z, yaw); await __shot(`pl_${id}_${tag}_${v}`); out.push(v); }
__cam([L.size[0] * 0.55, 34, sz + 16], [0, 0, mz]); __run(0.3); await __shot(`pl_${id}_${tag}_above`); out.push('above'); __cam(null);
info.nodes = TownStructure.nodes.length; info.folk = typeof TownFolk !== 'undefined' ? TownFolk.list.length : 0; info.lights = TownArt.lights.length;
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
