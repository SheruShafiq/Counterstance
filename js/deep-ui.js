// ─── Counterstance · the implant's sounds (CS-202, 2026-10-10; js/uisound.js plays them) ──────────────────────────────────────────────────
// The user: "it'd be nice to have some UI sounds I think"; the family picked with the five implant ideas ("Go for it!"): per hero, on a
// shared implant base. The menus' base is glass and data (a tiny high tick and a cluster of data grains); in a fight Vee's are her steel
// (a blade touched, cracked steel crumbling) and Clyde's his gun (the pump racked, a dry click and shells rattling off). The run's end is a
// flatline: two last heartbeats and a held, beating steel tone; a partner down is static; a reboot is data climbing to a tick. Built the
// deep kit's way (the sound session's note, 2026-10-10: the user hates "early 2000s nintendo beeps and boops"; no lone clean tone, every
// layer a material or a texture, different in each ear). All quiet, under the parry.
'use strict';

Deep.recipe(function (Deep) {
  const D = Deep, { rr, canvas, put, putPair, noise, svf, ad, shape, modes, contact, MAT, grains, pebble, crinkle, aeolian, wander, dive, finish } = D;
  const nrm = (x, pk = 1) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) { const g = pk / m; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; };
  const flat = (bank) => bank.map(([f, d, a]) => [f, d, Math.sqrt(a)]);
  // the implant's data: a few grains of bright noise, close together (lo..hi the band they sit in)
  const data = (sec, n, lo, hi) => nrm(grains(sec, n, () => crinkle(rr(0.4, 1), lo, hi), { decay: 2 }));
  // glass: a tiny hard tick on small, high, short modes
  const glass = (f0, sec = 0.06) => nrm(modes(contact({ ms: 0.04, hard: 1, rough: 0.5 }), MAT.trinket(f0, 0.22), sec));
  const thump = (sec, size = 0.5) => nrm(svf(modes(contact({ ms: 3, hard: 0.3, rough: 0.1 }), MAT.body(size, 0.5), sec), { type: 'lp', f: 900, q: 0.6 }));

  // ── the menus: a move and a confirm ──
  D.def('ui_move', () => { const c = canvas(0.09); putPair(c, () => data(0.05, 6, 6000, 11500), 0, { gain: 0.6, common: 0.3 }); put(c, glass(rr(4400, 5200)), 0.004, { gain: 0.45, pan: rr(-0.2, 0.2) }); return finish(c, -6); });
  D.def('ui_ok', () => { const c = canvas(0.16); putPair(c, () => data(0.05, 8, 5000, 11000), 0, { gain: 0.55, common: 0.3 }); put(c, glass(rr(4400, 5000)), 0.003, { gain: 0.45 }); put(c, glass(rr(2500, 2900), 0.09), 0.026, { gain: 0.5 }); put(c, thump(0.12, 0.35), 0.024, { gain: 0.3 }); return finish(c, -6); });

  // ── a Counter ready ──
  // Vee: her blade touched: a flick of air, a light, damped ring of steel, a sparkle on its edge
  const scrape = (sec, lo, hi) => nrm(shape(svf(noise(sec), { type: 'bp', f: (t) => lo + (hi - lo) * Math.min(1, t / sec), q: 2.2 }), ad(sec, sec * 0.3, sec * 0.6)));
  const chatter = (sec, f0, n, damp) => nrm(grains(sec, n, () => modes(contact({ ms: rr(0.05, 0.12), hard: 0.95, rough: 0.6 }), flat(MAT.blade(f0 * rr(0.97, 1.03), damp)).filter((m, i) => i % 2 === 0), 0.04).map((v) => v * rr(0.2, 1)), { decay: 1 }));
  D.def('ui_ready_vee', () => { const c = canvas(0.55); put(c, nrm(aeolian({ dur: 0.1, vmax: 14, low: 0.1 })), 0, { gain: 0.3 });
    putPair(c, () => scrape(0.12, 4000, 7500), 0.05, { gain: 0.55, common: 0.3 }); putPair(c, () => chatter(0.1, rr(1300, 1500), 14, 0.02), 0.05, { gain: 0.5, common: 0.2 });
    putPair(c, () => nrm(modes(contact({ ms: 0.06, hard: 0.95, rough: 0.6 }), flat(MAT.blade(rr(950, 1100), 0.05)), 0.3)), 0.15, { gain: 0.35, common: 0.4 });
    putPair(c, () => data(0.06, 5, 7000, 12000), 0.072, { gain: 0.25, common: 0 }); return finish(c, -6); });
  // Clyde: the pump racked: back (a slide and a latch), forward (a heavier clack into the receiver)
  const clack = (f0, w) => nrm(D.mix(D.N(0.1), [modes(contact({ ms: 0.15, hard: 0.85, rough: 0.9 }), MAT.trinket(f0, 0.12), 0.05), 0.55], [modes(contact({ ms: 0.6, hard: 0.6, rough: 0.5 }), MAT.wood(0.35, 0.35), 0.1), w], [nrm(grains(0.03, 8, () => pebble(rr(0.4, 1), 0.05), { decay: 3 })), 0.6]));
  const slide = (sec) => nrm(shape(svf(noise(sec, 'pink'), { type: 'bp', f: rr(2200, 3200), q: 1.4 }), ad(sec, sec * 0.4, sec * 0.5)));
  D.def('ui_ready_clyde', () => { const c = canvas(0.32); put(c, slide(0.06), 0, { gain: 0.25, pan: -0.15 }); put(c, clack(rr(1900, 2300), 0.4), 0.05, { gain: 0.6, pan: -0.1 }); put(c, slide(0.05), 0.1, { gain: 0.2, pan: 0.1 }); put(c, clack(rr(1500, 1800), 0.8), 0.15, { gain: 0.85, pan: 0.1 }); return finish(c, -6); });

  // ── a streak lost ──
  // Vee: cracked steel: a dull, choked tick of the blade, grit crumbling off it, a short fall under it
  D.def('ui_lost_vee', () => { const c = canvas(0.45); putPair(c, () => nrm(modes(contact({ ms: 0.2, hard: 0.8, rough: 0.6 }), flat(MAT.blade(rr(700, 820), 0.04)), 0.12)), 0, { gain: 0.7, common: 0.4 });
    putPair(c, () => nrm(grains(0.32, 22, () => pebble(rr(0.3, 1), 0.08), { decay: 4 })), 0.02, { gain: 0.45, common: 0 }); put(c, nrm(dive(0.3, { f0: 900, f1: 180, t: 0.1, tail: 0.15 })), 0.01, { gain: 0.25 }); return finish(c, -6); });
  // Clyde: the dry click of a dead trigger, then spent shells rattling off
  D.def('ui_lost_clyde', () => { const c = canvas(0.5); put(c, nrm(modes(contact({ ms: 0.1, hard: 0.9, rough: 0.3 }), MAT.trinket(rr(2600, 3000), 0.12), 0.05)), 0, { gain: 0.7 });
    putPair(c, () => nrm(grains(0.42, 9, () => D.mix(D.N(0.06), [modes(contact({ ms: 0.08, hard: 0.9, rough: 0.8 }), MAT.trinket(rr(2800, 3600), 0.12), 0.06), rr(0.3, 1)], [pebble(rr(0.5, 1), 0.04), 0.7]), { decay: 3 })), 0.05, { gain: 0.5, common: 0 });
    put(c, nrm(dive(0.25, { f0: 700, f1: 160, t: 0.08, tail: 0.12 })), 0.01, { gain: 0.2 }); return finish(c, -6); });

  // ── the run's end: two last heartbeats (dark thumps, a tick on each, as the trace draws them), then a held tone that isn't one:
  // a few close steel modes bowed by noise, beating against each other, fading out ──
  D.def('ui_flat', () => { const sec = 2.6, c = canvas(sec);
    for (const [t, g] of [[0.2, 1], [0.46, 0.65]]) { put(c, thump(0.3, 0.6), t, { gain: 0.8 * g }); put(c, glass(rr(3000, 3400), 0.05), t + 0.004, { gain: 0.2 * g }); }
    const n = D.N(sec), ex = shape(noise(sec, 'pink'), ad(sec, 0.04, 1.7, 0.8)); for (let i = 0; i < D.N(0.75); i++) ex[i] = 0;
    const bank = []; for (let k = 0; k < 9; k++) bank.push([rr(920, 1090), rr(0.012, 0.03), rr(0.5, 1)]); for (let k = 0; k < 4; k++) bank.push([rr(1900, 2150), 0.012, 0.25]); // (wide bands: a held, buzzing signal, not a sine)
    putPair(c, () => { const x = shape(svf(noise(sec, 'pink'), { type: 'bp', f: 1000, q: 2.5 }), ad(sec, 0.04, 1.7, 0.8)); for (let i = 0; i < D.N(0.75); i++) x[i] = 0; return nrm(x); }, 0, { gain: 0.35, common: 0.2 });
    putPair(c, () => { const y = new Float32Array(n); for (const [f, dd, a] of bank) { const w = 2 * Math.PI * f * rr(0.999, 1.001) / D.SR, r = Math.exp(-6.91 / (dd * D.SR)), c1 = 2 * r * Math.cos(w), c2 = -r * r; let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = a * Math.sin(w) * ex[i] + c1 * y1 + c2 * y2; y2 = y1; y1 = v; y[i] += v; } } for (let i = 0; i < n; i++) y[i] *= 0.7 + 0.3 * Math.abs(Math.sin(Math.PI * 55 * i / D.SR)); return nrm(y); }, 0, { gain: 0.5, common: 0.25 }); // (a mains buzz through it)
    return finish(c, -6); });

  // ── a partner down: their signal's static, crackle and a breathing hiss (uisound.js repeats it while they're down) ──
  D.def('ui_static', () => { const sec = 0.9, c = canvas(sec); putPair(c, () => nrm(grains(sec, 70, () => crinkle(rr(0.2, 1), 2000, 9000), { decay: 0 })), 0, { gain: 0.6, common: 0.2 });
    putPair(c, () => { const w = wander(sec, 11), x = svf(noise(sec), { type: 'bp', f: rr(2600, 3400), q: 0.7 }); for (let i = 0; i < x.length; i++) x[i] *= 0.4 + 0.6 * Math.max(0, w[i]); return nrm(shape(x, ad(sec, 0.08, 0.6, 1))); }, 0, { gain: 0.4, common: 0.3 }); return finish(c, -6); });

  // ── a reboot: data climbing in five clusters, then the base's two ticks and a soft weight ──
  D.def('ui_reboot', () => { const c = canvas(0.7); for (let k = 0; k < 5; k++) putPair(c, () => data(0.05, 5 + k, 2500 + k * 1600, 4500 + k * 1700), k * 0.075, { gain: 0.35 + k * 0.06, common: 0.3 });
    put(c, glass(rr(4400, 5000)), 0.42, { gain: 0.5 }); put(c, glass(rr(2500, 2900), 0.1), 0.445, { gain: 0.5 }); put(c, thump(0.2, 0.4), 0.44, { gain: 0.4 }); return finish(c, -6); });

  // ── a repair: data sweeping up, quiet ──
  D.def('ui_repair', () => { const c = canvas(0.45); putPair(c, () => nrm(grains(0.4, 26, (i, u) => crinkle(rr(0.3, 1), 1800 + u * 7000, 3000 + u * 8000), { decay: 0 })), 0, { gain: 0.6, common: 0.3 }); return finish(c, -6); });
});
