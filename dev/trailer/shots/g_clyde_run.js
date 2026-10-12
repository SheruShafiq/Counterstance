// Clyde moves on his gun: the Long Streets at full tilt, the shotgun's back-blasts for dashes and jumps that never run out, a slide's launch.
let n = 0;
window.SHOT = { pre: 0.6, dur: 7,
  setup() { town('approach', -3, 95, Math.PI, 'clyde'); cam({ camDist: 0.85 }); },
  each(k, t) { const P = Player; steer(-P.x * 0.1, -1);
    if (t > -0.4 && t < -0.38) press('ShiftLeft'); else if (t > -0.36 && t < -0.34) up('ShiftLeft');
    const ph = Math.floor(Math.max(0, t) * 60);
    if (t > 0.6 && ph % 50 === 0) press('Space'); if (ph % 50 === 18) up('Space');           // jump, then blast mid-air (jumps that never run out)
    if (t > 0.6 && ph % 50 === 28) press('ShiftLeft'); if (ph % 50 === 30) up('ShiftLeft');
    if (t > 6.2 && t < 6.25) press('KeyC'); if (t > 6.9 && t < 6.95) { up('KeyC'); press('Space'); } if (t > 7.0 && t < 7.05) up('Space');
    // beside him, a fixed offset: no turn to chase, no sign to clip
    Cam.cine = { pos: new THREE.Vector3(P.x + 6.5, Math.max(1.4, P.y * 0.6 + 1.6), P.z + 5.5), look: new THREE.Vector3(P.x, P.y + 1.1, P.z - 2), k: 7, fovAdd: 2 }; },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(0)} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)}` : null; },
};
