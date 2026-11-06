// v5 take, bars 18-21 (Clyde, the gun, moving): the Long Streets on the game's camera, the HUD on. Every Shift is a blast behind him that
// throws him on, every jump in the air another blast (jumps that never run out: the user, 2026-10-07, "THE GUNS TRANSLATE SO WELL TO
// MOVEMENT"), the slide's launch, and the meteor at the end: up on a blast, down on the gun into the street. Shells topped up (an empty gun
// is a grounded man: README).
let n = 0;
window.SHOT = { pre: 0.8, dur: 8.0, hud: 'full', notes: false,
  setup() { town('approach', -2, 120, Math.PI, 'clyde'); cam({ camDist: 0.85 });
    window.G = ring('ronin', 6, 4, -1, 66, 0.3, { spawn: 'none' }); for (const e of G) { e.hp = e.maxHp = 150; e.cooldown = 99; } },
  each(k, t) { const P = Player; if (P.gun) P.gun.ammo = Math.max(P.gun.ammo, 6); steer((-1 - P.x) * 0.15, -1);
    if (t > -0.6 && t < -0.58) press('ShiftLeft'); else if (t > -0.56 && t < -0.54) up('ShiftLeft');
    const ph = Math.floor(Math.max(0, t) * 60);
    if (t > 0.4 && t < 5.4) { if (ph % 52 === 0) press('Space'); if (ph % 52 === 16) up('Space'); if (ph % 52 === 28) press('ShiftLeft'); if (ph % 52 === 31) up('ShiftLeft'); }
    if (t > 5.4 && t < 5.45) press('Space'); if (t > 5.62 && t < 5.67) up('Space');
    if (t > 5.9 && t < 5.95) press('KeyC'); if (t > 7.4 && t < 7.45) up('KeyC');
    yawTo(-1, P.z - 30, 0.05); Cam.pitch += ((P.y > 3 ? 0.3 : 0.12) - Cam.pitch) * 0.05; },
  log(k) { const P = Player; return k % 15 === 0 ? `${((k - 48) / 60).toFixed(2)} ${P.state} y=${P.y.toFixed(1)} z=${P.z.toFixed(0)} v=${Math.hypot(P.vx, P.vz).toFixed(1)} ammo=${P.gun ? P.gun.ammo : '-'} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
