// e_p_caster: a caster's three fireballs parried (each shell cut in two), then its beam held apart on the blade.
// The caster stands 5 m off (not 7.6) and hovers ~4.5 m up: a side view from 7 m, looking up, so Vee (at the bottom, about a
// quarter of the frame high) and the caster (up top) are both in frame; the shells and the beam cross between them.
window.SHOT = { pre: 1.3, dur: 7.4, hud: 'clean',
  setup() { loveTown(); startSet(0, -305, Math.PI); cam({ camDist: 0.8 }); autoParry(true);
    window.E = Enemies.spawn('caster', 0, -310.0, { spawn: 'walk' }); E.cooldown = 99; E.hp = E.maxHp = 5000; window.stage = 0; },
  each(k, t) {
    E.vx = E.vz = 0; E.x += (0 - E.x) * 0.1; E.z += (-310.0 - E.z) * 0.1; E.cooldown = 99;
    // a steady side view between the two, both in frame, close enough that the blade and the shells read large
    const s = Math.max(0, t);
    Cam.cine = { pos: new THREE.Vector3(7.0 - s * 0.02, 2.0, -307.4), look: new THREE.Vector3(0, 3.1, -307.6), k: 20, fovAdd: -2 };
    if (stage === 0 && t > 0.3 && E.state === 'idle') { stage = 1; E.startFireballs(); }
    if (stage === 1 && t > 3.9 && E.state === 'idle') { stage = 2; E.startBeam(); }
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} st=${stage} lit=${FX.lit.toFixed(2)} streak=${Combat.streak} beamHold=${Player.beamHold > 0}` : null; },
};
