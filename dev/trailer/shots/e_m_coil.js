// Evolution trailer, crew m (MOVEMENT) 2/7: the charged jump. Vee on the 25 m roof of a Honeymoon Strip tower holds Space; the gold
// tiers ring and the roof cracks (Weight 30 in, 3 a tier), she lets go and launches up off the roof (the release burst whites the
// frame for a beat: the game's own flash). Take 4: the camera rises with her (60% of her climb) from 8.5 m off, so she stays in frame.
let O = null, relT = null;
const tl = timeline([[0.0, 'down', 'Space'], [3.3, 'up', 'Space']]);
window.SHOT = { pre: 1.0, dur: 4.3,
  setup() {
    town('strip', -28.5, -9, Math.PI / 2, 'vee'); World.rain.visible = true; cam({ camDist: 0.85 });
    Combat.debt = 30; O = { x: Player.x, y: Player.y, z: Player.z };
  },
  each(k, t) {
    const P = Player, V = THREE.Vector3; tl(t);
    if (relT === null && t > 0.3 && P.jcT < 0 && !P.onGround) relT = t; // she has left the roof
    const a = 0.8 + Math.min(0.3, Math.max(0, t) / 3.3 * 0.3); // a slow arc round her while the tiers climb
    const rise = Math.max(0, P.y - O.y); // how far she has gone up
    const lookY = relT === null ? O.y + 1.1 + Math.max(0, t) / 3.3 * 0.3 : P.y + 0.3;
    Cam.cine = { pos: new V(O.x + Math.sin(a) * 8.5, O.y + 1.1 + rise * 0.6, O.z + Math.cos(a) * 8.5), look: new V(P.x, lookY, P.z), k: 6, fovAdd: relT === null ? -4 : 4 };
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state}${Player.onGround ? '' : ':air'} y=${Player.y.toFixed(1)} vy=${Player.vy.toFixed(1)} jc=${Player.jumpTier} ch=${Player.jumpCharge.toFixed(2)} debt=${Combat.debt}` : null; },
};
