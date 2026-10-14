// v4 (43.19-52.33, 4 bars): Vee fights, one take on the game's camera (the mouse on her target): the string, the held launcher, the air
// string stepping round him, the plunge; the grapple onto the next one with the spin cut on the line; then the Release held to its second
// level: the spray that marks them, the chain through the marked.
const tl = timeline([
  [0.00, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.55, 'tap', 'Mouse0'],   // the string (v3's air take's timing, proven)
  [0.86, 'down', 'Mouse0'], [1.2, 'up', 'Mouse0'],                             // held: the launcher
  [1.42, 'tap', 'Mouse0'],                                                     // after him: the leap
  [3.0, 'tap', 'KeyC'],                                                       // the plunge
  [3.71, 'tap', 'KeyX'], [4.0, 'tap', 'Mouse0'],                               // the grapple onto the next one, the spin cut on the line
  [4.86, 'down', 'KeyE'], [6.15, 'up', 'KeyE'],                                // the Release, held to level 2
]);
let air = 0, ap = 0;
window.SHOT = { pre: 1.4, dur: 9.6, hud: 'full',
  setup() { nightAt(0, -297, Math.PI, 'vee'); cam({ camDist: 0.8 }); autoParry(true); Combat.debt = 10;
    window.E = tough(Enemies.spawn('ronin', 0, -299.6, { spawn: 'none' }), 900); window.F = Enemies.spawn('ronin', -6, -311, { spawn: 'none' }); F.cooldown = 99; F.hp = F.maxHp = 200;
    window.G = [...ring('ronin', 8, 7, 0, -312, 0.2, { spawn: 'none' }), ...ring('brute', 2, 10, 0, -314, 0.5, { spawn: 'none' })] // (no dancers: they leap, and an attack in the air at one in the air is the wheel);
    for (const e of G) { e.hp = e.maxHp = 90; e.cooldown = 2 + Math.random() * 3; } },
  each(k, t) { const P = Player; tl(t);
    // the air string: each cut the moment the last one can be cancelled (a press too early is buffered, and lands as the wheel)
    if (ap) { up('Mouse0'); ap = 0; }
    else if (t > 1.5 && t < 3.2 && air < 5 && !P.onGround && (P.state === 'follow' && P.stateT > 0.05 || P.state === 'free' || P.state === 'attack' && P.attack && P.attack.t >= P.attack.def.cancel)) { press('Mouse0'); ap = 1; air++; }
    if (t > 4.3) for (const e of Enemies.list) e.cooldown = Math.max(e.cooldown, 3); // (nobody swings into the Counter's charge)
    const tg = t < 3.4 ? E : t < 4.6 ? F : null; if (tg) yawTo(tg.x, tg.z, t < 0 ? 1 : 0.2); Cam.pitch += (0.22 - Cam.pitch) * 0.1; },  // (the view kept level: aimed up at someone in the air, an attack is the wheel)
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 84) / 60).toFixed(2)} ${P.state}${P.attack ? ':' + P.attack.key : ''} y=${P.y.toFixed(1)} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} lvl=${P.gatherLevel} Ey=${E.y.toFixed(1)} fT=${(P.followT || 0).toFixed(2)} ft=${P.followTarget === E ? "E" : P.followTarget ? "x" : "-"} debt=${Combat.debt} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
