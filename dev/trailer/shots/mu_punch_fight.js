// The music lane's punch measurement (2026-11-08, HQ: "Show a parry's ring peak over the music's short-term loudness at the same moment,
// before and after, in the club and in a fight"): QA's qa_fight as it is, each parry sound's moment logged (PARRY <seconds into the take>),
// so the ring's peak can be read against the short-term loudness just before it. Vee cuts the first wave down before it swings, so a
// light parry's sound is also played every 3 s from 4.5 s through the game's own call (its ring and its duck), as in mu_punch_club.js
window.MU_PARRIES = [];
{ const x = new XMLHttpRequest(); x.open('GET', '/dev/trailer/shots/qa_fight.js', false); x.send(); (0, eval)(x.responseText); }
{ const S0 = window.SHOT, set = S0.setup, lg = S0.log, pre = S0.pre;
  S0.setup = function () { set.call(this);
    for (const k of ['parry', 'parryMedium', 'parryHeavy']) { const f = Sound[k]; Sound[k] = function () { MU_PARRIES.push(`PARRY ${((window.__frameK - pre * 60) / 60).toFixed(3)} ${k}`); return f.apply(this, arguments); }; } };
  const ea = S0.each; let n = 0; S0.each = function (k, t) { ea.call(this, k, t); if (t >= 4.5 + n * 3 && n < 4) { n++; Sound.parry({ weight: 'light' }); } };
  S0.log = function (k) { const a = MU_PARRIES.splice(0), l = lg.call(this, k); if (l) a.push(l); return a.length ? a.join(' | ') : null; }; }
