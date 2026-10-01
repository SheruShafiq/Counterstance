// Showcase 2: the Wall to a hundred. Dancers' hundred cuts from every side, swordsmen and a brute between; one read
// carries the barrage, and the streak climbs past 100. Fought in the dark, lit by its own sparks.
let t0 = null;
window.SHOT = { pre: 1.2, dur: 16,
  setup() { cam({ camDist: 0.8 }); plaza(0, -312, Math.PI); autoParry(true); Tune.load(); Tune.v.attackers = 6; Tune.v.aggression = 3;
    window.D = ring('dancer', 4, 2.6, 0, -312, 0.4); window.G = [...D, ...ring('ronin', 2, 3.2, 0, -312, 1.2), Enemies.spawn('brute', 0, -315.5, {})];
    for (const e of G) { e.hp = e.maxHp = 99999; } },
  each(k, t) {
    for (const d of D) if (d.state === 'idle' && d.cooldown < 0.5 && t > -0.4) d.startHundred(20); // the dancers never rest
    const a = 0.4 + t * 0.12; Cam.cine = { pos: new THREE.Vector3(Math.sin(a) * 8.6, 2.6, -312 + Math.cos(a) * 8.6), look: new THREE.Vector3(0, 0.9, -312), k: 6, fovAdd: -4 };
  },
  log(k) { return k % 30 === 0 ? `${k} ${Player.state} hp=${Player.hp | 0} streak=${Combat.streak} flow=${Combat.flow.count} lit=${FX.lit.toFixed(2)}` : null; },
};
