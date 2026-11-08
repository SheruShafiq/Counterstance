// The music lane's punch measurement in the club (2026-11-08): v5's club take at its height (bars 34-37) with a light parry's sound every
// 1.5 s, through the game's own call (its ring and its duck), since nothing attacks on the dance floor; each moment logged as in
// mu_punch_fight.js
window.MU_PARRIES = [];
{ const x = new XMLHttpRequest(); x.open('GET', '/dev/trailer/shots/v5_club.js', false); x.send(); (0, eval)(x.responseText); }
{ const S0 = window.SHOT, ea = S0.each, lg = S0.log; let n = 0;
  S0.each = function (k, t) { ea.call(this, k, t); if (t >= 0.75 && t >= 0.75 + n * 1.5 && n < 5) { n++; MU_PARRIES.push(`PARRY ${t.toFixed(3)} parry`); Sound.parry({ weight: 'light' }); } };
  S0.log = function (k) { const a = MU_PARRIES.splice(0), l = lg.call(this, k); if (l) a.push(l); return a.length ? a.join(' | ') : null; }; }
