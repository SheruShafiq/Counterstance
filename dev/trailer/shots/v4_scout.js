// v4: a scout of the night set, stills only: each station from where its take would be filmed, the HUD on (is it readable, is it clean?)
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ST = [ // [hero x, z, yaw, camera pos, look]
  [0, 2, Math.PI, V(3.5, 1.6, 7.5), V(0, 1.3, 1)],            // the overlook, Charon behind
  [0, -30, Math.PI, V(8, 2.5, -30), V(0, 1.2, -36)],          // the runway, side on
  [0, -85, Math.PI, V(0, 4, -70), V(0, 2, -92)],              // the alley's walls
  [60, -60, Math.PI, V(52, 2.2, -60), V(62, 2, -70)],         // the boulevard and its new wall
  [60, -140, Math.PI, V(60, 2.5, -128), V(62, 3, -150)],      // down the wall
  [0, -306, Math.PI, V(10, 3, -300), V(0, 1, -312)],          // the plaza, the crowd
  [0, -306, Math.PI, V(0, 16, -280), V(0, 0, -315)],          // the plaza from above
  [0, -278, Math.PI, V(14, 50, -262), V(0, 40, -285)],        // the hotel's crown, 46 m
];
let i = -1;
window.SHOT = { pre: 1.0, dur: ST.length * 0.6, hud: 'full', stills: ST.map((_, j) => Math.round((j * 0.6 + 0.45) * 60)),
  setup() { nightAt(0, 2, Math.PI, 'vee'); window.G = ring('ronin', 30, 9, 0, -312, 0, { spawn: 'none' }).concat(ring('dancer', 12, 5, 0, -312, 0.2, { spawn: 'none' }), ring('brute', 6, 13, 0, -312, 0.1, { spawn: 'none' })); for (const e of G) e.cooldown = 99; },
  each(k, t) { const j = Math.max(0, Math.min(ST.length - 1, Math.floor(t / 0.6)));
    if (j !== i) { i = j; const s = ST[j]; place2(s[0], s[1], s[2]); }
    const s = ST[j]; Cam.cine = { pos: s[3], look: s[4], k: 99, fovAdd: 0 }; },
  log(k) { return k % 36 === 0 ? `${k} st=${i} y=${Player.y.toFixed(1)} alive=${Enemies.list.filter((e) => e.alive).length} mode=${Game.mode}` : null; },
};
