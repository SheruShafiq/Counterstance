// Evolution trailer, crew m (MOVEMENT): copy of bigair.js (charged jump, the dive back down, the wave on landing) with ONE fix: a chase camera
// behind Vee the whole take, so the camera keeps her in frame in the air and in the burst (the stock camera framed the burst and lost her).
const tl = timeline([[-3.6, 'down', 'Space'], [0.0, 'up', 'Space'], [0.85, 'down', 'KeyC']]);
window.SHOT = {
  pre: 3.8, dur: 6,
  setup() { cam({ camDist: 0.9 }); arena(Math.PI); window.G = ring('ronin', 6, 7, 0, -4, 0.3); for (const e of G) e.cooldown = 99; Combat.debt = 30; },
  each(k, t) { tl(t); if (t < 0) { Cam.pitch = 0.05; yawTo(0, -4, 1); } if (Player.onGround && t > 2 && Player.state === 'free') up('KeyC');
    if (t > -0.2) chase({ back: 4.5, up: 1.6, lookUp: 1.2, side: 1.5, ahead: 1, k: 10, turn: 0.05, fov: -4 }); },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} vy=${Player.vy.toFixed(1)} jc=${Player.jumpTier} alive=${Enemies.list.filter(e => e.alive).length} debt=${Combat.debt}` : null; },
};
