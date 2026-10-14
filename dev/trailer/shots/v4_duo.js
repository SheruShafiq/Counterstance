// v4 (20.33-24.90, 2 bars): the two of them, co-op, on the first roof under Charon: the mouse swung round from in front of them to behind
// (her idle, his low ready, the suits' lines), and on the bar they break: she sprints off, he loads a launch and goes up. The break in
// slow motion (the recorder's clock: both pages slowed together), back to speed as they're gone.
window.SHOT = { coop: true, pre: 4, dur: 4.9, hud: 'full',
  rate(t) { return t < 2.2 ? 1 : t < 2.45 ? 1 - 0.7 * sm01((t - 2.2) / 0.25) : t < 3.5 ? 0.3 : 0.3 + 0.7 * sm01((t - 3.5) / 0.5); },
  setup() { nightAt(-0.9, 3.5, Math.PI, 'vee'); cam({ camDist: 0.8 }); },
  guestSetup() { Player.setHero('clyde', true); night(); startSet(0.9, 3.3, Math.PI); },
  guestEach(k, t) { if (t > 1.7 && t < 2.3) press('Space'); else up('Space'); }, // held: shells loaded into a launch; let go on the bar
  each(k, t) { const P = Player;
    if (t < 2.3) { const u = sm01(t / 2.3); Cam.yaw = Math.PI - 0.35 + (0.25 - Math.PI + 0.35) * u; Cam.pitch = 0.02 + 0.06 * u; } // the mouse, round them: from in front to behind
    if (t > 2.28) { steer(0, -1); if (t < 2.32) press('ShiftLeft'); else up('ShiftLeft'); } },
  log(k) { const pt = typeof Partner !== 'undefined' && Partner.here ? Partner : null; return k % 12 === 0 ? `${((k - 240) / 60).toFixed(2)} ${Player.state} z=${Player.z.toFixed(1)} partner=${pt ? pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ',' + pt.z.toFixed(1) : '-'} rate=${window.__rate.toFixed(2)}` : null; },
};
