// The variety's cost on desktop (CS-191, 2026-11-04): twenty townsfolk near (their persona on, drawn each frame) and a crowd of 200 past
// the far tier's line drawn from 16 looks (before: Chapter 5's SEEDS) against CAST_LOOKS (after), timed to the GPU's finish, interleaved.
//   node dev/tools/run.mjs dev/scenarios/cast-variety-cost.js
const gl = R.renderer.getContext(), P = Player, out = {};
Variant.set('cast', 'B'); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; place(-95, 7, 0); __run(0.2);
const x0 = P.x, z0 = P.z; let crowd = [];
const clear = () => { for (const p of crowd) { p.fig.setVisible(false); p.fig.dispose(); } crowd = []; };
const time = (n) => { const ts = []; for (let i = 0; i < n; i++) { const t0 = performance.now(); __run(1 / 60); for (const p of crowd) p.draw(); Game.draw(1 / 60); gl.finish(); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return { p50: +ts[n >> 1].toFixed(2), p95: +ts[Math.floor(n * 0.95)].toFixed(2) }; };
const near = () => { clear(); for (let i = 0; i < 20; i++) crowd.push(Cast.person('townsfolk', x0 - 6 + (i % 10) * 1.3, z0 + 5 + Math.floor(i / 10) * 1.5, Math.PI, { seed: i + 1 })); };
const far = (looks) => { clear(); for (let i = 0; i < 200; i++) crowd.push(Cast.person('townsfolk', x0 - 30 + (i % 20) * 3, z0 + 40 + Math.floor(i / 20) * 3, Math.PI, { seed: 1 + (i * 7) % looks })); for (let i = 0; i < looks + 20; i++) { __run(1 / 60); for (const p of crowd) p.draw(); Game.draw(1 / 60); } };
const none = () => clear();
out.none = time(120);
for (const k of [0, 1]) { near(); time(20); out['near20_' + k] = time(180); }
for (const k of [0, 1]) { far(16); out['far200_16looks_' + k] = time(180); far(CAST_LOOKS); out['far200_' + CAST_LOOKS + 'looks_' + k] = time(180); }
out.shapes = Object.keys(CastFar.kinds).length; out.bakeMs = +CastFar.bakeMs.toFixed(0); clear();
return out;
