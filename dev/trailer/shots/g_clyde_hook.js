// The meathook: across the square, the click as the ring closes: POINT BLANK.
window.SHOT = { pre: 1.2, dur: 3.2,
  setup() { town('port', 0, 28, Math.PI, 'clyde'); autoParry(true); window.E = blue(tough(Enemies.spawn('brute', 0, 13, { spawn: 'none' }), 400)); Player.faceTo(E.x, E.z); },
  each(k, t) { const P = Player; if (t > 0.2 && t < 0.25) press('KeyX'); else if (t > 0.27 && t < 0.3) up('KeyX');
    if (t > 0.5 && (Math.hypot(E.x - P.x, E.z - P.z) < 3.2) && !window.__shot) { window.__shot = 1; press('Mouse0'); } else if (window.__shot === 1) { window.__shot = 2; up('Mouse0'); }
    Cam.cine = { pos: new THREE.Vector3(6.5, 1.6, 22), look: new THREE.Vector3(0, 1.3, (P.z + E.z) / 2), k: 6, fovAdd: -4 }; },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} z=${Player.z.toFixed(1)} E=${E.state} ${E.hp | 0}` : null; },
};
