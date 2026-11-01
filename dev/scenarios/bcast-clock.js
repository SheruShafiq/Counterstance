// The 05:30 clock beside Clyde's head, clear of the line's box, at the window's size (HQ's gate, 2026-11-01: 1280x720 and 1920x1080): the strip
// at 05:30, the two set on the north bridge, the mesh talk run to its last line, the frame while the clock is held; and the chip quiet under the talk.
//   node dev/tools/run.mjs dev/scenarios/bcast-clock.js --size 1920x1080 [--arg hero=clyde] → dev/shots/bcastclock_<hero>_<w>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, info = {}, w = innerWidth;
Settings.set('hero', hero); P.setHero(hero, true);
Campaign.start({ v: 1, place: 'strip', stage: 5, clock: 192600, explore: false, serial: 0 }); __run(2.5); Game.banner = null;
P.x = 6; P.z = 60; P.y = 8.4; P.yaw = Math.PI; Cam.yaw = 0; P.vx = P.vy = P.vz = 0; P.onGround = true; __run(3);
const F = () => OldStrip.scene.f; info.chipTalk = !!(Teach.cur && Teach.k > 0.5); await __shot(`bcastclock_${hero}_${w}_talk`);
for (let i = 0; i < 60 * 60 && !(F().clk && F().clk.t > 0.8); i++) __run(1 / 60);
info.clk = !!F().clk; info.box = (() => { const b = document.querySelector('.dlg, #dlg, .dialogue'); return b ? b.getBoundingClientRect().toJSON() : null; })();
await __shot(`bcastclock_${hero}_${w}`);
await Promise.all(window.__shots); return { info, errs: __errs.slice(0, 5) };
