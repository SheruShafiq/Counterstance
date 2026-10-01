// Showcase 4, one take: the five-cut string, the held launcher, the leap, the air string, down, the wheel up through
// the flyers (and on to the next), down again, and straight into the Star's charge: let go, the beam, the whole plaza.
let st = 0, gT = 0;
const tl = timeline([
  [0.00, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.55, 'tap', 'Mouse0'], [0.86, 'down', 'Mouse0'], [1.2, 'up', 'Mouse0'],
  [1.42, 'tap', 'Mouse0'], [1.78, 'tap', 'Mouse0'], [2.06, 'tap', 'Mouse0'], [2.36, 'tap', 'Mouse0'], [2.70, 'tap', 'Mouse0'],
]);
window.SHOT = { pre: 1.6, dur: 13,
  setup() { cam({ camDist: 0.85 }); plaza(0, -306, Math.PI); autoParry(true); Combat.debt = 30;
    window.E = tough(Enemies.spawn('ronin', 0, -308.6, {}), 700);
    window.F = [];
    window.G = ring('ronin', 7, 9.5, 0, -312, 0.15); for (const e of G) { e.cooldown = 99; e.hp = e.maxHp = 300; } },
  each(k, t) {
    tl(t); const P = Player;
    if (!F.length && t > 2.45) { F.push(Enemies.spawn('caster', -4, -314, { spawn: 'fade' }), Enemies.spawn('caster', 5, -318, { spawn: 'fade' })); for (const f of F) { f.cooldown = 99; f.hp = f.maxHp = 300; } } // the flyers arrive as the air string ends
    if (st === 0 && t > 3.35 && F.every((f) => f.state !== 'spawn') && P.onGround && P.state === 'free') { st = 1; press('Mouse0'); }            // the wheel, up at a flyer
    else if (st === 1) { up('Mouse0'); if (P.state === 'free' && !P.onGround && P.vy < 2) { st = 2; press('Mouse0'); } } // and on to the next
    else if (st === 2) { up('Mouse0'); if (P.onGround && P.state === 'free') { st = 3; gT = t; press('KeyE'); } }  // down, and straight into the charge
    else if (st === 3 && t > gT + 2.9) { up('KeyE'); st = 4; }
    const ref = st >= 3 ? [P] : [P, E];
    operator(ref, { yaw: 0.55, dist: st >= 3 ? 9 : 6.8, up: 0.9, follow: st >= 1 && st < 3 ? 1.0 : 0.8, lookUp: 1.3, k: 2.6, fov: -4 });
  },
  log(k) { return k % 12 === 0 ? `${k} st=${st} ${Player.state}${Player.attack ? ':' + Player.attack.key : ''} y=${Player.y.toFixed(1)} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} lvl=${Player.gatherLevel} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
