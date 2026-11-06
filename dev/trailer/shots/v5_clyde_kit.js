// v5 take, bars 38-39 (Clyde's kit): the spaceport's hall, the game's camera, the HUD on. The meathook (X) bites a brute across the hall
// and reels him in, POINT BLANK on the click; then shells loaded (attack held) and let go: three, the slug through a line of ronin; eight,
// the cannon's cone into the crowd and its ink frame. Shells and Weight topped up between.
const tl = timeline([[0.15, 'down', 'KeyX'], [0.22, 'up', 'KeyX'], [2.4, 'down', 'Mouse0'], [2.86, 'up', 'Mouse0'], [4.3, 'down', 'Mouse0'], [5.55, 'up', 'Mouse0']]);
let pb = 0;
const CK5 = {}; // (no one-letter globals: v5_hook.js)
window.SHOT = { pre: 1.2, dur: 7.2, hud: 'full', notes: false,
  setup() { town('port', 0, 28, Math.PI, 'clyde'); cam({ camDist: 0.72 }); autoParry(true); Combat.debt = 30;
    CK5.H = Enemies.spawn('brute', 0, 18, { spawn: 'none' }); CK5.H.hp = CK5.H.maxHp = 400; CK5.H.cooldown = 99;
    CK5.L1 = [0, 1, 2].map((i) => Enemies.spawn('ronin', -3.5 + 0.2 * i, 20 - i * 2.3, { spawn: 'none' }));
    CK5.L3 = [...ring('ronin', 7, 3.2, 3, 15, 0.7, { spawn: 'none' }), Enemies.spawn('brute', 3, 12.5, { spawn: 'none' })];
    for (const e of [...CK5.L1, ...CK5.L3]) { e.hp = e.maxHp = 260; e.cooldown = 99; } Player.faceTo(CK5.H.x, CK5.H.z); },
  each(k, t) { const P = Player; tl(t); if (P.gun) P.gun.ammo = Math.max(P.gun.ammo, 9); Combat.debt = Math.max(Combat.debt, 30);
    if (t > 0.4 && t < 2.2 && !pb && CK5.H.alive && Math.hypot(CK5.H.x - P.x, CK5.H.z - P.z) < 3.2) { pb = 1; press('Mouse0'); } else if (pb === 1) { pb = 2; up('Mouse0'); }
    const tg = t < 2.0 ? CK5.H : t < 3.6 ? CK5.L1[2] : CK5.L3[7]; if (tg) look(tg, t < 0 ? 1 : 0.18, 1.0); },
  log(k) { const P = Player, G = P.gun || {}; return k % 10 === 0 ? `${((k - 72) / 60).toFixed(2)} ${P.state} form=${G.form} ammo=${G.ammo} H=${CK5.H.state}:${CK5.H.hp | 0} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
