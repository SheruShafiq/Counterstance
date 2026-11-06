// v5 rebuild take (2026-11-06, FB-1233): a dense brawl for the cut to pick its moments from, Clyde among six attackers on every side who
// actually attack (staggered cooldowns), every blow read and parried (autoParry), his blasts answering, the meathook twice. The game's camera
// at its tightest real settings (fov 45, Camera distance 0.7), the camera on the nearest foe as a mouse would turn it.
const BV = { k: 0, keys: [[1.2, 'KeyX'], [4.0, 'KeyX']] };
window.SHOT = { pre: 1.0, dur: 7.0, hud: 'full', notes: false,
  setup() { town('ring', 0, 12, Math.PI, 'clyde'); cam({ camDist: 0.7, fov: 45 }); autoParry(true);
    BV.foes = [...ring('ronin', 5, 2.7, 0, 11.2, 0.3, { spawn: 'none' }), Enemies.spawn('brute', 0.6, 8.9, { spawn: 'none' })];
    BV.foes.forEach((e, i) => { e.hp = e.maxHp = 320; e.cooldown = 0.4 + i * 0.45; }); },
  each(k, t) { const P = Player; if (P.gun) P.gun.ammo = Math.max(P.gun.ammo, 8);
    if (BV.held) { up('Mouse0'); BV.held = 0; } else if (t > 0 && k % 17 === 0) { press('Mouse0'); BV.held = 1; }
    if (BV.up) { up(BV.up); BV.up = null; } else if (BV.keys.length && t >= BV.keys[0][0]) { BV.up = BV.keys.shift()[1]; press(BV.up); }
    for (const e of BV.foes) if (e.alive && e.cooldown > 2) e.cooldown = 1.2;
    const f = nearest(); if (f) { look(f, t < 0 ? 1 : 0.12, 1.1); if (Math.hypot(f.x - P.x, f.z - P.z) > 2.4) steer(f.x - P.x, f.z - P.z, 0.7); else steer(null); }
    Cam.pitch += (0.12 - Cam.pitch) * 0.05; },
  log(k) { return k % 12 === 0 ? `${((k - 60) / 60).toFixed(2)} ${Player.state}${Player.attack ? ':' + Player.attack.key : ''} alive=${Enemies.list.filter((e) => e.alive).length} streak=${Combat.streak} lit=${FX.lit.toFixed(2)}` : null; },
};
