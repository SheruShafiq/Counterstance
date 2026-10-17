// The hero swap, timed (CS-119, 2026-10-17, the user's wife on her iPhone: "It takes longer than it needs to, to adjust switch"): the
// press (Player.setHero) to control, in real milliseconds: the call itself, the frames after it (a figure built and its shaders compiled
// land there), and the camera's settle (how long until it is within 5% of where it is going).
//   node dev/tools/run.mjs dev/scenarios/swap-time.js                 → each swap: cold (a figure never built), then warm
//   node dev/tools/run.mjs dev/scenarios/swap-time.js --arg prep=1    → the Playground's preparing first (Touch.prepSwap), as a phone does
Settings.set('touchMode', 1); Touch.apply();
Game.startPlayground(9); __run(0.5);
const r = R.renderer, progs = () => (r.info.programs || []).length;
if (ARGS.prep) { const t = performance.now(); if (typeof PG !== 'undefined' && PG.prepSwap) PG.prepSwap(); __run(0.1); var prepMs = Math.round(performance.now() - t); }
const swap = (h) => {
  const p0 = progs(), t0 = performance.now(); Player.setHero(h); const call = performance.now() - t0, frames = [];
  for (let i = 0; i < 6; i++) { const f0 = performance.now(); __run(1 / 60); frames.push(Math.round(performance.now() - f0)); }
  const total = Math.round(performance.now() - t0); let settle = 0; const d0 = Cam.dist;
  for (let i = 0; i < 120; i++) { __run(1 / 60); } const dEnd = Cam.dist;
  // replay the settle from the swap: how long the distance took to get within 5% of its change (a second run of the same swap's camera)
  return { hero: h, callMs: Math.round(call), firstFrames: frames, toControlMs: total, newPrograms: progs() - p0, camFrom: +d0.toFixed(2), camTo: +dEnd.toFixed(2) };
};
const settle = (h) => { // the camera's distance after a swap, sampled each frame, until within 5% of its end
  Player.setHero(h === 'clyde' ? 'vee' : 'clyde', true); __run(2); const a = Cam.dist; Player.setHero(h, true); const ds = [];
  for (let i = 0; i < 150; i++) { __run(1 / 60); ds.push(Cam.dist); } const b = ds[ds.length - 1], i95 = ds.findIndex((d) => Math.abs(d - b) <= Math.abs(a - b) * 0.05);
  return { hero: h, from: +a.toFixed(2), to: +b.toFixed(2), settleS: +((i95 + 1) / 60).toFixed(2) };
};
const out = { prepMs: typeof prepMs === 'number' ? prepMs : null, swaps: [swap('clyde'), swap('vee'), swap('clyde'), swap('vee')], camera: [settle('clyde'), settle('vee')], errs: window.__errs.slice(0, 3) };
return out;
