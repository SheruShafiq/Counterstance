// Crew k, COUNTERS: Clyde's Sun Gun (24 Weight). The charge, the shot held, the square lit: an operator about four metres back, behind his shoulder
// so the transform word reads over him and the 70 m gold beam runs away from the lens, craters along it.
window.SHOT = { pre: 1.2, dur: 6.5,
  setup() { town('port', 0, 26, Math.PI, 'clyde'); autoParry(true); Combat.debt = 26; window.G = [...ring('ronin', 6, 5, 0, 15, 0.3, { spawn: 'none' }), ...ring('brute', 2, 2, 0, 15, 0.9, { spawn: 'none' })]; for (const e of G) { blue(e); e.cooldown = 99; } },
  each(k, t) { const P = Player; P.faceTo(0, 15);
    if (t > 0.1 && t < 0.15) press('KeyE'); if (t > 0.1 + PL.GATHER_LEVELS[1] + 0.2 && t < 1.5) up('KeyE');
    if (t > 1.7 && t < 3.3) press('Mouse0'); else up('Mouse0');
    // the framing (take 3: between take 1, where he filled the frame, and take 2, where the transform word was too small): looking down the beam (the camera never turns the hero)
    Cam.cine = { pos: new THREE.Vector3(P.x + 1.0, P.y + 1.9, P.z + 4.2), look: new THREE.Vector3(P.x, P.y + 1.6, P.z - 12), k: 6, fovAdd: -2 };
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} form=${Player.gun && Player.gun.form} debt=${Combat.debt} alive=${G.filter((e) => e.alive).length}` : null; },
};
