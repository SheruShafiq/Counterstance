// The opening: Love Town from its first roof. The hero at the edge, Charon over the dead colony. A slow push in.
window.SHOT = { pre: 1.2, dur: 3.6, hud: 'none',
  setup() { loveTown(); startSet(0.4, -3.6, Math.PI + 0.2); },
  each(k, t) { const P = Player, u = Math.max(0, t) / 3.6, e = u * u * (3 - 2 * u);
    Cam.cine = { pos: new THREE.Vector3(P.x + 1.4 - e * 0.6, P.y + 0.55 + e * 0.25, P.z + 4.6 - e * 1.6), look: new THREE.Vector3(P.x - 0.9, P.y + 1.75, P.z - 3), k: 20, fovAdd: -6 }; },
};
