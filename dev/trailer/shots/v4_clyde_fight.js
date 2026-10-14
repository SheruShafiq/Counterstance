// v4 (52.33-63.76, 5 bars): Clyde, one take in the plaza: the meathook across to a brute, POINT BLANK; the boot; shells loaded and let go
// through a guard; shots on the beat (the game's own camera, the mouse on whoever's next); then the launch, held: up over the town as the song's drums drop out (59.19), hung there in slow
// motion until they come back (61.47), and the meteor down into them: the crater, the bodies thrown.
const APEX = 6.86, BACK = 9.14; let st = 0, imp = -1, lt = 0, tg = null;
window.SHOT = { pre: 1.2, dur: 11.43, hud: 'full',
  rate(t) { if (imp > 0 && t > imp + 0.3 && t < imp + 1.2) return 0.3 + 0.7 * sm01((t - imp - 0.65) / 0.55); // (after the ink frames: slowed, they'd hold white)
    if (t < APEX - 0.25) return 1; if (t < APEX) return 1 - 0.8 * sm01((t - APEX + 0.25) / 0.25); if (t < BACK - 0.1) return 0.2; return 0.2 + 0.8 * sm01((t - BACK + 0.1) / 0.3); },
  setup() { nightAt(0, -297, Math.PI, 'clyde'); autoParry(true); Combat.debt = 40;
    window.B = tough(Enemies.spawn('brute', -5, -305, { spawn: 'none' }), 380); B.guards = () => false;
    window.G = [...ring('ronin', 7, 6.5, 0, -315, 0.4, { spawn: 'none' }), ...ring('ronin', 9, 9, 0, -320, 0.1, { spawn: 'none' }), ...ring('dancer', 3, 4, 0, -318, 0.2, { spawn: 'none' })];
    for (const e of G) { e.hp = e.maxHp = 70; e.cooldown = 1.5 + Math.random() * 2; } },
  each(k, t) { const P = Player;
    tg = st < 4 ? B : nearest() || B;
    if (st < 11) look(tg, t < 0 ? 1 : 0.3, 1.0); else if (st < 13) Cam.pitch += (0.55 - Cam.pitch) * 0.03; // the mouse: on whoever's next; up there, the view tipped down onto the plaza
    if (t < 0) return;
    if (st === 0 && t > 0.15) { P.faceTo(B.x, B.z); press('KeyX'); st = 1; lt = t; }
    else if (st === 1 && t > lt + 0.05) { up('KeyX'); st = 2; }
    else if (st === 2 && (P.state === 'meathook' ? (P.meat && P.meat.armed) : t > 0.5)) { press('Mouse0'); st = 3; lt = t; } // the click as the ring turns gold (it waits for him to arrive: POINT BLANK)
    else if (st === 3 && t > lt + 0.05) { up('Mouse0'); st = 4; }
    else if (st === 4 && t > 1.6) { press('KeyZ'); st = 5; lt = t; }
    else if (st === 5 && t > lt + 0.05) { up('KeyZ'); st = 6; }
    else if (st === 6 && t > 2.25) { press('Mouse0'); st = 7; }
    else if (st === 7) { if (t > 2.86) { up('Mouse0'); st = 8; } }
    else if (st === 8 && t > 3.43) { if ([3.43, 4.0, 4.57].some((b) => Math.abs(t - b) < 0.009)) press('Mouse0'); else up('Mouse0'); if (t > 4.6) { up('Mouse0'); st = 9; } }
    else if (st === 9 && t > 4.75) { press('Space'); st = 10; P.gun.ammo = Math.max(P.gun.ammo, 10); } // (the shells his kills paid back, topped up so the climb never runs dry)
    else if (st === 10 && t > window.LAUNCH_AT) { up('Space'); st = 11; lt = 0; }
    else if (st === 11 && lt < window.AIRB.length && t > window.AIRB[lt]) { press('Space'); lt += 0.5; }
    else if (st === 11 && lt % 1 === 0.5) { up('Space'); lt += 0.5; }
    else if (st === 11 && t > BACK) { press('KeyC'); st = 12; }
    else if (st === 12 && P.onGround) { up('KeyC'); st = 13; imp = t; }
  },
  log(k) { return k % 6 === 0 ? `${((k - 72) / 60).toFixed(2)} st=${st} ${Player.state} y=${Player.y.toFixed(1)} vy=${Player.vy.toFixed(1)} rate=${window.__rate.toFixed(2)} ammo=${Player.gun.ammo} alive=${Enemies.list.filter((e) => e.alive).length} B=${B.hp | 0} hooked=${Player.meat && Player.meat.e === B ? 'B' : Player.meat ? 'other' : '-'}` : null; },
};
window.LAUNCH_AT = 5.25; window.AIRB = [5.72, 6.0, 6.29, 6.57]; // the launch, then a blast under him on every eighth note to the top
