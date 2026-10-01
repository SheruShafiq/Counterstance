// The cold open: a low composed shot, one swordsman's cut, one parry. Lights out.
window.SHOT = {
  pre: 1.2, dur: 3.6, hud: 'none',
  setup() { arena(Math.PI, 0, 3); autoParry(true); window.E = Enemies.spawn('ronin', 0, 0.8, {}); E.cooldown = 1.6; },
  each(k, t) {
    const P = Player, mx = (P.x + E.x) / 2, mz = (P.z + E.z) / 2, s = Math.max(0, t);
    Cam.cine = { pos: new THREE.Vector3(mx + 3.4 - s * 0.25, 0.75, mz + 0.6), look: new THREE.Vector3(mx, 1.15, mz), k: 30, fovAdd: -14 };
    if (E.state !== 'attack' && E.cooldown > 0.4 && t > 0.6) E.cooldown = 0.2;
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} lit=${FX.lit.toFixed(2)}` : null; },
};
