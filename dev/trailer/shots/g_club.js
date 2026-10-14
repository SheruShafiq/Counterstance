// The club (CS-030): the neon dance floor at 00:16; 00:17 strikes, the crowd's eyes turn blue, the fight on the floor.
let st = 0, cd = 0;
window.SHOT = { pre: 1.0, dur: 20,
  setup() { Player.setHero('vee', true); Campaign.explore = false; Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87403, explore: false, serial: 1 }); __run(0.3); Game.banner = null; place2(0, 4, Math.PI); autoParry(true); cam({ camDist: 0.85 }); },
  each(k, t) { const P = Player;
    if (st === 0 && Campaign.clock >= 87419.9) { st = 1; Campaign.wave(2); for (const q of Campaign.queue) { q.at *= 0.35; q.x *= 0.6; q.z = 4 + (q.z - 8) * 0.25 - 4; } }
    if (st === 1) { cd -= 1 / 60; const e = nearest(); if (e) { if (Math.hypot(e.x - P.x, e.z - P.z) > 2.6) steer(e.x - P.x, e.z - P.z, 0.7); else { steer(null); P.faceTo(e.x, e.z); if (cd <= 0) { press('Mouse0'); cd = 0.3; } else up('Mouse0'); } } }
    const a = 2.6 + t * 0.06; Cam.cine = { pos: new THREE.Vector3(P.x + Math.sin(a) * 7, 2.0, P.z + Math.cos(a) * 7), look: new THREE.Vector3(P.x, 1.2, P.z), k: 3, fovAdd: 2 }; },
  log(k) { return k % 60 === 0 ? `${k} clock=${Campaign.clock.toFixed(0)} stage=${Campaign.stage} alive=${Enemies.list.filter((e) => e.alive).length} ${Player.state}` : null; },
};
