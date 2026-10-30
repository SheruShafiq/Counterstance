// The cycle (js/cycle.js; CS-030's 00:50 flight): the quarantine line's leg ridden from both seats, the play camera at speed. Vee drives
// (straight down the avenue, held throttle: the route's ramp at z 47 and its flight; then a boost), then Clyde rides behind (the bike on its
// own driving, as the stand-in drives it: late on the turns). Frames: dev/shots/cycle_<seat>_<moment>.png; the numbers come back as JSON.
//   node dev/tools/run.mjs dev/scenarios/cycle.js --size 1280x720 [--arg only=driver|rider] [--arg compare=1 (cruise beside boost, the jump)]
//   node dev/tools/slot.mjs -- node dev/tools/run.mjs dev/scenarios/cycle.js --size 852x393 --arg only=none --arg perf=1   (the phone's frame)
const P = Player, out = {}, ONLY = String(ARGS.only || 'driver,rider').split(',');
const shot = async (n) => { Game.draw(1 / 60); await __shot('cycle_' + n); (out.shots ||= []).push(n); };
const ride = async (seat) => {
  P.setHero(seat === 'driver' ? 'vee' : 'clyde', true); Campaign.start(null, 'line'); Campaign.explore = true; __run(0.5); Cycle.route('flight', { leg: 2 }); __run(0.3); Cam.yaw = Cycle.bike.yaw + Math.PI; Cam.pitch = 0.18;
  const r = out[seat] = { mounted: P.state === 'ride' && Cycle.mine === seat, top: 0, air: 0, yaw0: Cam.yaw, crashes: 0 }; Cycle.on('crash', () => r.crashes++);
  const go = async (sec, each) => { for (let i = 0; i < Math.round(sec * 60); i++) { __run(1 / 60); const b = Cycle.bike; r.top = Math.max(r.top, Math.hypot(b.vx, b.vz)); if (b.air) r.air++; if (each) await each(i, b); } };
  if (seat === 'driver') {
    hold('KeyW', true); await go(1.6); await shot('driver_speed');
    let flew = false; await go(2.2, async (i, b) => { if (b.air && !flew && b.vy < 1) { flew = true; await shot('driver_ramp'); } }); r.flew = flew;
    hold('ShiftLeft', true); await go(2 / 60); hold('ShiftLeft', false); await go(0.25); await shot('driver_boost'); await go(0.8);
    hold('KeyD', true); await go(0.35); await shot('driver_lean'); hold('KeyD', false); hold('KeyW', false); await go(0.6);
  } else {
    await go(2.2); await shot('rider_speed'); Input.press('attack'); await go(0.05); await shot('rider_shoot'); await go(2.5); await shot('rider_turns');
  }
  r.top = +r.top.toFixed(1); r.camYawKept = +(Cam.yaw - r.yaw0).toFixed(4); r.state = P.state; Cycle.stop(); __run(0.2);
};
for (const s of ONLY) if (s === 'driver' || s === 'rider') await ride(s);
// cruise against boost (HQ FB-1151: "side by side, same place, same frame"): both at z 64 down the avenue, the camera behind her; then the
// ramp's jump at its lip, its top and the landing (the bike's size held on screen)
if (ARGS.compare) {
  const run = async (boostAt, tag) => { P.setHero('vee', true); Campaign.start(null, 'line'); Campaign.explore = true; __run(0.5); Cycle.route('flight', { leg: 2 }); __run(0.3); Cam.yaw = Cycle.bike.yaw + Math.PI; Cam.pitch = 0.18; hold('KeyW', true);
    let boosted = false; for (let i = 0; i < 600 && Cycle.bike.z > 64; i++) { if (!boosted && boostAt && Cycle.bike.z < boostAt) { boosted = true; hold('ShiftLeft', true); __run(2 / 60); hold('ShiftLeft', false); } __run(1 / 60); }
    (out.compare ||= {})[tag] = +Math.abs(Cycle.bike.v).toFixed(1); out.compare[tag + 'Boosting'] = Cycle.bike.boostT > 0; Game.banner = null; await shot('compare_' + tag); };
  await run(0, 'cruise'); await run(74, 'boost');
  const b = () => Cycle.bike; let ph = 0; for (let i = 0; i < 300 && ph < 3; i++) { __run(1 / 60); const q = b(); if (ph === 0 && q.air) { ph = 1; await shot('jump_lip'); } else if (ph === 1 && q.air && q.vy < 0.3) { ph = 2; await shot('jump_top'); } else if (ph === 2 && !q.air) { ph = 3; __run(4 / 60); await shot('jump_land'); } }
  hold('KeyW', false); Cycle.stop();
}
// the frame's cost on the route (--arg perf=1, at the phone's size through slot.mjs): Vee at speed down the line, 4 s drawn, CPU and GPU timed
if (ARGS.perf) { P.setHero('vee', true); Campaign.start(null, 'line'); __run(0.5); Cycle.route('flight', { leg: 2 }); __run(0.3); Cycle.botDrive = true; __run(1.5);
  const gl = R.renderer.getContext(), ms = []; for (let i = 0; i < 240; i++) { const t0 = performance.now(); __run(1 / 60); Game.draw(1 / 60); gl.finish(); ms.push(performance.now() - t0); }
  ms.sort((a, b) => a - b); out.perf = { p50: +ms[120].toFixed(2), p95: +ms[228].toFixed(2), worst: +ms[239].toFixed(2), v: +Cycle.bike.v.toFixed(1), size: `${R.w}x${R.h}` }; Cycle.botDrive = false; Cycle.stop(); }
out.errs = window.__errs.slice(0, 4);
return out;
