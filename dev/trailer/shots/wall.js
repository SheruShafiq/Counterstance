// The Wall: the dancer's hundred cuts, the player reads the first blow and every blow after is answered.
window.SHOT = {
  pre: 0.4, dur: 3.6, stills: [20, 60, 120, 200],
  setup() {
    cam({ camDist: 0.62 });
    const d = __stageWall(); window.D = d; Cam.pitch = 0.08;
  },
  each(k, t) { yawTo(D.x, D.z, 0); if (k === 1) { Cam.yaw = Math.atan2(Player.x - D.x, Player.z - D.z) + 1.2; } },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} ${D.state} lit=${FX.lit.toFixed(2)} flow=${Combat.flow.count}` : null; },
};
