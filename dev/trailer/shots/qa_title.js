// The first-hour QA lane's reel (2026-11-08): the title's opening as a first visitor gets it: the boot's press, then Earth held (the opening
// shot is its 2.0 s, dev/refs/title/2026-10-07_opening-shot_2.0s_user-capture.png) and the pull back, with the title's own sound and score.
// The press is made in setup, after the recorder's offline clock replaced AudioContext, so the title's own context (title.js Snd.init, made
// on that press) is the recorded one; the old title.js shot never pressed and stayed on the boot prompt, silent (week 1)
window.SHOT = { pre: 0.1, dur: 14, hud: 'screen', notes: false,
  setup() { const P = window.__titleIntro; if (!Title.covers()) Game.toTitle(); try { localStorage.removeItem('cs3_titleSeen'); } catch (e) { /* blocked */ } P.restart(true); Title.ui('Space'); },
  log(k) { const g = window.__titleIntro.get(); return k % 60 === 0 ? `${k} title state=${g.state} T=${g.T.toFixed(2)}` : null; },
};
