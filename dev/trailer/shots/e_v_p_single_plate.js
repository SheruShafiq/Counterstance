// Spark plate for the trailer's last frame (2026-10-13): e_v_p_single exactly (same seed, same inputs, so the same parry and sparks),
// with everything but the FX group hidden at render time (the game re-shows its groups every frame) and a black sky, so the welding
// sparks can be laid over the end card cleanly.
window.SHOT = {
  pre: 0.6, dur: 4.6, hud: 'none',
  setup() { loveTown(); startSet(0, -306, Math.PI); autoParry(true); cam({ camDist: 0.8 });
    window.E = Enemies.spawn('ronin', 0.2, -308.6, { spawn: 'walk' }); E.hp = E.maxHp = 300;
    const hide = () => {
      for (const c of R.scene.children) if (c !== R.fxGroup && !c.isLight && !c.isCamera) c.visible = false;
      R.fxGroup.visible = true; R.scene.background.set('#000000'); R.scene.fog.color.set('#000000');
    };
    const wrap = (o, k) => { if (!o || !o[k] || o[k].__plate) return; const f = o[k].bind(o); o[k] = (...a) => { if (window.__plate) hide(); return f(...a); }; o[k].__plate = 1; };
    wrap(R.composer, 'render'); wrap(R.renderer, 'render'); },
  each(k, t) {
    operator([Player, E], { yaw: 1.4, dist: 3.4, up: 0.95, follow: 0.3, lookUp: 1.0, k: 6, floor: 0, fov: -6 });
    window.__plate = t >= 0;
  },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} E:${E.state} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
