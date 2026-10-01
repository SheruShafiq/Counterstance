// Showcase 1, one take: a launch pad throws the hero 250 m over Love Town; the whole way down in a dive;
// the landing, held to charge the wave as far as the Weight goes, let go through a crowd.
let st = 0, landT = 0;
window.SHOT = { pre: 0.5, dur: 22, log0: true,
  setup() { cam({ camDist: 0.85 }); plaza(0, -297, Math.PI); pad(0, -302.5, 250); Combat.debt = 40;
    window.G = ring('ronin', 8, 5.5, 0, -313, 0.2); for (const e of G) { e.cooldown = 99; e.hp = e.maxHp = 150; } },
  each(k, t) {
    const P = Player;
    if (st === 0 && t > 2.2) { st = 1; steer(0, -1, 0.45); }
    if (st === 1 && !P.onGround) { st = 2; steer(null); }
    if (st === 2 && P.vy < -4) { st = 3; }
    if (st === 3 && P.vy < -12) { press('KeyC'); st = 4; }
    if (st >= 3 && st < 5 && !P.onGround) steer(-P.x * 0.02, (-312 - P.z) * 0.02, 0.6);
    if (st === 4 && P.onGround) { st = 5; landT = t; steer(null); }
    if (st === 5 && t > landT + 1.3) { up('KeyC'); st = 6; }
    if (st <= 1) chase({ back: 4.2, up: 1.0, lookUp: 1.6, side: 1.4, ahead: 1, k: 8, turn: 0.03, fov: -6 });
    else if (P.vy > 0) chase({ back: 3.6, up: 3.2, lookUp: -1.4, side: 2.0, ahead: 0, k: 40, turn: 0.02, fov: 14 }); // rising: above him, looking down past him at the colony falling away
    else chase({ back: 4.5, up: P.onGround ? 4.5 : 3.0, lookUp: -2.0, side: 2.0, ahead: 0, k: P.onGround ? 5 : 30, turn: 0.02, fov: 10 });
  },
  log(k) { return k % 30 === 0 ? `${k} st=${st} ${Player.state} y=${Player.y.toFixed(0)} vy=${Player.vy.toFixed(0)} z=${Player.z.toFixed(1)} alive=${G.filter((e) => e.alive).length} debt=${Combat.debt}` : null; },
};
