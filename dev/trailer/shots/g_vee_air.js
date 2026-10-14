// Vee, one take in the Lower Ring's market: the string, the held launcher, the leap, the air string, down; the wheel up at a flyer.
let st = 0;
const tl = timeline([[0.00, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.55, 'tap', 'Mouse0'], [0.86, 'down', 'Mouse0'], [1.2, 'up', 'Mouse0'], [1.42, 'tap', 'Mouse0'], [1.78, 'tap', 'Mouse0'], [2.06, 'tap', 'Mouse0'], [2.36, 'tap', 'Mouse0'], [2.70, 'tap', 'Mouse0']]);
window.SHOT = { pre: 1.4, dur: 6.5,
  setup() { town('ring', 0, 10, Math.PI, 'vee'); autoParry(true); window.E = blue(tough(Enemies.spawn('ronin', 0, 7.4, { spawn: 'none' }), 900)); window.F = []; for (const e of ring('ronin', 4, 8, 0, 2, 0.3, { spawn: 'none' })) { blue(e); e.cooldown = 99; } },
  each(k, t) { tl(t); const P = Player;
    if (!F.length && t > 2.45) { F.push(blue(Enemies.spawn('caster', -4, 2, { spawn: 'fade' })), blue(Enemies.spawn('caster', 5, -2, { spawn: 'fade' }))); for (const f of F) { f.cooldown = 99; f.hp = f.maxHp = 300; } }
    if (st === 0 && t > 3.35 && F.length && F.every((f) => f.state !== 'spawn') && P.onGround) { st = 1; press('Mouse0'); } else if (st === 1) { up('Mouse0'); st = 2; }
    operator(st >= 1 ? [P] : [P, E], { yaw: 0.6, dist: 6.6, up: 0.9, follow: 0.95, lookUp: 1.3, k: 3, fov: -4 }); },
  log(k) { return k % 12 === 0 ? `${k} ${Player.state}${Player.attack ? ':' + Player.attack.key : ''} y=${Player.y.toFixed(1)}` : null; },
};
