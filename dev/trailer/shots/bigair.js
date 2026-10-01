// A charged jump (Weight burns for height, the roof cracks), the dive back down (hold C), the wave on landing.
const tl = timeline([[-3.6, 'down', 'Space'], [0.0, 'up', 'Space'], [0.85, 'down', 'KeyC']]);
window.SHOT = {
  pre: 3.8, dur: 6,
  setup() { cam({ camDist: 0.9 }); arena(Math.PI); window.G = ring('ronin', 6, 7, 0, -4, 0.3); for (const e of G) e.cooldown = 99; Combat.debt = 30; },
  each(k, t) { tl(t); if (t < 0) { Cam.pitch = 0.05; yawTo(0, -4, 1); } if (Player.onGround && t > 2 && Player.state === 'free') up('KeyC'); },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} vy=${Player.vy.toFixed(1)} jc=${Player.jumpTier} alive=${Enemies.list.filter(e => e.alive).length} debt=${Combat.debt}` : null; },
};
