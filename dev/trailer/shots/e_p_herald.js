// e_p_herald: the One Cut's quick cut, with no wind-up to read: parried, it is worth a hundred. READ +100 WEIGHT, the gold frame.
let nq = 0, wasAtk = false, lastEnd = -9;
window.SHOT = { pre: 1.6, dur: 6, hud: 'clean',
  setup() { loveTown(); startSet(0, -305, Math.PI); cam({ camDist: 0.8 }); autoParry(true);
    window.E = Enemies.spawn('herald', 0, -308.4, { spawn: 'walk' }); E.cooldown = 99; E.quickAt = 1e9; },
  each(k, t) {
    const P = Player, mx = (P.x + E.x) / 2, mz = (P.z + E.z) / 2, s = Math.max(0, t);
    Cam.cine = { pos: new THREE.Vector3(mx + 4.4 - s * 0.06, 0.9, mz + 1.6), look: new THREE.Vector3(mx, 1.45, mz - 0.1), k: 14, fovAdd: -8 };
    const atk = E.state === 'attack'; if (wasAtk && !atk) lastEnd = t; wasAtk = atk;
    E.cooldown = 99; E.posture = 0;
    if (!atk && E.state === 'idle' && nq < 2 && t > (nq === 0 ? 1.0 : lastEnd + 1.6)) { nq++; E.startMelee(HERALD.quick); }
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} nq=${nq} lit=${FX.lit.toFixed(2)} debt=${Combat.debt}` : null; },
};
