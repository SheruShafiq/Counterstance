// v4 (84.90-93.47): co-op, fifty of them in the plaza (the HUD counts them). Vee comes down out of the sky (the coil's jump, the shot
// before) in a dive onto the downbeat (86.61), the landing blasting through them; Clyde already in there on the drum, held; then
// the two of them on the beat: he hooks onto her across the plaza, both cut and shoot on the beat, and on the downbeat (91.18) both go
// up at once, slowed for a moment; back to speed, down together, her dive and his meteor. Vee's game camera.
const BEAT = 0.5714, DB = [1.71, 4.0, 6.28];
let st = 0, gst = 0, cd = 0, gcd = 0, lt = 0;
window.SHOT = { coop: true, pre: 4.0, dur: 8.6, hud: 'full',
  rate(t) { return t < 6.15 ? 1 : t < 6.35 ? 1 - 0.65 * sm01((t - 6.15) / 0.2) : t < 7.2 ? 0.35 : 0.35 + 0.65 * sm01((t - 7.2) / 0.45); },
  setup() { nightAt(0, -300, Math.PI, 'vee'); cam({ camDist: 0.8 }); autoParry(true); Combat.debt = 40; Tune.load(); Tune.v.aggression = 1.4;
    window.G = [...ring('ronin', 14, 5.5, 0, -312, 0.1, { spawn: 'none' }), ...ring('ronin', 20, 10, 0, -312, 0.3, { spawn: 'none' }), ...ring('brute', 8, 14, 0, -312, 0.2, { spawn: 'none' }), ...ring('gunner', 8, 16, 0, -312, 0.6, { spawn: 'none' })];
    for (const e of G) { e.hp = e.maxHp = e.type === 'brute' ? 320 : 70; e.cooldown = 1 + Math.random() * 3; } },
  guestSetup() { Player.setHero('clyde', true); night(); startSet(5.5, -307, -Math.PI / 2); autoParry(true); let i = 0; while (Player.gun.ladder !== 'drum' && i++ < 80) Gun.setLevel(Player, i, true); Player.gun.ammo = 30; },
  guestEach(k, t) { const P = Player; gcd -= 1 / 60; const e = nearest(); if (t < 0) { P.y = World.groundAt(P.x, P.z); }
    if (t > 0 && t < 2.8 && e) { look(e, 0.3, 1.0); press('Mouse0'); } // the drum, held: it fires
    else if (gst === 0 && t >= 2.8) { up('Mouse0'); gst = 1; }
    else if (gst === 1 && t > DB[1] - 0.15) { look(Partner, 1, 1.0); gst = 1.5; }           // the crosshair on her (the camera moves a frame later)
    else if (gst === 1.5) { look(Partner, 1, 1.0); press('KeyX'); gst = 2; }             // on the downbeat: the hook, onto her
    else if (gst === 2) { up('KeyX'); look(Partner, 1, 1.0); gst = P.state === 'meathook' || P.heavy.hook || t > DB[1] + 1.0 ? 3 : 1.5; } // (again, until it bites)
    else if (gst === 3 && t > DB[1] + BEAT && t < DB[2] - 0.6 && e) { look(e, 0.4, 1.0); const b = Math.round((t - DB[1]) / BEAT); if (b !== gcd) { gcd = b; press('Mouse0'); } else up('Mouse0'); } // a shot on every beat
    else if (gst === 3 && t >= DB[2] - 0.6) { up('Mouse0'); press('Space'); gst = 4; } // held: a launch loaded
    else if (gst === 4 && t >= DB[2]) { up('Space'); gst = 4.5; lt = 0; }               // let go on the downbeat, with her
    else if (gst === 4.5) { const n = [0.3, 0.55, 0.8].findIndex((d) => Math.abs(t - DB[2] - d) < 0.009); if (n >= 0) press('Space'); else up('Space'); if (t > DB[2] + 0.9) gst = 5; } // blasts under him, climbing beside her
    else if (gst === 5 && t > DB[2] + 1.15 && !P.onGround) { press('KeyC'); gst = 6; } },  // and the meteor down, with her dive
  each(k, t) { const P = Player;
    if (t < 0) { P.x = 0; P.z = -312; P.y = 60; P.vx = P.vz = 0; P.vy = -6; P.onGround = false; P.state = 'free'; Cam.yaw = 0.6; Cam.pitch = 0.5; return; } // up there, falling in
    Cam.pitch += ((P.onGround ? 0.12 : 0.5) - Cam.pitch) * 0.08; if (P.onGround && typeof Partner !== 'undefined' && Partner.here) { const a = Math.atan2(P.x - Partner.x, P.z - Partner.z); Cam.yaw += wrapAngle(a + 0.5 - Cam.yaw) * 0.04; } // the mouse: low (the dive's scars stay on the floor, not over the frame), him in view ahead of her
    if (st === 0) { press('KeyC'); st = 1; }                                                // the dive
    else if (st === 1 && P.onGround) { st = 2; }                                           // down on the downbeat: held, the landing's wave charges
    else if (st === 2 && t > DB[0] + 1.14) { up('KeyC'); st = 3; cd = 0; }                 // let go on the beat: through them
    else if (st === 3 && t > DB[1] + 0.3 && t < DB[2] - 1.3) { const e = nearest(); if (e) { yawTo(e.x, e.z, 0.15); if (Math.hypot(e.x - P.x, e.z - P.z) > 2.6) steer(e.x - P.x, e.z - P.z, 0.8); else steer(null); }
      const b = Math.round((t - DB[0]) / (BEAT / 2)); if (b !== cd) { cd = b; press('Mouse0'); } else up('Mouse0'); } // a cut on every eighth
    else if (st === 3 && t >= DB[2] - 1.2) { steer(null); up('Mouse0'); st = 3.5; }
    else if (st === 3.5 && t >= DB[2] - 0.02) { press('Space'); st = 4; }                       // on the downbeat, with him: up
    else if (st === 4) { up('Space'); st = 5; }
    else if (st === 5 && t > DB[2] + 0.45) { press('Space'); st = 6; } else if (st === 6) { up('Space'); st = 7; } // and her double
    else if (st === 7 && t > DB[2] + 1.15 && !P.onGround) { press('KeyC'); st = 8; } },          // and down together: her dive, his meteor
  log(k) { return k % 12 === 0 ? `${((k - 240) / 60).toFixed(2)} st=${st} ${Player.state} y=${Player.y.toFixed(1)} alive=${Enemies.list.filter((e) => e.alive).length} partner=${typeof Partner !== 'undefined' && Partner.here ? Partner.x.toFixed(0) + ',' + Partner.y.toFixed(0) + ',' + Partner.z.toFixed(0) : '-'} rate=${window.__rate.toFixed(2)}` : null; },
};
