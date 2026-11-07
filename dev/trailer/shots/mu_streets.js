// The music lane's route measurement (2026-11-07, dev/refs/lanes/2026-11-06-music.md, "Measure the whole route"): the Long Streets' sound
// standing still at four places on the wedding night, 8 s each, so each second's loudness belongs to one k: the street's start (k 0), its
// middle (0.5), the doors (1), and 350 m on with a line on screen (the duck). The live site's sound: the rain at its default 0.3 (the
// capture's own is 0) and the music on (the harness's navigator.webdriver keeps the club's and the fight's music out of every capture).
// mu_streets_before.js is the same take with this pass's two changes patched back out (the town bed, the street's bass)
window.MU = window.MU || {};
window.SHOT = { pre: 4.0, dur: 32, hud: 'full', notes: false,
  setup() {
    try { Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false }); } catch (e) { /* as it is */ }
    Settings.set('rain', 0.3); Sound.setAmbience(0.3); if (window.MU.before) window.MU.before();
    Player.setHero('vee', true); Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0, got: [] }); __run(0.5); Game.banner = null;
    if (typeof ClubMusic !== 'undefined' && ClubMusic.load) ClubMusic.load();
  },
  each(k, t) {
    const z = t < 8 ? 248 : t < 16 ? 0 : t < 24 ? -235 : -100, P = Player; P.x = 0; P.z = z; P.vx = P.vz = 0; P.yaw = 0;
    if (t >= 25 && !window.MU.said) { window.MU.said = true; Dialogue.aside([{ who: 'VEE', text: 'Can you hear that? It is coming from the club, all the way down here.' }]); }
  },
  log(k) { return k % 60 === 0 ? `${k} z=${Player.z.toFixed(0)} town=${Sound.Ambience.cur} k=${typeof StoryMusic !== 'undefined' && StoryMusic.street ? StoryMusic.street.k.toFixed(2) : '-'} club=${typeof ClubMusic !== 'undefined' && ClubMusic.clock ? ClubMusic.clock().playing : '-'}` : null; },
};
