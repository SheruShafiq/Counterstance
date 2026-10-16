// Every sound call in the 3 s after the title's opening is skipped (2026-10-16, the user: "Whenever i skip intro, rarely, but I hear two
// generic either spawning or hitting sfx upon reaching the menu"), on a second visit, skipping at several moments of the opening.
//   node dev/tools/run.mjs dev/scenarios/title-skip-sounds.js
const P = window.__titleIntro, log = [], wrap = (name, obj) => { if (!obj || obj.__rec) return; obj.__rec = true;
  for (const k of Object.keys(obj)) { const f = obj[k]; if (typeof f !== 'function') continue; obj[k] = function (...a) { if (window.__rec) log.push(`${((window.__t - window.__rec) / 1000).toFixed(2)} ${name}.${k}`); return f.apply(this, a); }; } };
wrap('Sound', Sound); wrap('Music', Music); if (typeof UISound !== 'undefined') wrap('UISound', UISound); if (typeof ProSound !== 'undefined') wrap('ProSound', ProSound); wrap('Snd', P.snd);
try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* blocked */ }
Game.toTitle(); __run(0.2); if (typeof WhatsNew !== 'undefined') WhatsNew.close();
const out = {};
// the title's own frames run too (one per harness frame): what a frame starts during the skip's 200 ms cut counts
const step = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) { __run(1 / 60); P.draw(1); } };
for (const [label, t] of ARGS.at ? [[ARGS.at, +ARGS.at]] : [['1.5 s', 1.5], ['4 s', 4], ['labels 13.5 s', 13.5], ['just before the bloom', 15.9], ['wide 20 s', 20], ['just before the flight', 24.95], ['fly 28 s', 28]]) {
  P.restart(true); Title.ui('Space'); P.age(t); if (t > 25) step(t - 25); P.draw(2); if (ARGS.pause) await new Promise((r) => __realTimeout(r, +ARGS.pause));
  log.length = 0; window.__rec = window.__t; Title.ui('Space'); step(3); window.__rec = 0; out[label] = { state: P.get().state, calls: [...new Set(log.map((l) => l.split(' ')[1]))].map((k) => `${k} ×${log.filter((l) => l.endsWith(' ' + k)).length} first ${log.find((l) => l.endsWith(' ' + k)).split(' ')[0]}`) };
}
return out;
