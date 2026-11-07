// The first-hour QA lane's reel (2026-11-07): the club's cut at 00:17 (6b: the drop, the silence, the rig's death, the lights back), at
// the play camera from the bar. The scene is put where the route has it: the wrong phase past the swing and the motor back on, so the
// club's own barReady runs the clock from 00:16:50 to midnight (js/club.js); the drop lands about 6 s in
window.SHOT = { pre: 1.0, dur: 16, hud: 'full', notes: false,
  setup() { Player.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87400, explore: false, serial: 0 }); __run(0.5); Game.banner = null;
    const S = Club.scene; Club.motorOff = false; Club.turn(S); S.wt = 11; S.swung = true; S.sickSaid = true; place2(0, -21, Math.PI); __run(0.2); Campaign.clock = 87414; },
  each(k, t) {},
  log(k) { const S = Club.scene || {}; return k % 30 === 0 ? `${k} clock=${Campaign.clock.toFixed(1)} stage=${Campaign.stage} phase=${S.phase} mid=${!!S.mid}` : null; },
};
