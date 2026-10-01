// Showcase 3: the rush at full: a sprint, the coil held through its charge and five Weight burns, the break, 250 m of
// boulevard at the top speed, and into a crowd at the end: the spin.
let st = 0;
const tl = timeline([[-0.4, 'tap', 'ShiftLeft'], [0.3, 'down', 'ShiftLeft'], [3.0, 'up', 'ShiftLeft']]);
window.SHOT = { pre: 0.6, dur: 8,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(60, -18, Math.PI); Combat.debt = 12;
    window.G = ring('ronin', 6, 2.2, 60, -142, 0.3); for (const e of G) { e.hp = e.maxHp = 60; e.cooldown = 99; } },
  each(k, t) {
    const P = Player; if (t > -0.5) steer((60 - P.x) * 0.1, -1);
    for (const e of G) { if (!e.home && e.state !== 'spawn') e.home = [e.x, e.z]; if (e.home && P.z > e.z + 6) { e.x = e.home[0]; e.z = e.home[1]; e.vx = e.vz = 0; } } // they wait where they stand (off a 9 m roof they'd walk into the drop)
    tl(t);
    if (st === 0 && P.z < -137.6) { st = 1; press('Mouse0'); } else if (st === 1) { up('Mouse0'); st = 2; }
    chase({ back: 4.2, up: 0.95, lookUp: 1.4, side: 1.3, ahead: 3, k: 16, turn: 0.05, fov: -4 });
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state}${Player.attack ? ':' + Player.attack.key : ''} z=${Player.z.toFixed(0)} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)} bonus=${(Player.rushBonus || 0).toFixed(1)} debt=${Combat.debt} E=${G.slice(0,3).map((e) => e.state + "@" + e.x.toFixed(0) + "," + e.y.toFixed(1) + "," + e.z.toFixed(0)).join(" ")}` : null; },
};
