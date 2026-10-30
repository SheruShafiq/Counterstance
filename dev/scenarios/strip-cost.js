// The strip at 03:00 with its taken placed (CS-030, js/chapter4.js OldStrip): the desktop frame's cost, from the mouth and from the middle
// (HQ, FB-1167: desktop only; through slot.mjs at a quiet load). GPU timed with gl.finish around one render; the game's step timed alone.
//   node dev/tools/slot.mjs -- node dev/tools/run.mjs dev/scenarios/strip-cost.js --size 1920x1080
await import('/dev/drive.js');
Settings.set('hero', 'vee'); Player.setHero('vee', true); Settings.set('perfHud', false);
Campaign.start({ v: 1, place: 'strip', stage: 5, clock: 183600, explore: false, serial: 0 }); __run(4); Game.banner = null; if (ARGS.none) { for (const e of Enemies.list) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; __run(0.2); } // (--arg none=1: the strip without its taken, the baseline)
const gl = R.renderer.getContext(), P = Player, res = {};
const time = (n) => { const g = [], s = []; for (let i = 0; i < 60; i++) { let t0 = performance.now(); __run(1 / 60); s.push(performance.now() - t0); gl.finish(); t0 = performance.now(); R.render(); gl.finish(); g.push(performance.now() - t0); } const m = (a) => { a.sort((x, y) => x - y); return [+a[30].toFixed(2), +a[57].toFixed(2)]; }; res[n] = { render: m(g), step: m(s), draws: R.renderer.info.render.calls, tris: R.renderer.info.render.triangles, taken: Enemies.list.filter((e) => e.alive).length }; };
time('mouth'); time('mouth2'); P.x = 0; P.z = 20; P.y = 0; Cam.yaw = 0; __run(0.5); time('middle');
return { res };
