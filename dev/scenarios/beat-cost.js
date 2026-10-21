// What the charge beats cost a frame (CS-239, FB-1002, 2026-10-21; rule 10: phones must perform): each beat's moment played with its scale at
// 0 (today's look) and at 1, in turns (the Mac's load drifts: memory "measure perf on a quiet Mac"), every frame timed to the GPU's finish
// (a pixel read), and BeatFX's own share of the CPU (its tick, the edges and the drawing calls). Run it at the phone's size.
//   node dev/tools/run.mjs dev/scenarios/beat-cost.js --size 852x393 [--arg turns=3]
const P = Player, gl = R.renderer.getContext(), px = new Uint8Array(4), turns = +(ARGS.turns || 3), out = {};
let tb = 0; const tick = BeatFX.tick; BeatFX.tick = function (...a) { const t = performance.now(); try { return tick.apply(this, a); } finally { tb += performance.now() - t; } };
const setup = (k) => { __reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); __run(0.6); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.18; Settings.v.beatFist = Settings.v.beatFlare = Settings.v.beatCatch = k;
  const e = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 4, P.z + Math.cos(P.yaw) * 4, { spawn: 'none' }); e.cooldown = 99; __run(0.3); FX.reset(); return e; };
const time = (n, each) => { const d = []; let quads = 0; tb = 0; for (let i = 0; i < n; i++) { if (each) each(i); const t0 = performance.now(); __run(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); d.push(performance.now() - t0); quads = Math.max(quads, FX.add_.n + FX.norm_.n); }
  d.sort((a, b) => a - b); return { avg: d.reduce((a, b) => a + b, 0) / n, p95: d[Math.floor(n * 0.95)], quads, beat: tb / n }; };
const moments = {
  fist: (k) => { setup(k); Combat.debt = 30; hold('Mouse0', true); Input.mouse.b[0] = true; __run(3, () => P.state === 'iaiCharge' && P.iaiLevel >= 3); const r = time(60); hold('Mouse0', false); Input.mouse.b[0] = false; __run(1); return r; },
  flare: (k) => { setup(k); Combat.debt = 8; hold('KeyE', true); const r = time(120); hold('KeyE', false); __run(1); return r; },
  catch: (k) => { const e = setup(k); return time(60, (i) => { if (i === 0) { Combat.streak = 6; const c = e.center; Deflect.fx({ kind: 'melee', weight: 'heavy', x: (P.x + c[0]) / 2, y: P.y + 1.3, z: (P.z + c[2]) / 2, fx: c[0], fy: c[1] + 0.2, fz: c[2] }, 'heavy'); } }); },
};
for (const m in moments) { const acc = { 0: [], 1: [] }; for (let t = 0; t < turns; t++) for (const k of t % 2 ? [1, 0] : [0, 1]) acc[k].push(moments[m](k));
  const mean = (L, f) => L.reduce((a, r) => a + r[f], 0) / L.length, row = (k) => `${mean(acc[k], 'avg').toFixed(2)} ms avg, p95 ${mean(acc[k], 'p95').toFixed(2)}, ${Math.round(mean(acc[k], 'quads'))} quads, beatfx ${mean(acc[k], 'beat').toFixed(3)} ms`;
  out[m] = { off: row(0), on: row(1) }; }
BeatFX.tick = tick; Settings.v.beatFist = Settings.v.beatFlare = Settings.v.beatCatch = 1;
return { size: `${R.w}x${R.h}`, frames: 'every frame to the GPU\'s finish, the beat\'s moment, at 0 (off) and 1 (on), in turns', ...out, errs: __errs.slice(0, 3) };
