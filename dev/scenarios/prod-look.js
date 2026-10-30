// Production's look (CS-029, HQ 2026-10-29, FB-1153: "the readiness scenario with DEV_HOST off after load"): DEV_HOST = false, then every
// place at the play camera, with what it built: the night look's strength, the Heart, the place's own builder; and the story into the roof at
// 00:17 (Campaign.start with the stage the roof's scene opens at), where the drone's clip arms the oath. --arg phone=1 → dev/shots/prod[_phone]_<place>.png
await import('/dev/drive.js');
DEV_HOST = false;
const tag = `prod${ARGS.phone ? '_phone' : ''}`, out = [], info = { devHost: DEV_HOST }, P = Player;
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
for (const d of TOMBAUGH) {
  __cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place: d.id, stage: 0, clock: d.clock || 86400 }); __run(0.5); Game.banner = null;
  const s = d.id === 'roof' ? [Roof.at.clyde[0], Roof.at.clyde[2]] : (d.start || [0, 40]), y = d.id === 'roof' ? Roof.at.clyde[1] + 1 : 1;
  P.x = s[0]; P.z = s[1]; P.y = World.groundAt(s[0], s[1], y); P.vx = P.vz = 0; P.onGround = true; P.yaw = Math.PI; Cam.yaw = 0; __run(1.2); Game.banner = null;
  await __shot(`${tag}_${d.id}`); out.push(d.id);
  info[d.id] = { night: TownLook.night, heart: !!(Heart.root && Heart.root.parent), emblem: !!(Heart.emblemMesh && Heart.emblemMesh.visible), own: TownArt.NIGHT.includes(d.id), nodes: TownStructure.nodes.length };
}
// the story's Day 3, 00:17: into the roof
__cam(null); Campaign.start({ v: 1, serial: 0, place: 'roof', stage: 5, clock: 172800 + 17 * 60 }); __run(1);
info.story = { place: Campaign.place, explore: Campaign.explore, mode: Game.mode, night: TownLook.night, nodes: TownStructure.nodes.length };
// the roof's central beat: the oath is live (FB-1156) and the drone's clip arms it (HQ: "check Oath.on is true and the roof's clip arms it")
{ __run(2); const S = Rooftop.scene; info.oath = { on: Oath.on, scene: !!S, armedBefore: !!Campaign.oath };
  if (S) { Rooftop.clip(S); __run(0.2); info.oath.armedAfter = !!Campaign.oath; info.oath.armed = Oath.armed; } }
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
