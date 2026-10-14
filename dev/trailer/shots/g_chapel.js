// Chapel Square at 23:57, the wedding night: the doors behind them, the clock on the HUD, the two of them walking out into the town.
window.SHOT = { coop: true, pre: 3, dur: 7,
  setup() { Player.setHero('vee', true); Campaign.explore = false; Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 1 }); __run(0.3); Game.banner = null; place2(1.2, 30, 0); },
  guestSetup() { Player.setHero('clyde', true); },
  guestEach(k, t) { if (t > 0.3) steer(0, 1, 0.35); },
  each(k, t) { if (t > 0.3) steer(0, 1, 0.35); const P = Player; Cam.cine = { pos: new THREE.Vector3(P.x - 1.5 + t * 0.1, 1.5, P.z + 7.5 - t * 0.2), look: new THREE.Vector3(P.x - 0.5, 1.5, P.z - 2), k: 4, fovAdd: -4 }; },
  log(k) { return k % 60 === 0 ? `${k} ${Player.state} z=${Player.z.toFixed(1)} partner=${typeof Partner !== 'undefined' && Partner.here} clock=${Campaign.clock.toFixed(0)}` : null; },
};
