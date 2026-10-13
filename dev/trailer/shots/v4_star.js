// v4 (93.47-98.04 and into the white): Vee's Star, the game's camera: the charge on what's left of the horde, the beam down on the song's
// biggest hit (98.04); the edit goes to white from it, into the title (the approved ending, v2/the showcase: "BEAUTIFUL!").
window.SHOT = { pre: 1.0, dur: 6.2, hud: 'full',
  setup() { nightAt(0, -296, Math.PI, 'vee'); cam({ camDist: 0.8 }); autoParry(true); Combat.debt = 30;
    window.G = [...ring('ronin', 12, 6, 0, -314, 0.2, { spawn: 'none' }), ...ring('brute', 3, 3, 0, -314, 0.9, { spawn: 'none' }), ...ring('gunner', 4, 9, 0, -316, 0.5, { spawn: 'none' })]; for (const e of G) e.cooldown = 99; },
  each(k, t) { const P = Player; if (t > window.E_DOWN && t < window.E_UP) press('KeyE'); else up('KeyE'); if (t < 0) yawTo(0, -314, 1); Cam.pitch += (0.08 - Cam.pitch) * 0.1; },
  log(k) { return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${Player.state} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} lvl=${Player.gatherLevel} alive=${Enemies.list.filter((e) => e.alive).length} lit=${FX.lit.toFixed(2)}` : null; },
};
window.E_DOWN = 0.6; window.E_UP = 4.2; // (held 3.6 s: level 4; let go, the beam lands ~0.35 s later, on 98.04)
