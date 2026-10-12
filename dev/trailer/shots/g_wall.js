// The Wall in the spaceport (ALL DEPARTURES SUSPENDED): dancers' hundred cuts from every side; one read carries it; the streak climbs.
window.SHOT = { pre: 1.2, dur: 15,
  setup() { town('port', 0, 20, Math.PI, 'vee'); autoParry(true); Tune.load(); Tune.v.attackers = 6; Tune.v.aggression = 3;
    window.D = ring('dancer', 4, 2.6, 0, 20, 0.4, { spawn: 'none' }); window.G = [...D, ...ring('ronin', 2, 3.2, 0, 20, 1.2, { spawn: 'none' }), Enemies.spawn('brute', 0, 16.5, { spawn: 'none' })];
    for (const e of G) { e.hp = e.maxHp = 99999; blue(e); } },
  each(k, t) { for (const d of D) if (d.state === 'idle' && d.cooldown < 0.5 && t > -0.4) d.startHundred(20);
    const a = 0.4 + t * 0.12; Cam.cine = { pos: new THREE.Vector3(Math.sin(a) * 8.6, 2.6, 20 + Math.cos(a) * 8.6), look: new THREE.Vector3(0, 0.9, 20), k: 6, fovAdd: -4 }; },
  log(k) { return k % 30 === 0 ? `${k} ${Player.state} hp=${Player.hp | 0} streak=${Combat.streak} flow=${Combat.flow.count}` : null; },
};
