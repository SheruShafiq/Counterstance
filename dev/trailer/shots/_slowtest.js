// Dev test: sprint down the Love Town runway; slow motion (SHOT.timescale) from t=0.5 to 1.5 at 0.25, then 0.5 to 2.5, then 1.
// Logs the hero's z every frame to see whether the motion steps evenly when the clock is slowed.
const tl = timeline([[0.05, 'down', 'ShiftLeft']]);
const zs = [];
window.SHOT = {
  pre: 0.9, dur: 3, smooth: window.__SMOOTH,
  timescale: (t) => t < 0.5 ? 1 : t < 1.5 ? 0.25 : t < 2.5 ? 0.5 : 1,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -9, Math.PI); Combat.debt = 6; },
  each(k, t, gt) { steer(-Player.x * 0.15, -1); tl(t); chase({ back: 4, up: 0.9, lookUp: 1.5, ahead: 2.5, k: 14, turn: 0.05, fov: -14 }); if (t >= 0) zs.push(Player.z); },
  log(k) { return k === 60 * 3.9 - 1 ? 'dz ' + zs.slice(1).map((z, i) => ((zs[i] - z) * 100).toFixed(0)).join(' ') : null; },
};
