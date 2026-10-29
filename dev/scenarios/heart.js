// The Heart (CS-029, HQ 2026-10-29): the plant and the town's emblem over it, from the play camera and looking at it, in each place, and
// close up (the band through the braces; the emblem). --arg only=chapel, --arg q=0..1 (Settings → The Heart), --arg phone=1, --arg time=1, --arg dark=1 (a parry's blackout: the emblem cut)
//   node dev/tools/run.mjs dev/scenarios/heart.js --size 1280x720 [--arg time=1]
// → dev/shots/heart[_phone]_<place>_<play|look|dark|lookdark>.png, heart[_phone]_close_<band|emblem>.png
await import('/dev/drive.js');
const tag = `heart${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('townNight', 1); Settings.set('townLight', +(ARGS.vis || SHARED_DEFAULTS.settings.townLight || 1.2)); Settings.set('heart', +(ARGS.q ?? 1));
Settings.set('hero', 'vee'); Player.setHero('vee', true); Settings.set('perfHud', false);
const go = (id) => { __cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: (TOMBAUGH.find((d) => d.id === id) || {}).clock || 86400 }); __run(0.5); Game.banner = null; };
const at = (y) => { const r = Heart.root, k = r.scale.x; return [r.position.x, y * k, r.position.z]; };
const PLACES = (ARGS.only ? [ARGS.only] : ['chapel', 'approach', 'yard', 'ring', 'works', 'strip', 'port', 'line']);
for (const id of PLACES) {
  go(id); const L = Campaign.layout || TOMBAUGH.find((d) => d.id === id), s = L.start || [0, 40];
  Player.x = s[0]; Player.z = s[1]; Player.y = World.groundAt(s[0], s[1]); Player.vx = Player.vz = 0; Player.yaw = Math.PI; Cam.yaw = 0; __run(1.2); Game.banner = null;
  if (ARGS.time) { // the frame's GPU cost, the play camera and looking at the Heart, the emblem on and off (gl.finish, medians of 40)
    const gl = R.renderer.getContext(), med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); };
    const t = () => { const ms = []; for (let i = 0; i < 40; i++) { gl.finish(); const t0 = performance.now(); R.render(); gl.finish(); ms.push(performance.now() - t0); } return med(ms); };
    __cam([s[0], 2, s[1]], at(Heart.Y)); __run(0.1); const on = t(); Settings.set('heart', 0); __run(0.1); const off = t(); Settings.set('heart', 1); __run(0.1); __cam(null);
    info[id] = { look_on: on, look_off: off, D: Heart.D[id] }; continue;
  }
  await __shot(`${tag}_${id}_play`); out.push(id + '_play');
  __cam([s[0], 1.8, s[1]], at((Heart.Y + Heart.E) / 2)); __run(0.3); await __shot(`${tag}_${id}_look`); out.push(id + '_look'); __cam(null);
  if (ARGS.dark) { // a parry's lights-out (FX.blackout, the parry's own call): the emblem cut, the bare plant, from the play camera and looking at it
    FX.blackout(0.4); __run(0.12); info[id + '_cut'] = { lit: +Lit.k.toFixed(2), cut: Heart.cut }; await __shot(`${tag}_${id}_dark`); out.push(id + '_dark'); __run(1);
    __cam([s[0], 1.8, s[1]], at((Heart.Y + Heart.E) / 2)); __run(0.3); FX.blackout(0.4); __run(0.12); await __shot(`${tag}_${id}_lookdark`); out.push(id + '_lookdark');
    __run(0.33); info[id + '_back'] = { lit: +Lit.k.toFixed(2), cut: Heart.cut }; __run(0.3); info[id + '_after'] = { lit: +Lit.k.toFixed(2), cut: Heart.cut }; __cam(null);
  }
  info[id] = { D: Heart.D[id], root: Heart.root.position.toArray().map((v) => +v.toFixed(1)), k: +Heart.root.scale.x.toFixed(3) };
}
if (!ARGS.time && !ARGS.only) { // close up, from the ring (a kilometre out): the band and its braces; the emblem
  go('ring'); const [x, , z] = at(0), k = Heart.root.scale.x, d = Math.hypot(x, z), ux = x / d, uz = z / d;
  __cam([x - ux * 170 * k, Heart.Y * k - 8 * k, z - uz * 170 * k], at(Heart.Y)); __run(0.3); await __shot(`${tag}_close_band`); out.push('close_band');
  __cam([x - ux * 560 * k, Heart.E * k, z - uz * 560 * k], at(Heart.E)); __run(0.3); await __shot(`${tag}_close_emblem`); out.push('close_emblem'); __cam(null);
}
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
