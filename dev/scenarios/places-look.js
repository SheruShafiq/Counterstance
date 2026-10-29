// The visual pass (CS-029): every story place from the play camera and one story camera, the same frames before and after, for
// frame-metrics' dark and highlight shares. --arg night=0|1 (Settings → Night look), --arg phone=1 (852x393 with the touch HUD)
//   node dev/tools/run.mjs dev/scenarios/places-look.js --size 1280x720 --arg night=1 [--arg phone=1] [--arg only=garage] [--arg time=1] [--arg flash=1]
// → dev/shots/look_<night>[_phone]_<place>_<play|story>.png
await import('/dev/drive.js');
const night = ARGS.night === undefined ? null : +ARGS.night, tag = `look_${night === null ? 'def' : night}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
if (night !== null) Settings.set('townNight', night);
Settings.set('townLight', +(ARGS.vis || SHARED_DEFAULTS.settings.townLight || 1.2)); // (the user's own Town visibility, 2 since 2026-10-15: what they see)
Settings.set('hero', 'vee'); Player.setHero('vee', true); Settings.set('perfHud', false);
// place, the save (the story's clock and stage), where the player stands and faces, the story's own camera (pos, look)
const PLACES = [
  ['chapel', { place: 'chapel', stage: 0, clock: 86220 }, [0, 39, Math.PI], [[6, 4, 52], [-12, 3, 22]]],
  ['streets', { place: 'approach', stage: 0, clock: 86400 }, [1.2, 79, Math.PI], [[8, 6, 70], [-4, 3, 30]]],
  ['club', { place: 'club', stage: 0, clock: 87360 }, [0, 20, Math.PI], [[14, 7, 24], [-2, 1.5, -10]]],
  ['club_dark', { place: 'club', stage: 1, clock: 87500 }, [0, 20, Math.PI], [[14, 7, 24], [-2, 1.5, -10]]],
  ['podrow', { place: 'podrow', stage: 0, clock: 88200 }, [0, 60, Math.PI], [[5, 3, 44], [-4, 2.5, 20]]],
  ['home', { place: 'home', stage: 0, clock: 108120 }, [2, 14, Math.PI], [[5, 3.4, 24], [0, 2, -4]]],
  ['garage', { place: 'home', stage: 5, clock: 120600 }, [5.2, 7, Math.PI], [[-4, 3, 12], [6, 1.5, -2]]],
  ['yard', { place: 'yard', stage: 0, clock: 110400 }, [1.5, 36, Math.PI], [[10, 6, 52], [0, 2, 20]]],
];
for (const [id, save, [px, pz, yaw], [cp, cl]] of PLACES) {
  if (ARGS.only && ARGS.only !== id) continue;
  __cam(null); Campaign.start({ v: 1, explore: false, serial: 0, ...save }); __run(0.5);
  Player.x = px; Player.z = pz; Player.y = World.groundAt(px, pz); Player.vx = Player.vz = 0; Player.yaw = yaw; Cam.yaw = yaw + Math.PI; __run(1.2); Game.banner = null;
  if (ARGS.time) { // the frame's GPU cost, night on against off, in turns (gl.finish), the play camera
    const gl = R.renderer.getContext(), ms = { on: [], off: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); };
    for (let r = 0; r < (+ARGS.time > 1 ? +ARGS.time : 8); r++) for (const k of ['on', 'off']) { Settings.set('townNight', k === 'on' ? 1 : 0); __run(0.05); for (let i = 0; i < 6; i++) { gl.finish(); const t0 = performance.now(); R.render(); gl.finish(); ms[k].push(performance.now() - t0); } }
    Settings.set('townNight', night ?? 1); info[id] = { on: med(ms.on), off: med(ms.off) }; continue;
  }
  await __shot(`${tag}_${id}_play`); out.push(id + '_play');
  if (ARGS.flash) { // a heavy parry's light in front of the player (preview.js's light-shafts row: the blackout, the beams, the key light), 4 frames on
    const x = Player.x - Math.sin(yaw) * -1.2, z = Player.z - Math.cos(yaw) * -1.2; FX.blackout(0.4); FX.shafts(x, Player.y + 1.3, z, 1.2, '#fff2dc'); FX.keyLight(x, Player.y + 1.3, z, 1.4, '#fff2dc');
    for (let i = 0; i < 4; i++) __run(1 / 60); await __shot(`${tag}_${id}_flash`); out.push(id + '_flash'); __run(1);
  }
  __cam(cp, cl); __run(0.3); await __shot(`${tag}_${id}_story`); out.push(id + '_story'); __cam(null);
  info[id] = { place: Campaign.place, stage: Campaign.stage, clock: Campaign.clockText(), club: typeof Club !== 'undefined' && !!Club.dark };
}
info.townLight = Settings.get('townLight'); info.townNight = Settings.get('townNight');
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
