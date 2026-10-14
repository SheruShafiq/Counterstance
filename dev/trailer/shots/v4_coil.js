// v4 (79.76-84.90, the song's 2-bar build into its last section): Vee winds the charged jump with no ceiling, Weight burning into it a tier
// at a time, the roof cracking gold, the mouse swung slowly round her; let go on the last section's first downbeat (84.33): straight up.
window.SHOT = { pre: 0.6, dur: 5.14, hud: 'full',
  setup() { nightAt(0, -312, Math.PI, 'vee'); cam({ camDist: 0.8 }); Combat.debt = 40; Cam.yaw = 2.4; Cam.pitch = 0.1; },
  each(k, t) { const P = Player; if (t > -0.4 && t < 4.57) press('Space'); else if (t >= 4.57) up('Space');
    if (t < 4.57) { Cam.yaw += 0.0045; Cam.pitch += (0.02 - Cam.pitch) * 0.02; } else Cam.pitch += (-0.5 - Cam.pitch) * 0.12; }, // the mouse: round her, low; then up after her
  log(k) { const P = Player; return k % 12 === 0 ? `${((k - 36) / 60).toFixed(2)} ${P.state} y=${P.y.toFixed(1)} vy=${P.vy.toFixed(1)} tier=${P.jumpTier} debt=${Combat.debt}` : null; },
};
