// The One Cut in the plaza: every blow kills; the quick one, read, is worth a hundred.
window.SHOT = { pre: 2.0, dur: 12,
  setup() { cam({ camDist: 0.75 }); plaza(0, -304, Math.PI); autoParry(true); window.E = Enemies.spawn('herald', 0, -307, {}); },
  each(k, t) { operator([Player, E], { yaw: 0.85, dist: 6, up: 0.9, follow: 0.5, lookUp: 1.6, k: 3, fov: -6 }); },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} lit=${FX.lit.toFixed(2)}` : null; },
};
