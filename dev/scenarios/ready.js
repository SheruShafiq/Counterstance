// The night look's readiness for production (CS-029, HQ 2026-10-29: "every place the story or explore reaches ... at the play camera with the
// night look on"): each place (--arg only=works,strip; --arg vis=1: Town visibility) from its start (the roof from Clyde's spot, where its scene plays), the play camera, facing in. --arg phone=1
//   node dev/tools/run.mjs dev/scenarios/ready.js --size 1280x720 [--arg phone=1 --size 852x393] → dev/shots/ready[_phone]_<place>.png
await import('/dev/drive.js');
const tag = `ready${ARGS.phone ? '_phone' : ''}${ARGS.vis ? '_vis' + ARGS.vis : ''}`, out = [], info = {}, P = Player;
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('townNight', 1); Settings.set('townWet', 1); Settings.set('townEdges', 1); Settings.set('heart', 1);
Settings.set('townLight', +(ARGS.vis || SHARED_DEFAULTS.settings.townLight || 1.2)); Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
for (const d of TOMBAUGH) {
  if (ARGS.only && !String(ARGS.only).split(',').includes(d.id)) continue;
  __cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place: d.id, stage: 0, clock: d.clock || 86400 }); __run(0.5); Game.banner = null;
  const s = d.id === 'roof' ? [Roof.at.clyde[0], Roof.at.clyde[2]] : (d.start || [0, 40]), y = d.id === 'roof' ? Roof.at.clyde[1] + 1 : 1;
  P.x = s[0]; P.z = s[1]; P.y = World.groundAt(s[0], s[1], y); P.vx = P.vz = 0; P.onGround = true; P.yaw = Math.PI; Cam.yaw = 0; __run(1.2); Game.banner = null;
  await __shot(`${tag}_${d.id}`); out.push(d.id); info[d.id] = { nodes: TownStructure.nodes.length, draws: R.renderer.info.render.calls };
}
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
