// e_p_heavy: a brute's slam, parried. The colour frame, the silence, the deeper blackout, the braced strain. Two slams, ~2.6 s apart.
let lastEnd = -9, wasAtk = false, nAtk = 0, started = false;
window.SHOT = { pre: 1.4, dur: 5.6, hud: 'clean',
  setup() { loveTown(); startSet(0, -306, Math.PI); autoParry(true); cam({ camDist: 0.8 });
    window.E = Enemies.spawn('brute', 0, -309.2, { spawn: 'walk' }); E.cooldown = 99; E.hp = E.maxHp = 99999;
    E.pickAttack = function () { return this.startMelee(MELEE.slam); }; },
  each(k, t) {
    const P = Player, mx = (P.x + E.x) / 2, mz = (P.z + E.z) / 2, s = Math.max(0, t);
    Cam.cine = { pos: new THREE.Vector3(mx + 5.0 - s * 0.08, 0.85, mz + 1.9), look: new THREE.Vector3(mx, 1.25, mz - 0.1), k: 12, fovAdd: -5 };
    const atk = E.state === 'attack';
    if (wasAtk && !atk) { lastEnd = t; nAtk++; }
    wasAtk = atk; E.posture = 0;
    E.cooldown = 99; if (!atk && E.state === 'idle' && nAtk < 2 && !started && t >= (nAtk === 0 ? 0.35 : lastEnd + 1.2)) { started = true; E.startMelee(MELEE.slam); }
    if (atk) started = false;
    if (!atk && E.state !== 'stagger' && Math.hypot(E.x, E.z + 309.2) > 0.05) { E.x += (0 - E.x) * 0.06; E.z += (-309.2 - E.z) * 0.06; }
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} n=${nAtk} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
