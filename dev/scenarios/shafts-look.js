// The light shafts from the play camera (2026-10-19, FB-1014: Beams the one look, production included): a heavy parry against a ronin
// in the Playground's dojo as a player sees it, the whole frame at 4, 10, 18 and 30 steps (60 Hz) after the contact, per look this
// build has (before the cleanup: Screen at the shared default production shipped, Beams, Blades; after: Beams), and what it costs: every
// step of the parry's first 0.7 s timed with a pixel read (the GPU finishes the frame), against the same parry with the shafts off.
//   node dev/tools/run.mjs dev/scenarios/shafts-look.js --arg tag=before                       → dev/shots/shafts_<tag>_<look>_f<n>.png
//   node dev/tools/run.mjs dev/scenarios/shafts-look.js --size 852x393 --arg tag=phone --arg shots=0   the phone's size, touch on, numbers only
const P = Player, gl = R.renderer.getContext(), px = new Uint8Array(4), SH = [4, 10, 18, 30], REPS = +(ARGS.reps || 5), out = {};
if (ARGS.tag === 'phone' || R.w < 1000) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
const old = 'shaftStyle' in Settings.DEFAULTS, shared = (typeof SHARED_DEFAULTS !== 'undefined' && SHARED_DEFAULTS.settings.shafts) ?? 1;
const looks = old ? [['screen', { shaftStyle: 0, shafts: shared }], ['beams', { shaftStyle: 1, beamShafts: 1 }], ['blades', { shaftStyle: 2, beamShafts: 1 }], ['off', { shaftStyle: 0, shafts: 0 }]]
  : [['beams', { beamShafts: 1 }], ['off', { beamShafts: 0 }]];
const sv = { ...Settings.v };
async function take(tag, set, shots) {
  Object.assign(Settings.v, sv, set); __reseed(7);
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); __run(0.6); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.18; __run(0.4);
  const e = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 2.1, P.z + Math.cos(P.yaw) * 2.1, { spawn: 'none' }); e.cooldown = 99; e.hp = e.maxHp = 400; __run(0.3);
  const c = e.center, mx = (P.x + c[0]) / 2, mz = (P.z + c[2]) / 2, cy = P.y + 1.3; FX.reset(); Cam.trauma = 0;
  Deflect.fx({ kind: 'melee', weight: 'heavy', x: mx, y: cy, z: mz, fx: c[0], fy: c[1] + 0.2, fz: c[2] }, 'heavy');
  const ms = [];
  for (let i = 1; i <= 42; i++) { const t0 = performance.now(); __run(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t0); if (shots && SH.includes(i)) __shot(`shafts_${ARGS.tag || 'x'}_${tag}_f${i}`); }
  return ms.reduce((a, b) => a + b, 0) / ms.length;
}
for (const [tag, set] of looks) {
  const runs = []; for (let r = 0; r < REPS; r++) runs.push(await take(tag, set, r === 0 && ARGS.shots !== 0 && tag !== 'off'));
  runs.sort((a, b) => a - b); out[tag] = +runs[runs.length >> 1].toFixed(2);
}
Object.assign(Settings.v, sv); await Promise.all(window.__shots);
return { size: `${R.w}x${R.h}`, touch: Touch.on, looks: looks.map((l) => l[0]), msPerFrameMedian: out, vsOff: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, +(v - out.off).toFixed(2)])), errs: __errs.slice(0, 3) };
