// v5 review (2026-11-06): today's Arcade on main, the game's camera and full HUD, a hero fighting a real wave with the parries read on
// time (autoParry): what the trailer would show of a plain fight. HERO=clyde via SHOT_HERO below.
const HERO = window.SHOT_HERO || 'vee';
let ap = 0;
window.SHOT = { pre: 2.0, dur: 14, hud: 'full',
  setup() { Player.setHero(HERO, true); Game.start(6); autoParry(true); },
  each(k, t) { const e = nearest(); if (e) look(e, 0.12, 1.0);
    if (ap) { up('Mouse0'); ap = 0; } else if (t > 0 && e && Math.hypot(e.x - Player.x, e.z - Player.z) < 3.2 && k % 9 === 0) { press('Mouse0'); ap = 1; }
    steer(e && Math.hypot(e.x - Player.x, e.z - Player.z) > 2.6 ? (e.x - Player.x) : null, e ? (e.z - Player.z) : 0); },
  log(k) { return k % 30 === 0 ? `${((k - 120) / 60).toFixed(1)} ${Player.state} hp=${Player.hp | 0} wave=${Game.wave} alive=${Enemies.list.filter((e) => e.alive).length} streak=${Combat.streak} debt=${Combat.debt} lit=${FX.lit != null ? FX.lit.toFixed(2) : '-'}` : null; },
};
