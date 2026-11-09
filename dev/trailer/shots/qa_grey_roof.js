// The QA lane (2026-11-09, HQ: "the whole picture turns grey in play ... Day 3's roof"): the art lane's moment as the player sees it, made
// as their inplay.mjs made it (the roof's scene from its start, Vee standing and doing nothing). She starts the roof at 15% of her health by
// design (roof.js: "getting up, bleeding"), so the swarm kills her in about 7 s and the death's drain (render.js: uGrey, the vignette) is
// the grey. The log names the frame it starts
window.SHOT = { pre: 0.5, dur: 12, hud: 'full', notes: false,
  setup() { Player.setHero('vee', true); Campaign.start({ v: 1, explore: false, serial: 3, place: 'roof', stage: 0, clock: 173820 }); },
  each(k, t) {},
  log(k) { const U = R.post.uniforms; return k % 15 === 0 || (Game.state !== 'play' && k % 3 === 0) ? `${k} state=${Game.state} hp=${Math.round(Player.hp)} uGrey=${U.uGrey.value.toFixed(2)} uVig=${U.uVig.value.toFixed(2)}` : null; },
};
