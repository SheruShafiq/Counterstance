// v5 take, bars 10-13 (the wedding night): Chapel Square at 23:57, out of the chapel's doors and across the square, solo: the other one at
// her shoulder (the story's walk since 2026-11-04: side by side, their hands meet). The game's camera behind them, the HUD as the story has it.
window.SHOT = { pre: 2.5, dur: 8.5, hud: 'full', notes: false,
  setup() { Player.setHero('vee', true); Campaign.explore = false; Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 1 }); __run(0.5); Game.banner = null; },
  each(k, t) { const P = Player; if (t > -1.6) steer(0 - P.x * 0.2, -1, 0.42); Cam.pitch += (0.08 - Cam.pitch) * 0.05; },
  log(k) { const P = Player; return k % 30 === 0 ? `${((k - 150) / 60).toFixed(2)} ${P.state} x=${P.x.toFixed(1)} z=${P.z.toFixed(1)} clock=${Campaign.clockText ? Campaign.clockText() : Campaign.clock} mate=${typeof Story !== 'undefined' && Story.mate ? 'yes' : '-'} partner=${typeof Partner !== 'undefined' && Partner.here}` : null; },
};
