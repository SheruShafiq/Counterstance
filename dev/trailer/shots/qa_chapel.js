// The first-hour QA lane's reel (2026-11-08): Chapel Square at the play camera on the route, not v5_chapel's trailer framing. The art lane's
// start view (dev/refs/look/2026-11-07-chapel-square/square.mjs: from (0, 32) toward the exit at (0, -48), pitch 0.06), the story's clock
// as the route has it, Vee walking it; the same take every week, before then after (dev/refs/lanes/2026-11-06-qa-firsthour.md)
window.SHOT = { pre: 1.5, dur: 12, hud: 'full', notes: false,
  setup() { Player.setHero('vee', true); Campaign.explore = false; Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 1 }); __run(0.5); Game.banner = null;
    place2(0, 32, Math.PI); Cam.pitch = 0.06; __run(0.3); },
  // the player's mouse holds the exit ahead, the stick walks to it
  each(k, t) { steer(0 - Player.x * 0.15, -1, t < 0 ? 0 : 0.6); yawTo(0, -48, 0.08); Cam.pitch += (0.06 - Cam.pitch) * 0.08; },
  log(k) { const P = Player; return k % 60 === 0 ? `${k} place=${Campaign.place} x=${P.x.toFixed(1)} z=${P.z.toFixed(1)} clock=${Campaign.clock.toFixed(0)}` : null; },
};
