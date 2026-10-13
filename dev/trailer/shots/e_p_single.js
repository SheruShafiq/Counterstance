// e_p_single: clean single parries on a swordsman, close and low in the plaza: each cut meets the blade, the world's light goes out,
// the welding sparks bounce on the roof. Three parries, a clear gap between so each blackout reads.
let lastEnd = -9, wasAtk = false, nAtk = 0;
window.SHOT = { pre: 1.2, dur: 5.6, hud: 'none',
  setup() { loveTown(); startSet(0, -306, Math.PI); autoParry(true); window.E = Enemies.spawn('ronin', 0, -308.2, { simple: true, spawn: 'walk' }); E.cooldown = 99; E.hp = E.maxHp = 9999; Enemies.list.forEach((e) => { e.guards = () => false; }); },
  each(k, t) {
    const P = Player, mx = (P.x + E.x) / 2, mz = (P.z + E.z) / 2, s = Math.max(0, t);
    Cam.cine = { pos: new THREE.Vector3(mx + 2.9 - s * 0.06, 0.55, mz + 1.3), look: new THREE.Vector3(mx, 0.95, mz - 0.1), k: 30, fovAdd: -6 };
    const atk = E.state === 'attack';
    if (wasAtk && !atk) { lastEnd = t; nAtk++; }
    wasAtk = atk;
    E.posture = 0; E.hp = E.maxHp;
    // cut at 0.6 s, then 2.1 s, then 3.6 s after the last one ends (a gap each blackout can breathe in)
    if (!atk && E.cooldown > 0.05) { const due = nAtk === 0 ? 0.3 : lastEnd + 0.8; E.cooldown = t >= due && nAtk < 3 ? 0 : 99; }
    // keep it at its distance (the cut lunges it forward)
    if (!atk && Math.hypot(E.x - 0, E.z + 308.2) > 0.05) { E.x += (0 - E.x) * 0.08; E.z += (-308.2 - E.z) * 0.08; }
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} n=${nAtk} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
