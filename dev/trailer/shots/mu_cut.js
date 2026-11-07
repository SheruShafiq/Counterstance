// The music lane's route measurement (2026-11-07): QA's qa_cut (the club's wrong phase to 00:17, the drop, the silence, horror) with the
// club's music on (the harness's navigator.webdriver keeps it out of every capture), its cue log each half second: the club's part, the scene's
// phase, the clock; FB-794's claim, measured: the dance carries no choir, the drop is its first entrance
window.SHOT = { pre: 4.0, dur: 16, hud: 'full', notes: false,
  setup() {
    try { Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false }); } catch (e) { /* as it is */ }
    Player.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87400, explore: false, serial: 0 }); __run(0.5); Game.banner = null;
    const S = Club.scene; Club.motorOff = false; Club.turn(S); S.wt = 11; S.swung = true; S.sickSaid = true; place2(0, -21, Math.PI); __run(0.2); Campaign.clock = 87414;
  },
  each(k, t) {},
  log(k) { const S = Club.scene || {}, c = typeof ClubMusic !== 'undefined' && ClubMusic.clock ? ClubMusic.clock() : {}; return k % 30 === 0 ? `${(k / 60).toFixed(1)}s clock=${Campaign.clock.toFixed(1)} phase=${S.phase} mid=${!!S.mid} music=${c.playing} part=${c.part}` : null; },
};
