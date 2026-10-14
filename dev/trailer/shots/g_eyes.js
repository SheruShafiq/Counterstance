// The club at 00:17, up close (CS-030): the crowd walks in with the eyes the game gives them at the strike (Campaign, '#58bfff');
// a composed camera holds on one face so the 5 cm glint reads at all (the wide club shot can't show it)
let st = 0, tgt = null;
const _W = new THREE.Vector3();
window.SHOT = { pre: 1.0, dur: 5,
  setup() { Player.setHero('vee', true); Campaign.explore = false; Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87418.6, explore: false, serial: 1 }); __run(0.3); Game.banner = null; place2(0, 4, Math.PI); autoParry(false); cam({ camDist: 0.85 }); },
  each(k, t) { const P = Player;
    if (st === 0 && Campaign.clock >= 87419.9) { st = 1; Campaign.wave(2); for (const q of Campaign.queue) q.at *= 0.2; }
    steer(null);
    if (!tgt) tgt = Enemies.list.find((e) => e.alive) || null;
    if (tgt) { tgt.fig.eye.getWorldPosition(_W); const dx = P.x - tgt.x, dz = P.z - tgt.z, l = Math.hypot(dx, dz) || 1, d = Math.max(0.6, 0.95 - t * 0.05);
      Cam.cine = { pos: new THREE.Vector3(_W.x + dx / l * d - dz / l * 0.06, _W.y - 0.24, _W.z + dz / l * d + dx / l * 0.06), look: _W.clone(), k: 10, fovAdd: -30 }; }
    else Cam.cine = { pos: new THREE.Vector3(P.x, 1.5, P.z - 1.2), look: new THREE.Vector3(P.x, 1.4, P.z - 8), k: 3, fovAdd: -10 }; },
  log(k) { return k % 30 === 0 ? `${k} clock=${Campaign.clock.toFixed(1)} alive=${Enemies.list.filter((e) => e.alive).length} tgt=${tgt ? tgt.type : '-'} eye=${tgt ? '#' + tgt.fig.eye.material.color.getHexString() : '-'}` : null; },
};
