// v5 review (2026-11-06): the cycle (TO_TEST "The cycle", #cycle/3: the quarantine line), on today's main: Vee drives, throttle held,
// the boost on Shift, a little steering; its own camera and HUD as the game gives them.
window.SHOT = { pre: 2.0, dur: 12, hud: 'full',
  setup() { Player.setHero('vee', true); Cycle.route('flight', { leg: 2 }); },
  each(k, t) { press('KeyW'); if (t > 2 && t < 4.5 || t > 7 && t < 9) press('ShiftLeft'); else up('ShiftLeft');
    if (t > 5 && t < 5.6) press('KeyA'); else up('KeyA'); if (t > 9.5 && t < 10) press('KeyD'); else up('KeyD'); },
  log(k) { const P = Player; return k % 20 === 0 ? `${((k - 120) / 60).toFixed(2)} ${P.state} x=${P.x.toFixed(1)} z=${P.z.toFixed(1)} v=${Math.hypot(P.vx, P.vz).toFixed(1)} place=${Campaign.place} mode=${Game.mode}` : null; },
};
