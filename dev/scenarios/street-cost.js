// What the 18:00 street costs a frame (CS-030, Day 2 · 18:00-18:17; rule 10): the walk with its crowd, lamps, cart and board vs the same
// street with them hidden, in turns; then the fight (Hal and the taken at their cap) as it is. Every frame timed to the GPU's finish (a
// pixel read); its draw calls. Run it at the phone's size.
//   node dev/tools/run.mjs dev/scenarios/street-cost.js --size 852x393 --arg phone=1
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); Touch.on = true; R.resize(); HUD.resize(); }
R.renderer.info.autoReset = false; const gl = R.renderer.getContext(), px = new Uint8Array(4), out = { on: [], off: [], fight: [] };
{ const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; }
const time = (n) => { const d = []; let calls = 0; for (let i = 0; i < n; i++) { const t0 = performance.now(); R.renderer.info.reset(); __run(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); d.push(performance.now() - t0); calls = Math.max(calls, R.renderer.info.render.calls); } d.sort((a, b) => a - b); return { med: +d[n >> 1].toFixed(2), p95: +d[Math.floor(n * 0.95)].toFixed(2), calls }; };
if (ARGS.base) { // the baseline: the club's first wave (Chapter 1) at its cap, the same timing
  Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87420, explore: false, serial: 0 }); __run(12); const n = Enemies.list.filter((e) => e.alive).length; for (let t = 0; t < 3; t++) out.fight.push(time(90)); return { base: out.fight, alive: n }; }
Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: 0 }); Player.x = 0; Player.z = 24; Player.y = 0; Player.yaw = Math.PI; Cam.yaw = 0; __run(3);
const S = Day2.scene, vis = (v) => { for (const k of S.kids) k.fig.setVisible(v); for (const m of S.mesh) m.visible = v; };
for (let t = 0; t < 3; t++) for (const k of ['on', 'off']) { vis(k === 'on'); out[k].push(time(90)); }
vis(true); S.f.hooked = true; Day2.still(S); __run(8); let g = 0; while (S.f.ph !== 'fight' && g++ < 900) __run(1 / 60); __run(3);
const alive = Enemies.list.filter((e) => e.alive).length; for (let t = 0; t < 3; t++) out.fight.push(time(90));
return { out, alive, kids: S.kids.length, phone: Club.phone(), ph: S.f.ph, errs: __errs.slice(0, 3), load: (await fetch('/__load').then((r) => r.text()).catch(() => '?')) };
