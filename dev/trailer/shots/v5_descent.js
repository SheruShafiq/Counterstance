// v5 take, bars 6-9 (the descent): the intro's descent on today's main (js/descent.js, CS-030), as v5_r_descent reviewed it: from the
// title's Pluto, the dive through the haze, the dome's glass, the swoop into Pod Row's street; 14 s so the street's arrival is in (the cut
// runs it at 1.5x from about 1.5 s: the first seconds are haze). The montage's clock without its song (the scenarios' way: __descent).
window.SHOT = { pre: 0.3, dur: 14, hud: 'full', notes: false,
  setup() { window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('hero', 'vee'); Player.setHero('vee', true); Prologue.start(); },
  log(k) { return k % 30 === 0 ? `${((k - 18) / 60).toFixed(2)} live=${Prologue.live} M=${Prologue.M ? Prologue.M.def.id + ':' + Prologue.M.t.toFixed(1) : '-'} descent=${typeof Descent !== 'undefined' && Descent.G ? 'G' : '-'}` : null; },
};
