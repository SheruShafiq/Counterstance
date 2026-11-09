// The QA lane (2026-11-09, HQ: "the whole picture turns grey in play ... Day 2's Lower Ring at 18:17 + 26 s"): the art lane's moment as the
// player sees it, made as their siren.mjs made it (the street at 18:00, the turn forced, Vee standing at z 40 and doing nothing). Nothing
// keeps her up (PG.invulnerable is the Playground's only, player.js), so the turned crowd kills her at about +17.7 s and the death's drain
// (render.js: uGrey to 0.9, the vignette closing, from 0.12 s after the death over 1.6 s) is the grey. The log names the frame it starts
window.SHOT = { pre: 0.5, dur: 24, hud: 'full', notes: false,
  setup() { Player.setHero('vee', true); Campaign.start({ v: 1, explore: false, serial: 3, place: 'ring', stage: 0, clock: 151200 }); __run(3);
    const D = Day2.scene; Player.x = 0; Player.z = 40; Player.yaw = Math.PI; __run(0.2); Day2.turn(D); __run(4); },
  each(k, t) {},
  log(k) { const D = Day2.scene, U = R.post.uniforms; return k % 15 === 0 || (Game.state !== 'play' && k % 3 === 0) ? `${k} turn+${D ? (D.f.T - D.f.turnT).toFixed(2) : '?'} state=${Game.state} hp=${Math.round(Player.hp)} uGrey=${U.uGrey.value.toFixed(2)} uVig=${U.uVig.value.toFixed(2)}` : null; },
};
