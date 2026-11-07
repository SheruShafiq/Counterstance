// v5 slow pass (2026-11-06, the user: "I still don't see any showcase of Vee's charge levels properly"): attack held from the first cut,
// each level a different move (GDD 3.2): level 2, the spray, a fan of light that marks every swordsman it finds; level 1 with marks out,
// the chain, through each marked one in turn and they find out at the end, all at once; then level 3, the chase, on the brute. The game's
// camera at its tightest real settings, held on the crowd.
const VC = { q: [] };
const VC_TL = [[0.3, 'down', 'Mouse0'], [1.35, 'up', 'Mouse0'], [2.2, 'down', 'Mouse0'], [3.05, 'up', 'Mouse0'], [4.6, 'down', 'Mouse0'], [6.3, 'up', 'Mouse0']];
const vctl = timeline(VC_TL);
window.SHOT = { pre: 1.0, dur: 9.0, hud: 'full', notes: false,
  setup() { town('ring', 0, 16, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 50 }); autoParry(true); Combat.debt = 16;
    VC.foes = [[-5, 8], [-2.5, 6.5], [0, 9], [2.5, 6.5], [5, 8], [0, 4.5]].map(([x, z]) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'none' }); e.hp = e.maxHp = 35; e.cooldown = 9; return e; });
    VC.brute = Enemies.spawn('brute', 0, 2, { spawn: 'none' }); VC.brute.hp = VC.brute.maxHp = 400; VC.brute.cooldown = 9; },
  each(k, t) { const P = Player; if (t >= 0) vctl(t);
    for (const e of [...VC.foes, VC.brute]) if (e.alive) { e.cooldown = 9; if (t < 4) { e.vx = e.vz = 0; } }
    const live = VC.foes.filter((e) => e.alive); const f = t > 3.6 || !live.length ? VC.brute : live[Math.floor(live.length / 2)];
    look(f, t < 0 ? 1 : 0.08, 1.0); Cam.pitch += (0.1 - Cam.pitch) * 0.05; },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${P.state}${P.attack ? ':' + P.attack.key : ''} lvl=${P.chargeLevel ?? P.iaiLevel ?? '-'} marks=${Enemies.list.filter((e) => e.alive && e.lightTag).length} alive=${VC.foes.filter((e) => e.alive).length} brute=${VC.brute.alive ? VC.brute.state : 'x'} debt=${Combat.debt}` : null; },
};
