// The chapters to come's places in the night look (CS-029, HQ 2026-10-29): the outer works, the old honeymoon strip, the spaceport,
// the quarantine line, from the play camera and from where the story's scene would stand, and the Heart seen from each.
//   node dev/tools/run.mjs dev/scenarios/chapter-places.js --size 1280x720 [--arg old=1] [--arg phone=1] [--arg only=works] [--arg vis=2] [--arg time=1]
// → dev/shots/chap_<night>[_phone]_<place>_<play|story|heart>.png
await import('/dev/drive.js');
const night = +(ARGS.night ?? 1), tag = `chap_${night}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('townNight', night); Settings.set('townLight', +(ARGS.vis || SHARED_DEFAULTS.settings.townLight || 1.2));
if (ARGS.old) DEV_HOST = false; // (--arg old=1: the layouts production still builds, for before and after)
Settings.set('hero', 'vee'); Player.setHero('vee', true); Settings.set('perfHud', false);
// place, where the player stands and faces, the story's camera (pos, look), the Heart's view (pos, look)
const PLACES = [
  ['works', [0, 52, Math.PI], [[-7, 2.2, 18], [-11.6, 3, 13]], [[-6, 2, 4], [70, 55, -10]]], // the scorch mark, her hand on the seam
  ['strip', [0, 72, Math.PI], [[6, 1.8, 74], [0, 15, 64]], [[0, 9.5, 40], [0, 25, -140]]], // looking up at the sign
  ['port', [0, 36, Math.PI], [[7, 3, 6], [-14, 1, 18]], [[-27, 7.4, 40], [-58, 6, -30]]], // Rafe in the lounge's seats, the clock beyond
  ['line', [0, 88, Math.PI], [[3, 2.2, 44], [0, 2, 10]], [[0, 9.5, 49], [0, 30, -200]]], // the barricades down the long street
];
for (const [id, [px, pz, yaw], [cp, cl], [hp, hl]] of PLACES) {
  if (ARGS.only && ARGS.only !== id) continue;
  __cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: (TOMBAUGH.find((d) => d.id === id) || {}).clock || 86400 }); __run(0.5);
  Player.x = px; Player.z = pz; Player.y = World.groundAt(px, pz); Player.vx = Player.vz = 0; Player.yaw = yaw; Cam.yaw = yaw + Math.PI; __run(1.2); Game.banner = null;
  if (ARGS.time) { // the frame's GPU cost from the play camera (gl.finish), in turns
    const gl = R.renderer.getContext(), ms = [], med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); };
    for (let i = 0; i < 40; i++) { gl.finish(); const t0 = performance.now(); R.render(); gl.finish(); ms.push(performance.now() - t0); }
    info[id] = { ms: med(ms), nodes: TownStructure.nodes.length, draws: R.renderer.info.render.calls }; continue;
  }
  await __shot(`${tag}_${id}_play`); out.push(id + '_play');
  __cam(cp, cl); __run(0.3); await __shot(`${tag}_${id}_story`); out.push(id + '_story');
  __cam(hp, hl); __run(0.3); await __shot(`${tag}_${id}_heart`); out.push(id + '_heart'); __cam(null);
  info[id] = { place: Campaign.place, nodes: TownStructure.nodes.length, lights: TownArt.lights.length };
}
info.townLight = Settings.get('townLight');
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
