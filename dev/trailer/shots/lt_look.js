// Look-dev: Love Town from a few spots (stills every 0.6 s).
const spots = [[0, 4, Math.PI, 0.05], [0, -20, Math.PI, 0.1], [0, -66, Math.PI, 0.12], [0, -160, Math.PI, 0.0], [0, -262, Math.PI, 0.3], [0, -300, Math.PI, 0.15], [0, 4, Math.PI * 0.6, -0.1]];
let cur = -1;
window.SHOT = { pre: 0.3, dur: spots.length * 0.6, hud: 'none', stills: spots.map((_, i) => i * 36 + 30),
  setup() { loveTown(); startSet(0, 4, Math.PI); },
  each(k, t) { const i = Math.max(0, Math.floor(t / 0.6)); if (i !== cur && i < spots.length) { cur = i; const [x, z, yaw, p] = spots[i]; place(x, z, yaw + Math.PI); Player.yaw = yaw; Cam.yaw = yaw + Math.PI; Cam.pitch = p; Cam.look.set(x, Player.y + 1.3, z); } },
};
