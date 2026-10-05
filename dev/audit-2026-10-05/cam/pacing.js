// Audit (cam): the fixed 1/120 s step with no interpolation, driven at the display rates players have (60, 90, 120, 144 Hz,
// with the ±0.5 ms jitter real rAF has). The harness always steps at exactly 60 Hz, so this path is never exercised.
// For each rate: how many sim steps each frame ran, and how unevenly the hero's displayed position advances (judder),
// against the same run with render-time interpolation (prev/cur step blended by acc/STEP) computed alongside.
R.render = () => {};
const out = {};
const rates = (ARGS.rates ? String(ARGS.rates).split(',').map(Number) : [60, 90, 120, 144]);
let rs = 12345; const rnd = () => { rs = (rs * 48271) % 2147483647; return rs / 2147483647; };
for (const hz of rates) {
  Game.startPlayground(9); __run(0.6);
  for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
  __run(0.1); place(-95, 6, 0); Player.maxHp = Player.hp = 1e6; Cam.yaw = 0; Cam.pitch = 0.2;
  hold('KeyD', true); __run(0.8); // up to speed, strafing right across the view
  // record the body before and after every sim step
  let prev = { x: Player.x, z: Player.z }, cur = { x: Player.x, z: Player.z };
  const sim = Game.simulate.bind(Game); Game.simulate = (dt) => { prev = { x: Player.x, z: Player.z }; sim(dt); cur = { x: Player.x, z: Player.z }; };
  const steps = {}, raw = [], lerped = [], dts = [], camX = [], heroSX = []; let lastRaw = null, lastLerp = null;
  const N = Math.round(hz * 1.5);
  for (let i = 0; i < N; i++) {
    const dt = 1000 / hz + (rnd() - 0.5) * 2 * (ARGS.jit ?? 0.5); // real rAF timestamps wobble about half a millisecond
    window.__t += dt; Game.frame(window.__t); window.__fireTimers();
    steps[Perf.steps] = (steps[Perf.steps] || 0) + 1;
    const a = clamp01((Game.acc || 0) / STEP), lx = prev.x + (cur.x - prev.x) * a, lz = prev.z + (cur.z - prev.z) * a;
    if (lastRaw) { raw.push(Math.hypot(Player.x - lastRaw.x, Player.z - lastRaw.z)); lerped.push(Math.hypot(lx - lastLerp.x, lz - lastLerp.z)); dts.push(dt / 1000); }
    lastRaw = { x: Player.x, z: Player.z }; lastLerp = { x: lx, z: lz };
    R.camera.updateMatrixWorld(); const s = R.toScreen(Player.x, Player.y + 1.1, Player.z); heroSX.push(s[0]);
  }
  Game.simulate = sim; hold('KeyD', false);
  // judder: each frame's displacement against speed x that frame's real dt, as a fraction of the mean step
  const v = raw.reduce((q, d) => q + d, 0) / dts.reduce((q, d) => q + d, 0);
  const err = (arr) => { const e = arr.map((d, i) => d - v * dts[i]), m = v * dts.reduce((q, d) => q + d, 0) / dts.length; return { rmsPctOfFrameMove: Math.round(100 * Math.sqrt(e.reduce((q, x) => q + x * x, 0) / e.length) / m), frozenFrames: arr.filter((d) => d < 1e-6).length, doubleFrames: arr.filter((d) => d > 1.6 * m).length }; };
  // the hero's screen x, frame to frame (the camera follows in real time; a body that moves in steps shakes against it)
  const dsx = heroSX.slice(1).map((x, i) => x - heroSX[i]), mdsx = dsx.reduce((q, x) => q + x, 0) / dsx.length;
  out[hz + 'Hz'] = { frames: N, stepsPerFrame: steps, speed: Math.round(v * 10) / 10, noInterp: err(raw), withInterp: err(lerped),
    heroScreenJitterPx: Math.round(10 * Math.sqrt(dsx.reduce((q, x) => q + (x - mdsx) ** 2, 0) / dsx.length)) / 10 };
}
return out;
