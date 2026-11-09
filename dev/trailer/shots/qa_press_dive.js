// The press to the dive as one take (HQ 2026-11-09, CS-030 A follow-up, FB-1213): QA's reel set the title and the dive side by side as
// two takes (v5_descent starts the prologue cold, with no title over it), so it never saw the flight and the dissolve. This is a first
// visitor's whole run: the boot's press, the title's opening to its menu, a beat, New Game, the 3 s flight, the dissolve, the dive's first
// seconds. PLAYER=1 for the whole page (the title's own canvas is over the game until the dissolve).
//   PLAYER=1 W=1280 H=720 node dev/trailer/capture.mjs dev/trailer/shots/qa_press_dive.js
window.SHOT = { pre: 0.1, dur: 56, hud: 'screen', notes: false,
  setup() { const P = window.__titleIntro; Settings.set('storyPrologue', true); if (!Title.covers()) Game.toTitle(); try { localStorage.removeItem('cs3_titleSeen'); } catch (e) { /* blocked */ }
    P.restart(true); Title.ui('Space'); window.__pd = { menuAt: -1, pressAt: -1, relAt: -1, diveAt: -1 }; },
  // New Game 2 s after the menu is up, as a player reads it first; the times logged so the strip is cut round the dissolve, not guessed
  each(k, t) { const d = window.__pd, g = window.__titleIntro.get();
    if (d.menuAt < 0 && g.state === 'menu') d.menuAt = t;
    if (d.pressAt < 0 && d.menuAt >= 0 && t > d.menuAt + 2) { Menu.ready = true; Title.ui('Enter'); d.pressAt = t; }
    const dv = Prologue.M && Prologue.M.f && Prologue.M.f.dv;
    if (dv && d.diveAt < 0) d.diveAt = t;
    if (dv && dv.released && d.relAt < 0) d.relAt = t; },
  log(k) { const d = window.__pd, g = window.__titleIntro.get(), M = Prologue.M, s = ((k - 6) / 60).toFixed(2);
    if (k % 15 && !(d.relAt >= 0 && Math.abs(k / 60 - d.relAt) < 0.05)) return null;
    return `${s} title=${g.state} T=${(g.T || 0).toFixed(2)} covers=${Title.covers()} mem=${M ? M.def.id : '-'} mt=${M ? M.t.toFixed(2) : '-'} menuAt=${d.menuAt.toFixed(2)} pressAt=${d.pressAt.toFixed(2)} diveAt=${d.diveAt.toFixed(2)} relAt=${d.relAt.toFixed(2)} cam=${R.camera ? R.camera.position.y.toFixed(0) : '-'}`; },
};
