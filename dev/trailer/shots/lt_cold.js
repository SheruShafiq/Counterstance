// The cold open: a low composed two-shot on the first roof, Charon behind; one cut, one parry. Lights out.
window.SHOT = { pre: 1.4, dur: 6.6, hud: 'none',
  setup() { loveTown(); startSet(0, 0.5, Math.PI); autoParry(true); window.E = Enemies.spawn('ronin', 0, -1.9, {}); E.cooldown = 2.4; },
  each(k, t) { const P = Player, mx = (P.x + E.x) / 2, mz = (P.z + E.z) / 2, s = Math.max(0, t);
    Cam.cine = { pos: new THREE.Vector3(mx + 5.2 - s * 0.1, 0.7, mz + 0.5), look: new THREE.Vector3(mx, 1.15, mz - 0.1), k: 30, fovAdd: -8 };
    if (E.state !== 'attack' && E.cooldown > 0.4 && t > 0.9) E.cooldown = 0.25; if (t > 2.6) E.cooldown = 99; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} lit=${FX.lit.toFixed(2)}` : null; },
};
