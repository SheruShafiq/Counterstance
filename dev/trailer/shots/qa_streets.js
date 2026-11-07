// The first-hour QA lane's reel (2026-11-07): the Long Streets at the play camera, Vee walking from the chapel's end toward the club,
// the place's banner as the player gets it; the same take every week, before then after (dev/refs/lanes/2026-11-06-qa-firsthour.md)
window.SHOT = { pre: 1.0, dur: 15, hud: 'full', notes: false,
  setup() { Player.setHero('vee', true); Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(0.5); },
  each(k, t) { press('KeyW'); },
  log(k) { return k % 60 === 0 ? `${k} place=${Campaign.place} x=${Player.x.toFixed(1)} z=${Player.z.toFixed(1)}` : null; },
};
