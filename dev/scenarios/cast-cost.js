// The cast's cost on desktop (CS-191, HQ 2026-10-30: "an arcade wave of 20, cast against the old bodies, frame time on this Mac"): twenty
// enemies of the seven kinds fighting an invulnerable hero at Playground station 9, 180 frames each way, timed to the GPU's finish
// (gl.finish), A (the mannequins) and B (the cast) interleaved twice so the Mac's drift falls on both.
//   node dev/tools/run.mjs dev/scenarios/cast-cost.js
const gl = R.renderer.getContext(), types = Object.keys(CAST_ENEMY), out = { A: [], B: [] };
Game.startPlayground(9); __run(0.5); PG.invulnerable = true;
const wave = (opt) => { for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Variant.set('cast', opt); __run(0.1);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = 5 + (i % 3) * 2.5; Enemies.spawn(types[i % types.length], Player.x + Math.cos(a) * r, Player.z + Math.sin(a) * r, { spawn: 'none' }); } __run(1); };
const time = (n) => { const ts = []; for (let i = 0; i < n; i++) { const t0 = performance.now(); __run(1 / 60); gl.finish(); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return { p50: +ts[n >> 1].toFixed(2), p95: +ts[Math.floor(n * 0.95)].toFixed(2) }; };
for (const opt of ['A', 'B', 'A', 'B']) { wave(opt); time(30); out[opt].push(time(180)); }
out.alive = Enemies.list.filter((e) => e.alive).length; Variant.set('cast', 'B');
return out;
