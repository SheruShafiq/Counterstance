// Light in the air and Bodies in the light (CS-029, HQ 2026-10-30, FB-1168): the chapel, the club, the ring and the roof from the desktop play camera, with Settings →
// Light in the air at 0 (the look before) and at --arg k (default 1); a second frame where a lamp is nearest, and the frame's GPU cost both ways.
//   node dev/tools/slot.mjs -- node dev/tools/run.mjs dev/scenarios/haze.js --size 1280x720 [--arg k=1] [--arg only=club]
// → dev/shots/haze_<place>_<view>_<0|1>.png (compare them: magick compare -metric AE -fuzz 1%: the pixels the haze touched)
await import('/dev/drive.js');
const P = Player, out = [], info = {}, K = +(ARGS.k ?? 1), SET = ARGS.shade ? 'townShade' : 'townHaze', TAG = ARGS.shade ? 'shade' : 'haze'; // (--arg shade=1: Bodies in the light instead, step 2)
Settings.set('townNight', 1); Settings.set('townLight', +(ARGS.vis || SHARED_DEFAULTS.settings.townLight || 1.2)); Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
const go = (id) => { __cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: (TOMBAUGH.find((d) => d.id === id) || {}).clock || 86400 }); __run(0.5); Game.banner = null; };
const stand = (x, z, yaw) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; Cam.yaw = yaw + Math.PI; Cam.pitch = 0.05; __run(1); Game.banner = null; };
const gpu = () => { const gl = R.renderer.getContext(), ms = []; for (let i = 0; i < 40; i++) { gl.finish(); const t0 = performance.now(); R.render(); gl.finish(); ms.push(performance.now() - t0); } ms.sort((a, b) => a - b); return +ms[20].toFixed(2); };
for (const id of ARGS.only ? String(ARGS.only).split(',') : ['chapel', 'club', 'ring', 'roof']) {
  go(id); const L = Campaign.layout || TOMBAUGH.find((d) => d.id === id), s = id === 'roof' ? [Roof.at.vee[0], Roof.at.vee[2]] : (L.start || [0, 40]);
  const cones = TownHaze.list.filter((v) => !v.k), lamp = cones.slice().sort((a, b) => Math.hypot(a.x - s[0], a.z - s[1]) - Math.hypot(b.x - s[0], b.z - s[1]))[0];
  info[id] = { cones: cones.length, signs: TownHaze.list.length - cones.length };
  const views = [['play', s[0], s[1], Math.PI]]; if (lamp) views.push(['lamp', lamp.x + 1.5, lamp.z + (ARGS.shade ? 2 : 7), Math.PI]); // (a lamp's pool ahead, the hero walking into it; shade: 2 m before the lamp, the shadow falling toward the camera)
  for (const [v, x, z, yaw] of views) { stand(x, z, yaw);
    for (const k of [0, K]) { Settings.set(SET, k); __run(0.1); await __shot(`${TAG}_${id}_${v}_${k ? 1 : 0}`); out.push(`${id}_${v}_${k ? 1 : 0}`); if (ARGS.time && v === 'play') info[id]['ms' + (k ? 1 : 0)] = gpu(); } }
}
Settings.set(SET, 0);
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
