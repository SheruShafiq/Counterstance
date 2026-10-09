// ─── Counterstance · the fight bed (CS-228): pause → Try options → "Fight bed" ──────────────────────────────────────────────────────
// The four redesigns the user sent (RESEARCH "Four sound redesigns", 2026-10-09) never stop: a redesigned fight sits within 20 dB of
// its loudest moment 86-99% of the time, ours 16-24% (blips over silence). Under Tengen's fight the lows are a field of short thumps
// and the mids a speckle of crackle. This is that, as two seamless loops of different lengths (6.1 s and 4.3 s, so the repeats never
// line up): the low field, and the air with embers and distant grit; different in each ear. audio.js raises it with the fight's own
// sounds and lets it fall when the fight goes quiet, ducks it under every tell, and it sits on the world bus, so the parry's dip,
// Flow's muffle and the hush before a big hit take it too. No tones in it: nothing musical (the orchestral first take was rejected).
'use strict';

Deep.recipe(function (Deep) {
  const D = Deep, { rr, rnd, canvas, putPair, noise, svf, shape, ad, wander, rumble, grains, crinkle, pebble } = D;
  const nrm = (x, pk = 1) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) { const g = pk / m; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; };
  // a loop: render `sec` plus a crossfade's length, then fold the end over the start (equal power), so it plays round without a seam
  function loop(sec, fill, xf = 0.5) { const c = canvas(sec + xf); fill(c, sec + xf); const n = D.N(sec), m = D.N(xf), out = canvas(sec);
    for (const ch of ['L', 'R']) { const s = c[ch], o = out[ch]; for (let i = 0; i < n; i++) o[i] = s[i]; for (let i = 0; i < m; i++) { const u = i / m; o[i] = s[i] * Math.sin(u * Math.PI / 2) + s[n + i] * Math.cos(u * Math.PI / 2); } }
    let pk = 0; for (const ch of ['L', 'R']) for (const v of out[ch]) pk = Math.max(pk, Math.abs(v)); const g = pk > 0 ? D.db(-6) / pk : 1; for (const ch of ['L', 'R']) for (let i = 0; i < n; i++) out[ch][i] *= g;
    return out; }
  // the low field: thumps of noise at 35-150 Hz, irregular, fluttering slowly; a structure's groan under it (brown noise, wandering)
  D.def('bed_low', () => loop(6.1, (c, sec) => {
    putPair(c, () => nrm(rumble(sec, { density: 34, lo: 35, hi: 150, flutter: rr(9, 14) })), 0, { gain: 0.8, common: 0.15 });
    putPair(c, () => { const x = svf(noise(sec, 'brown'), { type: 'lp', f: 110, q: 0.7 }), w = wander(sec, 0.6); for (let i = 0; i < x.length; i++) x[i] *= 0.55 + 0.45 * Math.abs(w[i]); return nrm(x); }, 0, { gain: 0.5, common: 0.3 });
  }));
  // the air: wind in a wandering band, embers ticking (bright, tiny, irregular, some in pairs), grit settling far off
  D.def('bed_air', () => loop(4.3, (c, sec) => {
    putPair(c, () => { const w = wander(sec, 0.8), x = svf(noise(sec, 'pink'), { type: 'bp', f: (t) => 700 * Math.pow(2, 0.8 * w[Math.min(w.length - 1, Math.round(t * D.SR))]), q: 0.6 }); for (let i = 0; i < x.length; i++) x[i] *= 0.6 + 0.4 * Math.abs(w[i]); return nrm(x); }, 0, { gain: 0.45, common: 0.1 });
    putPair(c, () => nrm(grains(sec, Math.round(26 * sec), () => crinkle(rr(0.2, 1), 2200, 7500), { decay: 0 })), 0, { gain: 0.3, common: 0 });
    putPair(c, () => nrm(grains(sec, Math.round(3 * sec), () => pebble(rr(0.2, 0.7), rr(0.1, 0.2)), { decay: 0 })), 0, { gain: 0.18, common: 0 });
  }));
});
