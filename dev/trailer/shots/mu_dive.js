// the music lane's dive take (2026-11-09): v5_descent, with the dive's events logged (BURST, GLASS, LAND) for the spectrogram strip
window.SHOT = { pre: 0.3, dur: 14, hud: 'full', notes: false,
  setup() { window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('hero', 'vee'); Player.setHero('vee', true); Prologue.start();
    for (const k of ['burst', 'glass', 'land']) { const f = IntroSound[k]; IntroSound[k] = function (...a) { console.log('EV ' + k.toUpperCase() + ' ' + (window.__ft || 0)); return f.apply(this, a); }; }
    console.log('TITLE master', !!(window.__titleSnd && window.__titleSnd.master())); },
  log(k) { window.__ft = ((k - 18) / 60).toFixed(2); return k % 60 === 0 ? `${window.__ft} bursts=${IntroSound.G ? IntroSound.G.bursts : '-'} phase=${IntroSound.G ? IntroSound.G.phase : '-'}` : null; },
};
