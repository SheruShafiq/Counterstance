// v5 review (2026-11-06): the intro's descent on today's main (js/descent.js, CS-030): from the title's Pluto, the dive through the haze,
// the dome's glass, the swoop into Pod Row's street; the montage's clock without its song (the scenarios' way: window.__descent).
window.SHOT = { pre: 0.3, dur: 12, hud: 'full',
  setup() { window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('hero', 'vee'); Player.setHero('vee', true); Prologue.start(); },
  log(k) { return k % 30 === 0 ? `${((k - 18) / 60).toFixed(2)} live=${Prologue.live} M=${Prologue.M ? Prologue.M.def.id + ':' + Prologue.M.t.toFixed(1) : '-'} descent=${typeof Descent !== 'undefined' && Descent.G ? 'G' : '-'}` : null; },
};
