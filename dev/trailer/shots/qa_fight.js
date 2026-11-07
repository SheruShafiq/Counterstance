// The first-hour QA lane's reel (2026-11-07): the separation's first fight (6c) at the play camera, Vee on her half, cutting the nearest
// and parrying what comes (the trailer's autoParry), for the Combat Gods comparison; the same take every week
let cd = 0;
window.SHOT = { pre: 1.0, dur: 15, hud: 'full', notes: false,
  setup() { Player.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 1, clock: 87420, explore: false, serial: 0 }); __run(0.5); Game.banner = null; autoParry(true); },
  each(k, t) { const P = Player, e = nearest(); cd -= 1 / 60;
    if (!e) { steer(null); up('Mouse0'); return; }
    if (Math.hypot(e.x - P.x, e.z - P.z) > 2.4) { steer(e.x - P.x, e.z - P.z, 0.8); up('Mouse0'); } else { steer(null); P.faceTo(e.x, e.z); if (cd <= 0) { press('Mouse0'); cd = 0.32; } else up('Mouse0'); } },
  log(k) { return k % 60 === 0 ? `${k} stage=${Campaign.stage} alive=${Enemies.list.filter((e) => e.alive).length} hp=${Player.hp} ${Player.state}` : null; },
};
