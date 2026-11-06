// v5 take, bars 14-17 (Vee, the blade: big air): the Long Streets at night, the game's camera, the HUD on. The charged jump held with
// 30 Weight (the gold tiers ringing, the street cracking: no ceiling on a charge), let go: up over the street; the dive at the top, down into
// a ring of ronin; the landing's wave. (e_m_bigair's inputs, in a real place, on the player's camera: the mouse lifts with her and comes down.)
const tl = timeline([[-2.2, 'down', 'Space'], [0.0, 'up', 'Space'], [0.95, 'down', 'KeyC']]);
let landed = 0;
window.SHOT = { pre: 2.6, dur: 6.2, hud: 'full', notes: false,
  setup() { town('approach', 0, 70, Math.PI, 'vee'); cam({ camDist: 0.85 }); Combat.debt = 30;
    window.G = ring('ronin', 8, 5.5, 0, 52, 0.3, { spawn: 'none' }); for (const e of G) { e.hp = e.maxHp = 120; e.cooldown = 99; } },
  each(k, t) { const P = Player; tl(t);
    if (t > 0.9 && !P.onGround) steer(0 - P.x, 52 - P.z, 0.7); else if (t > 0) steer(null);
    if (P.onGround && t > 1.5 && !landed) landed = 1;
    if (landed === 1) { up('KeyC'); landed = 2; }
    const want = !P.onGround && t > 0 && t < 1.3 ? -0.25 : 0.16; Cam.pitch += (want - Cam.pitch) * 0.06; yawTo(0, 52, t < 0 ? 1 : 0.05); },
  log(k) { const P = Player; return k % 10 === 0 ? `${((k - 156) / 60).toFixed(2)} ${P.state} y=${P.y.toFixed(1)} vy=${P.vy.toFixed(1)} z=${P.z.toFixed(1)} jt=${P.jumpTier} debt=${Combat.debt} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
