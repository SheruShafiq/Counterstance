// What the walk home costs a frame (CS-030, Day 2 · 12:17; rule 10): the square with its crowd and fighters vs the same street with them hidden,
// in turns, every frame timed to the GPU's finish (a pixel read); its draw calls. Run it at the phone's size.
//   node dev/tools/run.mjs dev/scenarios/walk-cost.js --size 852x393 [--arg phone=1]
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); Touch.on = true; R.resize(); HUD.resize(); }
const gl = R.renderer.getContext(), px = new Uint8Array(4), out = { on: [], off: [] };
Campaign.start({ v: 1, place: 'approach', stage: 1, clock: DAY2.WALK, explore: false, serial: 0 }); Player.x = 1.2; Player.z = 79; Player.y = 0; Player.yaw = Math.PI; Cam.yaw = 0; __run(3);
const S = Day2.scene, vis = (v) => { for (const k of S.kids) k.fig.setVisible(v); for (const m of S.mesh) m.visible = v; };
R.renderer.info.autoReset = false; const time = (n) => { const d = []; let calls = 0; for (let i = 0; i < n; i++) { const t0 = performance.now(); R.renderer.info.reset(); __run(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); d.push(performance.now() - t0); calls = Math.max(calls, R.renderer.info.render.calls); } d.sort((a, b) => a - b); return { med: +d[n >> 1].toFixed(2), calls }; };
for (let t = 0; t < 3; t++) for (const k of ['on', 'off']) { vis(k === 'on'); out[k].push(time(90)); }
vis(true); return { out, kids: S.kids.length, phone: Club.phone(), errs: __errs.slice(0, 3) };
