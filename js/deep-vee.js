// ─── Counterstance · Vee's own sounds for her motion pass (CS-228 for the sound, CS-207 for the moves; js/veemove.js calls them) ───
// The Vee motion session's request, 2026-10-09: the blade dragging on stone in her knee slide (the user: "Absolutely! With a sound!"),
// the blade that grows (VEE_MOTION §1: "light runs up the edge and the blade lengthens to full Masamune length"), the throw, the
// impale, the catch, and her own draw and sheathe at the hip. Each its own (FB-508: no shared sounds), built the deep kit's way
// (RESEARCH "Four sound redesigns": noise and dense materials, weight just after the crack, different in each ear, no lone tone).
// Played by audio.js whatever the Sounds option says: these actions had no sound before.
'use strict';

Deep.recipe(function (Deep) {
  const D = Deep, { rr, rnd, clamp, canvas, put, putPair, noise, svf, sat, ad, shape, modes, contact, MAT, strike, grains, pebble, crinkle, wet, aeolian, wander, rumble, boom, room, finish } = D;
  const nrm = (x, pk = 1) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) { const g = pk / m; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; };
  const burst = (sec, f, q, a, d, color = 'white') => nrm(shape(svf(noise(sec, color), { type: 'bp', f, q }), ad(sec, a, d, 0.6)));
  // the blade's own ring, struck lightly: a damped katana (the held blade is never a free bell)
  // (its modes' balance flattened, so no one mode rings on alone: a struck katana's lowest pair otherwise held its tail as one tone)
  const flat = (bank) => bank.map(([f, d, a]) => [f, d, Math.sqrt(a)]);
  const zing = (f0, damp, sec, ms = 0.2) => nrm(modes(contact({ ms, hard: 0.9, rough: 0.3 }), flat(MAT.blade(f0, damp)), sec));
  const dark = (f0, damp, sec, ms = 0.3) => nrm(svf(modes(contact({ ms, hard: 0.6, rough: 0.2 }), MAT.blade(f0, damp).filter(([f]) => f < 4000), sec), { type: 'lp', f: 3500, q: 0.6 }));

  // ── bladeDrag: the tip scraping the roof, as a seamless loop (audio.js holds it while the slide calls it, its level and top following
  // the speed). Hot and gritty: steel chattering on stone (hundreds of micro-contacts, each a tiny damped ring of the blade and a chip),
  // the hiss of the scrape, sparks crackling off, the stone's own low drag ──
  D.def('vee_drag', () => { const sec = 1.6, xf = 0.25, all = sec + xf, c = canvas(all), f0 = rr(480, 560), chat = flat(MAT.blade(f0, 0.03)).filter((m, i) => i % 3 === 0); // (a dozen modes: chatter, not a bell)
    putPair(c, () => nrm(grains(all, Math.round(200 * all), () => modes(contact({ ms: rr(0.05, 0.15), hard: 0.95, rough: 0.4 }), chat, 0.03).map((v) => v * rr(0.1, 1)), { decay: 0 })), 0, { gain: 0.5, common: 0.5 });
    putPair(c, () => { const w = wander(all, 9), x = svf(noise(all), { type: 'bp', f: (t) => 3600 * Math.pow(2, 0.4 * w[Math.min(w.length - 1, Math.round(t * D.SR))]), q: 1.1 }); for (let i = 0; i < x.length; i++) x[i] *= 0.6 + 0.4 * Math.abs(w[i]); return nrm(x); }, 0, { gain: 0.55, common: 0.55 });
    putPair(c, () => nrm(grains(all, Math.round(45 * all), () => crinkle(rr(0.3, 1), 5000, 11000), { decay: 0 })), 0, { gain: 0.35, common: 0 });
    putPair(c, () => nrm(grains(all, Math.round(30 * all), () => pebble(rr(0.2, 0.8), rr(0.06, 0.12)), { decay: 0 })), 0, { gain: 0.3, common: 0 });
    putPair(c, () => { const x = svf(noise(all, 'pink'), { type: 'bp', f: rr(260, 420), q: 0.8 }), w = wander(all, 5); for (let i = 0; i < x.length; i++) x[i] *= 0.7 + 0.3 * w[i]; return nrm(x); }, 0, { gain: 0.35, common: 0.4 });
    // fold the end over the start (equal power): it loops without a seam
    const n = D.N(sec), m = D.N(xf), out = canvas(sec); for (const ch of ['L', 'R']) { const s = c[ch], o = out[ch]; for (let i = 0; i < n; i++) o[i] = s[i]; for (let i = 0; i < m; i++) { const u = i / m; o[i] = s[i] * Math.sin(u * Math.PI / 2) + s[n + i] * Math.cos(u * Math.PI / 2); } }
    return finish(out, -6); });

  // ── bladeGrow: light running up the edge as the blade lengthens. Steel excited by friction (noise through the blade's modes, a bowed
  // metal rather than a struck one), its modes settling lower as it grows (a longer blade rings lower: a fifth for the full growth), the
  // whole rising in strength and brightness; a crystalline creak of growth quickening under it; a lock when it reaches its length ──
  D.def('vee_grow', ({ k = 1 } = {}) => { const g = clamp(k, 0.15, 1), dur = 0.25 + 0.45 * g, sec = dur + 0.9, out = canvas(sec), f0 = rr(520, 600), fall = Math.pow(2, -7 / 12 * g);
    // the bow: noise into the modes, the modes' frequencies gliding from f0 to f0·fall (each a resonator retuned every 64 samples)
    const n = D.N(sec), ex = shape(noise(sec, 'pink'), ad(sec, dur * 0.85, 0.35, 1.4)), bank = flat(MAT.blade(f0, 0.3)).filter(([f]) => f < 9000);
    const bow = () => { const y = new Float32Array(n), ph = rr(0, 1); for (const [f, dd, a] of bank) { let y1 = 0, y2 = 0, c1 = 0, c2 = 0, b = 0; const r = Math.exp(-6.91 / (Math.max(0.02, dd) * D.SR));
        for (let i = 0; i < n; i++) { if ((i & 63) === 0) { const u = clamp(i / D.SR / dur, 0, 1), ff = f * (1 + (fall - 1) * u) * (1 + 0.002 * Math.sin(ph + i / D.SR * 31)), w = 2 * Math.PI * ff / D.SR; c1 = 2 * r * Math.cos(w); c2 = -r * r; b = a * Math.sin(w); }
          const v = b * ex[i] + c1 * y1 + c2 * y2; y2 = y1; y1 = v; y[i] += v; } } return nrm(y); };
    putPair(out, bow, 0, { gain: 0.45, common: 0.5 });
    // the light running up the edge: a bright band of air sweeping up with the growth
    putPair(out, () => burst(dur + 0.1, (t) => 1200 + 2600 * clamp(t / dur, 0, 1), 0.8, dur * 0.7, 0.12, 'pink'), 0, { gain: 0.6, common: 0.3 });
    // growth: a creak of tiny crystalline ticks, quickening
    putPair(out, () => { const y = new Float32Array(D.N(dur + 0.05)); let t = 0.02; while (t < dur) { const x = modes(contact({ ms: 0.06, hard: 0.95 }), MAT.trinket(rr(3200, 6500), 0.12), 0.05), o = D.N(t); for (let i = 0; i < x.length && o + i < y.length; i++) y[o + i] += x[i] * rr(0.3, 1); t += rr(0.012, 0.04) * (1 - 0.6 * t / dur); } return nrm(y); }, 0, { gain: 0.22, common: 0 });
    // the lock: it reaches its length (a clean strike of the full blade, damped, and a soft weight under it)
    put(out, zing(f0 * fall, 0.18, 0.6, 0.1), dur, { gain: 0.3, width: 0.4 });
    putPair(out, () => boom(0.4, { at: 0.02, d: 0.12, lo: 160, hi: 320 }), dur, { gain: 0.25 * g, common: 0.4 });
    room(out, { amt: 0.18, tail: 0.5 }); out.L.set(svf(out.L, { type: 'lp', f: 7000, q: 0.6 })); out.R.set(svf(out.R, { type: 'lp', f: 7000, q: 0.6 })); return finish(out, -6); });

  // ── bladeShrink: the pair to the grow (the Vee session, 2026-10-09; the user: "her blade length increases and decreases, I wish that
  // was made obvious with sfx and fx on/around the blade"). The steel drawn back home: its ring rising as it shortens (a shorter blade
  // rings higher, the grow's fall mirrored), a band of light pulled back down toward her hand, a few ticks slowing, a soft seat as it
  // locks at its length. Short (~0.2 s) and under the swing: it comes twice in a six-cut string ──
  D.def('vee_shrink', ({ k = 1 } = {}) => { const g = clamp(k, 0.15, 1), dur = 0.12 + 0.1 * g, sec = dur + 0.45, out = canvas(sec), f0 = rr(520, 600), rise = Math.pow(2, 5 / 12 * g);
    const n = D.N(sec), ex = shape(noise(sec, 'pink'), ad(sec, 0.01, dur * 0.9, 1)), bank = flat(MAT.blade(f0, 0.12)).filter(([f]) => f < 7000);
    const bow = () => { const y = new Float32Array(n), ph = rr(0, 1); for (const [f, dd, a] of bank) { let y1 = 0, y2 = 0, c1 = 0, c2 = 0, b = 0; const r = Math.exp(-6.91 / (Math.max(0.02, dd) * D.SR));
        for (let i = 0; i < n; i++) { if ((i & 63) === 0) { const u = clamp(i / D.SR / dur, 0, 1), ff = f * (1 + (rise - 1) * Math.sqrt(u)) * (1 + 0.002 * Math.sin(ph + i / D.SR * 31)), w = 2 * Math.PI * ff / D.SR; c1 = 2 * r * Math.cos(w); c2 = -r * r; b = a * Math.sin(w); }
          const v = b * ex[i] + c1 * y1 + c2 * y2; y2 = y1; y1 = v; y[i] += v; } } return nrm(y); };
    putPair(out, bow, 0, { gain: 0.16, common: 0.5 });
    putPair(out, () => burst(dur + 0.05, (t) => 3200 - 2000 * clamp(t / dur, 0, 1), 0.8, 0.004, dur * 0.8, 'pink'), 0, { gain: 0.45, common: 0.3 });
    // the slide home: steel on steel, a soft hiss falling as it slows (the sheathe's kin, not its copy)
    putPair(out, () => burst(dur + 0.04, (t) => 2300 - 1100 * clamp(t / dur, 0, 1), 0.6, 0.006, dur * 0.85, 'white'), 0, { gain: 0.4, common: 0.4 });
    putPair(out, () => { const y = new Float32Array(D.N(dur + 0.05)); let t = 0.005; while (t < dur) { const x = modes(contact({ ms: 0.06, hard: 0.9 }), MAT.trinket(rr(2800, 5000), 0.1), 0.04), o = D.N(t); for (let i = 0; i < x.length && o + i < y.length; i++) y[o + i] += x[i] * rr(0.3, 1); t += rr(0.015, 0.03) * (1 + 1.5 * t / dur); } return nrm(y); }, 0, { gain: 0.18, common: 0 });
    put(out, dark(f0 * rise, 0.03, 0.15, 0.3), dur, { gain: 0.12, width: 0.3 });
    putPair(out, () => boom(0.2, { at: 0.01, d: 0.05, lo: 260, hi: 480, slap: 0.6 }), dur, { gain: 0.18, common: 0.5 });
    room(out, { amt: 0.12, tail: 0.3 }); out.L.set(svf(out.L, { type: 'lp', f: 7000, q: 0.6 })); out.R.set(svf(out.R, { type: 'lp', f: 7000, q: 0.6 })); return finish(out, -6); });

  // ── zanshin: the string's last cut left hanging in the air as a bright line (the Vee session, 2026-10-10; the user: "not a fan of how
  // the basic attack ends on a small implant explosion"). The world holding its breath after the cut: the blade singing, but as a real
  // blade sings (its modes in beating pairs, bowed by the air it just cut, no one of them in charge), a shimmer of air over it, fading ──
  D.def('vee_zanshin', () => { const sec = 1.4, out = canvas(sec), f0 = rr(560, 640), n = D.N(sec), ex = shape(noise(sec, 'pink'), ad(sec, 0.03, 0.9, 1)), bank = flat(MAT.blade(f0, 0.5)).filter(([f]) => f > f0 * 2 && f < 9000), bank2 = flat(MAT.blade(f0 * rr(1.15, 1.22), 0.4)).filter(([f]) => f > f0 * 2 && f < 9000); // (the edge and the spine don't ring alike: two sets, so no one mode sings alone)
    putPair(out, () => nrm(modes(ex, bank, sec)), 0, { gain: 0.35, common: 0.5 });
    putPair(out, () => nrm(modes(ex, bank2, sec)), 0, { gain: 0.3, common: 0.5 });
    putPair(out, () => nrm(modes(contact({ ms: 0.15, hard: 0.95, rough: 0.2 }), bank, sec)), 0, { gain: 0.3, common: 0.6 });
    putPair(out, () => { const w = wander(sec, 3), x = svf(noise(sec), { type: 'bp', f: (t) => 6500 * (1 + 0.15 * w[Math.min(w.length - 1, Math.round(t * D.SR))]), q: 1.4 }); const e = ad(sec, 0.05, 0.8); for (let i = 0; i < x.length; i++) x[i] *= e[i]; return nrm(x); }, 0, { gain: 0.42, common: 0.2 });
    room(out, { amt: 0.2, tail: 0.5 }); out.L.set(svf(out.L, { type: 'hp', f: 500, q: 0.6 })); out.R.set(svf(out.R, { type: 'hp', f: 500, q: 0.6 })); return finish(out, -6); });

  // ── zanshinBurst: 0.16 s on, sparks burst along the line and a hairline crack opens where the tip touched: a short crackle of sparks,
  // a dry tick of stone splitting, a little release of air; it closes the zanshin and stays under the hit ──
  D.def('vee_zanshinBurst', () => { const out = canvas(0.6);
    putPair(out, () => nrm(grains(0.18, 34, () => crinkle(rr(0.3, 1), 3500, 10000), { decay: 3 })), 0, { gain: 0.45, common: 0.2 });
    put(out, nrm(modes(contact({ ms: 0.2, hard: 0.9, rough: 0.5 }), MAT.stone(0.5, 0.5), 0.12)), 0.01, { gain: 0.35, pan: rr(-0.2, 0.2) });
    put(out, nrm(grains(0.15, 7, () => pebble(rr(0.3, 0.8), rr(0.05, 0.1)), { decay: 4 })), 0.02, { gain: 0.2 });
    putPair(out, () => burst(0.2, rr(1500, 2500), 0.9, 0.01, 0.12, 'pink'), 0, { gain: 0.2, common: 0.4 });
    return finish(room(out, { amt: 0.12, tail: 0.3 }), -6); });

  // ── rushBurst: the explosive launch out of the backstep's blocks into the charged sprint (the user: "the actual launch from it isn't as
  // explosive"). Both feet driving into the roof (it cracks: stone breaking under them, chips thrown), the body's push deep in the low-mids
  // with a fast dive under it, a ring of air blown out round her, the displaced air tearing past as she goes; bigger with `k` ──
  D.def('vee_rushBurst', ({ k = 1 } = {}) => { const g = clamp(k, 0.2, 1), out = canvas(1.3);
    for (const [t, p] of [[0, -0.2], [rr(0.004, 0.012), 0.2]]) put(out, nrm(modes(contact({ ms: 1.6, hard: 0.5, rough: 0.4 }), MAT.stone(rr(1.0, 1.4), 0.8), 0.3)), t, { gain: 0.6, pan: p });
    put(out, nrm(modes(contact({ ms: 2.5, hard: 0.4, rough: 0.3 }), MAT.slab ? MAT.slab : MAT.stone(2.4, 1.4), 0.4)), 0.003, { gain: 0.35 * g });
    putPair(out, () => boom(0.7, { at: 0.03, d: 0.25 + 0.15 * g, lo: 110, hi: 240 }), 0, { gain: 0.8 + 0.2 * g, common: 0.45 });
    putPair(out, () => nrm(rumble(0.8, { density: 50, env: (t) => (t < 0.03 ? t / 0.03 : Math.exp(-(t - 0.03) / (0.15 + 0.1 * g))) })), 0, { gain: 0.45 * g, common: 0.1 });
    if (g > 0.5) put(out, nrm(D.dive(0.7, { t: 0.08, tail: 0.25 })), 0.01, { gain: 0.35 * (g - 0.3), width: 0.5 });
    putPair(out, () => nrm(grains(0.35, Math.round(20 + 40 * g), () => pebble(rr(0.3, 1), rr(0.06, 0.16)), { decay: 4 })), 0.004, { gain: 0.35, common: 0.15 });
    putPair(out, () => burst(0.3, (t) => 300 + 1800 * Math.min(1, t * 8), 0.7, 0.003, 0.2, 'pink'), 0.004, { gain: 0.35 * g, common: 0.2 });
    { const x = nrm(aeolian({ dur: 0.35, vmax: 18 + 10 * g, thick: 0.05, strips: 5, low: 0.5, v: (u) => Math.pow(1 - u, 1.2) })); for (let i = 0; i < x.length; i++) { const pn = -0.3 + 0.6 * i / x.length, j = i + D.N(0.02); out.L[j] += x[i] * 0.5 * Math.cos((pn + 1) * Math.PI / 4); out.R[j] += x[i] * 0.5 * Math.sin((pn + 1) * Math.PI / 4); } }
    putPair(out, () => nrm(grains(0.3, 16, () => crinkle(0.8, 900, 4500), { decay: 2.5 })), 0.01, { gain: 0.2, common: 0.2 });
    return finish(room(out, { amt: 0.18, tail: 0.45 }), -6); });

  // ── the impale (the Vee session, 2026-10-10: out of a dash or a sprint she lunges ~6.6 m in 0.4 s, both hands on the hilt, the blade
  // flat; it grows on the way (bladeGrow speaks for that) and drills into the body three more times, Cloud's Focused Thrust) ──
  // impaleLunge: the explosive drive forward: both soles driving and skidding, a long low push of the body, the air parting round her and
  // round the flat blade's edge
  D.def('vee_impaleLunge', () => { const out = canvas(0.9);
    for (const [t, p] of [[0, -0.15], [rr(0.006, 0.015), 0.15]]) { put(out, nrm(modes(contact({ ms: 1.6, hard: 0.45, rough: 0.35 }), MAT.stone(rr(1.0, 1.3), 0.8), 0.25)), t, { gain: 0.5, pan: p }); }
    put(out, burst(0.16, (t) => 2400 - 1100 * clamp(t / 0.16, 0, 1), 0.8, 0.004, 0.1, 'pink'), 0.006, { gain: 0.22 });
    putPair(out, () => boom(0.6, { at: 0.04, d: 0.3, lo: 100, hi: 220, slap: 0.5 }), 0, { gain: 0.75, common: 0.45 });
    { const x = nrm(aeolian({ dur: 0.42, vmax: 18, thick: 0.05, strips: 5, low: 0.5, v: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.5)), 1.3) })); for (let i = 0; i < x.length; i++) { const j = i + D.N(0.01); out.L[j] += x[i] * 0.45; out.R[j] += x[i] * 0.45; } }
    put(out, nrm(svf(aeolian({ dur: 0.38, vmax: 20, thick: 0.002, strips: 2, v: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.5)), 1.5) }), { type: 'hp', f: 2500, q: 0.6 })), 0.02, { gain: 0.18, width: 0.3 });
    putPair(out, () => nrm(grains(0.35, 24, () => crinkle(0.8, 900, 4500), { decay: 1.5 })), 0.01, { gain: 0.22, common: 0.2 });
    return finish(room(out, { amt: 0.14, tail: 0.35 }), -6); });
  // impaleDrill: steel boring into a body and grinding through: the tip's bite, a fast chatter of steel through bone and gear, cloth and
  // flesh giving, a ring of sparks off the tip; rising a little with n, the last the heaviest (light on weight: the hit plays with it)
  D.def('vee_impaleDrill', ({ n = 1 } = {}) => { const k = clamp(n, 1, 3), up = 1 + 0.06 * (k - 1), last = k >= 3, out = canvas(0.6);
    put(out, nrm(contact({ ms: 0.2, hard: 0.95, rough: 0.6, sec: 0.01 })), 0, { gain: 0.45 });
    putPair(out, () => { const d = last ? 0.16 : 0.1, x = burst(d + 0.02, (t) => 2600 * up * (1 - 0.3 * clamp(t / d, 0, 1)), 1.6, 0.002, d), r = rr(90, 140) * up; for (let i = 0; i < x.length; i++) x[i] *= 0.4 + 0.6 * Math.abs(Math.sin(2 * Math.PI * r * i / D.SR)); return nrm(x); }, 0.002, { gain: 0.45, common: 0.4 });
    put(out, nrm(grains(0.1, Math.round(5 + 2 * k), (i, u) => wet(1 - u * 0.5, 300 * up, 1100 * up), { decay: 4 })), 0.004, { gain: 0.3 });
    putPair(out, () => nrm(grains(0.12, Math.round(16 + 6 * k), () => crinkle(rr(0.4, 1), 3500, 10000), { decay: 3 })), 0.003, { gain: 0.3, common: 0.2 });
    put(out, nrm(modes(contact({ ms: 0.4, hard: 0.85, rough: 0.4 }), MAT.blade(rr(520, 600) * up, 0.04).map(([f, d, a]) => [f, d, Math.sqrt(a)]), 0.15)), 0.002, { gain: 0.15 });
    put(out, nrm(sat(burst(0.08, rr(320, 600), 0.8, 0.0005, 0.04, 'pink'), 3)), 0.002, { gain: last ? 0.5 : 0.3 });
    if (last) put(out, nrm(strike('bone', { ms: 0.3, hard: 0.9, rough: 0.3, sec: 0.08 })), rr(0.01, 0.02), { gain: 0.35, pan: rr(-0.2, 0.2) });
    return finish(room(out, { amt: 0.12, tail: 0.3 }), -6); });

  // ── knifeCut: the blade shrunk to a knife (~0.4 m) in her reverse grip, five cuts in 0.56 s: short whips of a short, thin blade (a higher,
  // quicker air than the katana's), close to her, light on body (each that connects gets the hit too). n: 0 a backhand left to right,
  // 1 back the other way rising, 2 and 3 inside a full spin (the knife trailing round her), 4 a falling backhand, the heaviest ──
  const KNIFE = [{ dur: 0.09, pan: (u) => -0.6 + 1.2 * u }, { dur: 0.09, pan: (u) => 0.6 - 1.2 * u }, { dur: 0.12, pan: (u) => Math.sin(u * Math.PI * 1.2) * 0.8 }, { dur: 0.12, pan: (u) => -Math.sin(u * Math.PI * 1.2) * 0.8 }, { dur: 0.14, pan: (u) => 0.15 * (1 - u) }];
  D.def('vee_knifeCut', ({ n = 0 } = {}) => { const i0 = clamp(Math.round(n), 0, 4), K = KNIFE[i0], heavy = i0 === 4, dur = K.dur * rr(0.92, 1.08), out = canvas(dur + 0.35);
    const x = nrm(aeolian({ dur, vmax: heavy ? 27 : 31, thick: 0.004, strips: 3, low: 0.15, v: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 1.4) }));
    const e = nrm(svf(aeolian({ dur, vmax: 31, thick: 0.0015, strips: 2, v: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 1.6) }), { type: 'hp', f: 4000, q: 0.6 }));
    for (let i = 0; i < x.length; i++) { const p = K.pan(i / x.length), a = (p + 1) * Math.PI / 4; out.L[i] += (x[i] * 0.8 + e[i] * 0.25) * Math.cos(a); out.R[i] += (x[i] * 0.8 + e[i] * 0.25) * Math.sin(a); }
    putPair(out, () => nrm(grains(dur + 0.04, 8, () => crinkle(0.7, 1500, 6000), { decay: 0 })), 0, { gain: 0.15, common: 0.2 });
    if (i0 === 0 || heavy) put(out, nrm(shape(svf(noise(0.12, 'pink'), { type: 'bp', f: rr(200, 320), q: 0.7 }), ad(0.12, 0.005, 0.07))), 0, { gain: heavy ? 0.25 : 0.12 });
    return finish(room(out, { amt: 0.08, tail: 0.2 }), -6); });

  // ── bladeThrow: the blade leaves her hand spinning. The flick of the release (cloth, the hand), then the spin: the blade's air pulsing
  // with each turn (an aeolian whose speed rises and falls with the rotation), pulling away (quieter, darker, off to one side) ──
  D.def('vee_throw', () => { const sec = 0.75, out = canvas(sec + 0.3), rev = rr(11, 15), side = rnd() < 0.5 ? -1 : 1;
    putPair(out, () => nrm(grains(0.08, 12, () => crinkle(1, 1200, 5000), { decay: 3 })), 0, { gain: 0.25, common: 0.3 });
    put(out, burst(0.05, rr(1500, 2600), 1.2, 0.001, 0.025), 0, { gain: 0.2 });
    const spin = (u) => { const away = Math.pow(1 - u, 1.2), turn = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(Math.PI * rev * u * sec)), 2); return away * turn; };
    const x = nrm(aeolian({ dur: sec, vmax: 30, thick: 0.007, strips: 6, v: spin, pass: 0.2 })); const d = svf(x, { type: 'lp', f: (t) => 9000 - 6500 * clamp(t / sec, 0, 1) });
    for (let i = 0; i < d.length; i++) { const u = i / D.SR / sec, p = side * Math.min(1, 0.2 + u * 1.2); out.L[i] += d[i] * Math.cos((p + 1) * Math.PI / 4) * 0.9; out.R[i] += d[i] * Math.sin((p + 1) * Math.PI / 4) * 0.9; }
    return finish(room(out, { amt: 0.15, tail: 0.4 }), -6); });

  // ── bladeImpale: the thrown blade sticks into a body: the tip's crack, cloth and flesh parting deep (a long pierce, not a cut), the
  // weight landing just after, and the blade left standing in them, quivering (a damped ring wobbling ~10 times a second) ──
  D.def('vee_impale', () => { const out = canvas(1.1);
    put(out, nrm(contact({ ms: 0.25, hard: 0.95, rough: 0.6, sec: 0.01 })), 0, { gain: 0.55 });
    put(out, burst(0.014, rr(6000, 10000), 0.9, 0.0002, 0.004), 0, { gain: 0.35 });
    putPair(out, () => burst(0.11, (t) => 500 + 2600 * Math.exp(-t * 30), 1.4, 0.0005, 0.06), 0.001, { gain: 0.6, common: 0.4 });
    putPair(out, () => nrm(grains(0.16, 9, (i, u) => wet(1 - u * 0.5, 280, 1100), { decay: 3 })), 0.004, { gain: 0.45, common: 0.2 });
    putPair(out, () => boom(0.6, { at: 0.035, d: 0.2, lo: 110, hi: 260 }), 0.001, { gain: 1, common: 0.45 });
    putPair(out, () => nrm(rumble(0.6, { density: 50, env: (t) => (t < 0.04 ? Math.pow(t / 0.04, 1.5) : Math.exp(-(t - 0.04) / 0.12)) })), 0.001, { gain: 0.5, common: 0.1 });
    // the quiver: the embedded blade rings, damped by what holds it, its level wobbling as it shakes
    { const q = zing(rr(470, 560), 0.3, 0.7, 0.3), rate = rr(9, 12); for (let i = 0; i < q.length; i++) q[i] *= 0.5 + 0.5 * Math.cos(2 * Math.PI * rate * i / D.SR); put(out, q, 0.02, { gain: 0.16, width: 0.7 }); }
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.25, args: [rr(2200, 3400), 0.5] })), rr(0.01, 0.03), { gain: 0.08, pan: rr(-0.5, 0.5) });
    return finish(room(out, { amt: 0.18, tail: 0.45 }), -6); });

  // ── bladeCatch: the hilt slaps into her palm (skin on the wrapped grip: a soft contact through a small body and the wood beneath), the
  // guard's crisp click, the wrap creaking as the hand closes, the spin's air dying around it ──
  D.def('vee_catch', () => { const out = canvas(0.6);
    put(out, nrm(modes(contact({ ms: 1.2, hard: 0.45, rough: 0.3 }), MAT.body(0.35, 0.5), 0.15)), 0, { gain: 0.6 });
    put(out, nrm(strike('wood', { ms: 0.5, hard: 0.7, rough: 0.2, sec: 0.12, args: [0.45, 0.4] })), 0.001, { gain: 0.45 });
    put(out, nrm(strike('trinket', { ms: 0.1, hard: 0.95, rough: 0.1, sec: 0.2, args: [rr(3800, 4600), 0.4] })), rr(0.004, 0.009), { gain: 0.3, pan: rr(-0.2, 0.2) });
    put(out, zing(rr(500, 580), 0.06, 0.25, 0.3), 0.003, { gain: 0.1, width: 0.5 });
    putPair(out, () => nrm(grains(0.12, 10, () => crinkle(1, 700, 2600), { decay: 2 })), 0.01, { gain: 0.25, common: 0.3 });
    putPair(out, () => nrm(aeolian({ dur: 0.12, vmax: 12, thick: 0.007, strips: 4, v: (u) => Math.pow(1 - u, 1.6) })), 0, { gain: 0.25, common: 0.3 });
    return finish(room(out, { amt: 0.1, tail: 0.25 }), -6); });

  // ── vDraw: the draw from her hip. Steel sliding out of the lacquered mouth (a band rising as it speeds up, the edge chattering on the
  // wood), the blade clearing the scabbard (it rings, lightly: the "shing"), the air it cuts on the way out ──
  // (2026-10-09, the user: "every like 10 seconds or so an extremely loud screeching sound is playing": her idle draws and sheathes,
  // whose slide was a narrow band sweeping 2-6 kHz and whose ring was brightened. Now a soft, low hiss and a dark, short ring)
  D.def('vee_draw', () => { const sl = rr(0.09, 0.13), out = canvas(sl + 0.8), f0 = rr(500, 580);
    putPair(out, () => burst(sl + 0.02, (t) => 900 + 1300 * clamp(t / sl, 0, 1), 0.6, sl * 0.6, 0.05, 'pink'), 0, { gain: 0.4, common: 0.6 });
    putPair(out, () => nrm(grains(sl, 22, () => modes(contact({ ms: 0.08, hard: 0.9, rough: 0.3 }), MAT.wood(0.3, 0.3), 0.02).map((v) => v * rr(0.2, 1)), { decay: 0 })), 0, { gain: 0.25, common: 0.2 });
    put(out, dark(f0, 0.12, 0.35, 0.3), sl, { gain: 0.18, width: 0.3 });
    putPair(out, () => nrm(aeolian({ dur: 0.16, vmax: 22, thick: 0.007, strips: 5, v: (u) => Math.pow(Math.sin(Math.PI * u), 1.4) })), sl, { gain: 0.3, common: 0.3 });
    return finish(room(out, { amt: 0.12, tail: 0.35 }), -6); });

  // ── vNoto: the seat (FB-1222, 2026-11-04: only the seat, quiet under the fight, at most one every 2.5 s in one; HQ). Step 2, 2026-12-02:
  // Canon 7755's saya is obsidian composite with a gunmetal koiguchi and a mag-lock, so the seat is the hexagonal tsuba meeting gunmetal and
  // the lock catching: a small dense metal snick over a short, low magnetic thunk; dry, no ring left on. The calm sheathe's seat too ──
  D.def('vee_noto', () => { const out = canvas(0.22);
    put(out, nrm(modes(contact({ ms: rr(0.45, 0.6), hard: 0.55, rough: 0.05 }), [[rr(140, 165), 0.03, 1], [rr(290, 330), 0.018, 0.45], [rr(620, 700), 0.01, 0.2]], 0.07)), 0, { gain: 0.36 });
    put(out, nrm(strike('trinket', { ms: 0.05, hard: 0.96, rough: 0.08, sec: 0.05, args: [rr(2300, 2800), 0.16] })), 0.0015, { gain: 0.42, pan: rr(-0.05, 0.05) });
    put(out, burst(0.012, rr(3200, 4400), 1, 0.0004, 0.005), 0.001, { gain: 0.12 });
    out.L.set(svf(out.L, { type: 'hp', f: 90, q: 0.6 })); out.R.set(svf(out.R, { type: 'hp', f: 90, q: 0.6 }));
    return finish(room(out, { amt: 0.05, tail: 0.12 }), -6); });
  // ── Step 2, the calm draw and sheathe (veemove.js VCX, 2026-12-02): small, physical, under the walk's heel; never a screech ──
  // vee_drawLock: the koiguchi-kiri, the mag-lock's detent let go under the thumb: a crisp tiny tink with a soft magnetic tick under it (~25 ms)
  D.def('vee_drawLock', () => { const out = canvas(0.12);
    put(out, nrm(strike('trinket', { ms: 0.04, hard: 0.97, rough: 0.08, sec: 0.03, args: [rr(3600, 4300), 0.1] })), 0, { gain: 0.46, pan: rr(-0.05, 0.05) });
    put(out, nrm(modes(contact({ ms: 0.5, hard: 0.5, rough: 0.05 }), [[rr(170, 200), 0.016, 1], [rr(360, 420), 0.01, 0.35]], 0.04)), 0, { gain: 0.3 });
    put(out, burst(0.01, rr(2600, 3400), 1, 0.0003, 0.004), 0.0005, { gain: 0.1 });
    out.L.set(svf(out.L, { type: 'hp', f: 110, q: 0.6 })); out.R.set(svf(out.R, { type: 'hp', f: 110, q: 0.6 }));
    return finish(room(out, { amt: 0.04, tail: 0.08 }), -6); });
  // vee_drawSlide: the blade leaving the composite saya: a soft steel whisper, its band rising a little as it speeds and falling away as the
  // kissaki clears, a fine grain of contact in it, the clear itself a dark choked ring and a breath of air (~160 ms; low-passed, no screech)
  D.def('vee_drawSlide', () => { const sl = rr(0.15, 0.18), out = canvas(sl + 0.35), f0 = rr(520, 600);
    putPair(out, () => burst(sl, (t) => 1000 + 800 * Math.sin(Math.PI * 0.5 * clamp(t / sl, 0, 1)), 0.55, sl * 0.55, sl * 0.32, 'pink'), 0, { gain: 0.44, common: 0.6 });
    putPair(out, () => nrm(grains(sl, 14, () => modes(contact({ ms: 0.06, hard: 0.7, rough: 0.2 }), MAT.trinket(rr(1700, 2400), 0.08), 0.01).map((v) => v * rr(0.12, 0.5)), { decay: 0 })), 0, { gain: 0.1, common: 0.3 });
    put(out, dark(f0, 0.1, 0.28, 0.3), sl - 0.012, { gain: 0.09, width: 0.3 });
    putPair(out, () => nrm(aeolian({ dur: 0.1, vmax: 9, thick: 0.007, strips: 4, v: (u) => Math.sin(Math.PI * u) })), sl - 0.03, { gain: 0.12, common: 0.3 });
    out.L.set(svf(out.L, { type: 'lp', f: 5200, q: 0.5 })); out.R.set(svf(out.R, { type: 'lp', f: 5200, q: 0.5 }));
    return finish(room(out, { amt: 0.07, tail: 0.22 }), -6); });
  // vee_sheatheSlide: the reverse, slower: the kissaki finding the mouth (a hair of contact), the steel gliding home, its band falling as it
  // slows and thinning into the seat (~280 ms, ends where the tsuba meets the koiguchi: vee_noto takes it from there)
  D.def('vee_sheatheSlide', () => { const sl = rr(0.27, 0.29), out = canvas(sl + 0.12);
    put(out, nrm(strike('trinket', { ms: 0.05, hard: 0.8, rough: 0.2, sec: 0.02, args: [rr(2800, 3400), 0.08] })), 0, { gain: 0.08 });
    putPair(out, () => burst(sl, (t) => 1500 - 650 * clamp(t / sl, 0, 1), 0.5, sl * 0.35, sl * 0.5, 'pink'), 0.004, { gain: 0.4, common: 0.6 });
    putPair(out, () => nrm(grains(sl * 0.9, 12, () => modes(contact({ ms: 0.06, hard: 0.65, rough: 0.2 }), MAT.trinket(rr(1500, 2100), 0.08), 0.01).map((v) => v * rr(0.1, 0.45)), { decay: 1.5 })), 0.004, { gain: 0.09, common: 0.3 });
    out.L.set(svf(out.L, { type: 'lp', f: 4400, q: 0.5 })); out.R.set(svf(out.R, { type: 'lp', f: 4400, q: 0.5 }));
    return finish(room(out, { amt: 0.05, tail: 0.12 }), -6); });
  // ── vKneel: Chapter 6's end, her knee to the ground with his weight in her arms (2026-11-04): a soft cloth-and-knee thud, a little grit,
  // the two of them settling; low and close, under the lullaby's fade ──
  D.def('vee_kneel', () => { const out = canvas(0.7);
    putPair(out, () => boom(0.35, { at: 0.01, d: 0.12, lo: 90, hi: 220, slap: 0.3 }), 0, { gain: 0.35, common: 0.7 });
    putPair(out, () => nrm(grains(0.22, 14, () => modes(contact({ ms: 0.1, hard: 0.6, rough: 0.5 }), MAT.wood(0.3, 0.3), 0.02).map((v) => v * rr(0.1, 0.5)), { decay: 0 })), 0.02, { gain: 0.12, common: 0.3 });
    putPair(out, () => burst(0.3, (t) => 500 - 200 * clamp(t / 0.3, 0, 1), 0.5, 0.02, 0.25, 'pink'), 0.05, { gain: 0.1, common: 0.5 });
    return finish(room(out, { amt: 0.12, tail: 0.3 }), -6); });
  // ── vDrop: Chapter 6's end, the blade let go beside him (HQ, 2026-11-04: "one ring on the floor"): the steel lands flat on stone, a clack
  // and one short ring, a second smaller bounce; dry, close, never a bell (rule 9: synthesized here) ──
  D.def('vee_drop', () => { const out = canvas(1.1), f0 = rr(520, 600);
    put(out, nrm(modes(contact({ ms: 0.12, hard: 0.95, rough: 0.35 }), MAT.stone(0.5, 0.4), 0.05)), 0, { gain: 0.4 });
    put(out, zing(f0, 0.012, 0.8, 0.15), 0.001, { gain: 0.32, width: 0.2 });
    put(out, zing(f0 * 1.02, 0.03, 0.3, 0.1), 0.11, { gain: 0.12, width: 0.2 });
    put(out, nrm(modes(contact({ ms: 0.08, hard: 0.9, rough: 0.3 }), MAT.stone(0.5, 0.4), 0.03)), 0.11, { gain: 0.15 });
    return finish(room(out, { amt: 0.14, tail: 0.4 }), -6); });
  // ── vSheathe: the blade home at her hip. The slide in (the band falling as it slows, the wood's chatter) and the seat: the guard against
  // the scabbard's mouth, wood and metal at once, a click with a little weight; the blade's last ring choked by it ──
  D.def('vee_sheathe', () => { const sl = rr(0.1, 0.15), out = canvas(sl + 0.5), f0 = rr(500, 580);
    putPair(out, () => burst(sl + 0.02, (t) => 2000 - 900 * clamp(t / sl, 0, 1), 0.6, 0.004, sl * 0.9, 'pink'), 0, { gain: 0.35, common: 0.5 });
    putPair(out, () => nrm(grains(sl, 18, () => modes(contact({ ms: 0.08, hard: 0.9, rough: 0.3 }), MAT.wood(0.3, 0.3), 0.02).map((v) => v * rr(0.2, 1)), { decay: 0 })), 0, { gain: 0.22, common: 0.2 });
    put(out, nrm(strike('wood', { ms: 0.4, hard: 0.75, rough: 0.2, sec: 0.15, args: [0.6, 0.5] })), sl, { gain: 0.55 });
    put(out, nrm(strike('trinket', { ms: 0.1, hard: 0.95, rough: 0.1, sec: 0.2, args: [rr(2600, 3400), 0.35] })), sl + 0.001, { gain: 0.35 });
    put(out, dark(f0, 0.08, 0.25, 0.3), sl, { gain: 0.1, width: 0.3 });
    putPair(out, () => boom(0.3, { at: 0.015, d: 0.06, lo: 220, hi: 420, slap: 0.8 }), sl, { gain: 0.3, common: 0.5 });
    return finish(room(out, { amt: 0.1, tail: 0.25 }), -6); });

  // ── Beat 1, her walk (2026-12-01): the calibration walk's own contacts (veemove.js walkFoley, off the motion signal). Small, dry,
  // close: they sit under everything and never pierce through the mix's two compressors ──
  // vee_heel: the stiletto's heel down on the roof: a hard, tiny contact through stone (12-18 ms of body), a hair of metal in the tip
  D.def('vee_heel', () => { const out = canvas(0.16);
    put(out, nrm(modes(contact({ ms: rr(0.08, 0.14), hard: 0.95, rough: 0.25 }), MAT.stone(rr(0.28, 0.36), 0.25), 0.03)), 0, { gain: 0.6, pan: rr(-0.08, 0.08) });
    put(out, nrm(strike('trinket', { ms: 0.04, hard: 0.95, rough: 0.1, sec: 0.025, args: [rr(3800, 5200), 0.08] })), rr(0.0005, 0.0015), { gain: 0.16 });
    put(out, burst(0.014, rr(2600, 3800), 1.1, 0.0004, 0.008), 0, { gain: 0.14 });
    out.L.set(svf(out.L, { type: 'hp', f: 180, q: 0.6 })); out.R.set(svf(out.R, { type: 'hp', f: 180, q: 0.6 }));
    return finish(room(out, { amt: 0.05, tail: 0.12 }), -6); });
  // vee_fore: the ball of the foot rolling down after it: softer, warmer, low-mid, no metal
  D.def('vee_fore', () => { const out = canvas(0.14);
    put(out, nrm(svf(modes(contact({ ms: rr(0.5, 0.8), hard: 0.55, rough: 0.35 }), MAT.stone(rr(0.5, 0.7), 0.5), 0.04), { type: 'lp', f: 2400, q: 0.6 })), 0, { gain: 0.55, pan: rr(-0.08, 0.08) });
    put(out, burst(0.03, rr(500, 800), 0.8, 0.003, 0.02, 'pink'), 0.001, { gain: 0.2 });
    return finish(room(out, { amt: 0.04, tail: 0.1 }), -6); });
  // vee_cloth: the dark trouser hem and sash brushing as the legs pass: a soft filtered swish with a little grain of fabric in it
  D.def('vee_cloth', () => { const sec = rr(0.13, 0.17), out = canvas(sec + 0.1);
    putPair(out, () => burst(sec, (t) => 700 + 500 * Math.sin(Math.PI * clamp(t / sec, 0, 1)), 0.7, sec * 0.45, sec * 0.5, 'pink'), 0, { gain: 0.45, common: 0.5 });
    putPair(out, () => nrm(grains(sec, 9, () => crinkle(rr(0.2, 0.6), 600, 2600), { decay: 0 })), 0, { gain: 0.16, common: 0.3 });
    out.L.set(svf(out.L, { type: 'lp', f: 3200, q: 0.6 })); out.R.set(svf(out.R, { type: 'lp', f: 3200, q: 0.6 }));
    return finish(out, -6); });
  // vee_heelRun: the run's strike, the stiletto's crisp click on stone, and under it (2026-12-02, the user: "almost like she has no weight")
  // her weight arriving through the boot: a dry body thump, ~115 Hz falling to ~85 over a few ms, gone in ~25 ms, kept out of the room
  const thump = (sec, f0, f1, tau) => { const n = D.N(sec), y = new Float32Array(n); let ph = rr(0, 0.3);
    for (let i = 0; i < n; i++) { const t = i / D.SR; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / 0.006)) / D.SR; y[i] = Math.sin(ph) * (1 - Math.exp(-t / 0.0012)) * Math.exp(-t / tau); }
    return nrm(y); };
  D.def('vee_heelRun', () => { const out = canvas(0.14);
    put(out, nrm(modes(contact({ ms: rr(0.14, 0.23), hard: 0.92, rough: 0.31 }), MAT.stone(rr(0.36, 0.45), 0.27), 0.021)), 0, { gain: 0.64 });
    put(out, nrm(strike('trinket', { ms: 0.055, hard: 0.95, rough: 0.14, sec: 0.019, args: [rr(2900, 4100), 0.07] })), 0.0011, { gain: 0.13 });
    put(out, burst(0.018, rr(1200, 1900), 0.84, 0.0007, 0.013), 0, { gain: 0.16 });
    room(out, { amt: 0.045, tail: 0.095 });
    put(out, thump(0.045, rr(108, 116), rr(84, 90), rr(0.0075, 0.0095)), 0.0015, { gain: 0.36 });
    return finish(out, -6); });
  // vee_heelSprint: Beat 3 sprint & ultra-rush stiletto strike — crisper metallic bite, tighter shorter tail so 260-340 spm stays razor-clean,
  // plus a harder punchy concrete thump under the boot
  D.def('vee_heelSprint', () => { const out = canvas(0.11);
    put(out, nrm(modes(contact({ ms: rr(0.1, 0.17), hard: 0.97, rough: 0.28 }), MAT.stone(rr(0.4, 0.52), 0.22), 0.016)), 0, { gain: 0.68 });
    put(out, nrm(strike('trinket', { ms: 0.042, hard: 0.98, rough: 0.12, sec: 0.016, args: [rr(3400, 4900), 0.06] })), 0.0008, { gain: 0.19 });
    put(out, burst(0.013, rr(1700, 2600), 0.9, 0.0005, 0.009), 0, { gain: 0.19 });
    room(out, { amt: 0.035, tail: 0.07 });
    put(out, thump(0.038, rr(124, 138), rr(82, 92), rr(0.006, 0.008)), 0.001, { gain: 0.44 });
    return finish(out, -6); });
  D.def('vee_clothRun', () => { const sec = rr(0.085, 0.115), out = canvas(sec + 0.04);
    putPair(out, () => burst(sec, (t) => 1050 + 730 * Math.sin(Math.PI * clamp(t / sec, 0, 1)), 0.83, sec * 0.28, sec * 0.65, 'pink'), 0, { gain: 0.48, common: 0.5 });
    putPair(out, () => nrm(grains(sec, 7, () => crinkle(rr(0.18, 0.45), 900, 3100), { decay: 1 })), 0, { gain: 0.13, common: 0.3 });
    return finish(out, -6); });
  // vee_settle: the saya settling against her hip under her hand: lacquered wood nudging leather, whisper-small
  D.def('vee_settle', () => { const out = canvas(0.2);
    put(out, nrm(strike('wood', { ms: 0.35, hard: 0.6, rough: 0.2, sec: 0.06, args: [0.5, 0.4] })), 0, { gain: 0.45 });
    putPair(out, () => nrm(grains(0.08, 6, () => crinkle(rr(0.2, 0.5), 400, 1800), { decay: 2 })), 0.004, { gain: 0.2, common: 0.4 });
    return finish(room(out, { amt: 0.05, tail: 0.12 }), -6); });

  // ── her rush, rebuilt (2026-12-06; Try options → Vee → Her sound: Rebuilt; audio.js RB plays them): no tone of its own anywhere, the
  // weight a dropped body under noise, the air noise, the metal and stone dense banks struck once ──
  // drop: the ground's or the air's shove: a body falling fast from f0 to f1 (most of the fall in `tau` s), gone over `dec`, soft-clipped
  // so its harmonics carry on a laptop (the clip fades with the level: the tail is clean low weight, never a held note)
  const drop = (sec, f0, f1, tau, dec, drive = 1.8) => { const n = D.N(sec), y = new Float32Array(n); let ph = rr(0, 0.4);
    for (let i = 0; i < n; i++) { const t = i / D.SR; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / tau)) / D.SR; y[i] = Math.sin(ph) * (1 - Math.exp(-t / 0.0011)) * Math.exp(-t / dec); }
    return nrm(sat(nrm(y), drive)); };
  // the N-wave: a shock front's pressure, up at once, a straight fall through zero, back at once (`ms` long): the crack of a whip or a boom
  const nwave = (ms) => { const w = Math.max(4, D.N(ms / 1000)), y = new Float32Array(w + D.N(0.002)); for (let i = 0; i < w; i++) y[i] = 1 - 2 * i / (w - 1); return y; };
  const asym = (x, up = 3, dn = 1.7) => { for (let i = 0; i < x.length; i++) x[i] = x[i] > 0 ? Math.tanh(x[i] * up) : Math.tanh(x[i] * dn) * 0.8; return x; };
  // the dome answering: three dark slaps off the apron and the dome's ribs (55 ms left, 88 right, 135 centre), the highs gone (1.8 kHz)
  const slap = (out, x, at, g) => { const d = svf(x, { type: 'lp', f: 1800, q: 0.6 }); for (const [t, p, k] of [[0.055, -0.7, 1], [0.088, 0.7, 0.8], [0.135, 0, 0.55]]) put(out, d, at + t, { gain: g * k, pan: p }); };
  // vee_rushCreak: the charge's strain (round 2; Neon on round 1's: "too short, thin and bright", a fingernail on velcro): the suit's
  // composite plates and seals sticking and slipping under the load, 90-160 ms of irregular catches (each a short damped strike into a few
  // warm modes, 350 Hz-1.8 kHz, the spacing jittered so no pitch forms), tighter with k (quicker catches, a little higher); her weight under it
  D.def('vee_rushCreak', ({ k = 1 } = {}) => { const g = clamp(k, 0.5, 1.5), dur = rr(0.09, 0.16) * (1.15 - 0.2 * (g - 0.5)), out = canvas(dur + 0.14);
    const bank = []; for (let i = 0; i < 22; i++) { const f = rr(450, 2200) * (0.9 + 0.15 * g); bank.push([f, rr(0.003, 0.008) * Math.sqrt(900 / f), rr(0.6, 1)]); }
    const slip = () => { const y = new Float32Array(D.N(dur + 0.04)), ph = rr(0, 6); let t = 0;
      while (t < dur) { const u = t / dur, env = Math.sin(Math.PI * Math.min(1, u * 1.05)), sh = rr(0.78, 1.25), p = nrm(modes(contact({ ms: rr(0.25, 0.6), hard: 0.6, rough: 0.4 }), bank.map(([f, d, a]) => [f * sh, d, a]), 0.03)), o = D.N(t); // (each catch the plates a little differently loaded)
        for (let j = 0; j < p.length && o + j < y.length; j++) y[o + j] += p[j] * env * rr(0.4, 1);
        t += 0.0015 + -Math.log(1 - rnd() * 0.999) * 0.006 / (0.8 + 0.4 * g) * (1 + 0.45 * Math.sin(u * 7 + ph)); } // (Poisson catches: no comb, no pitch)
      return nrm(y); };
    putPair(out, slip, 0, { gain: 0.5, common: 0.5 });
    putPair(out, () => nrm(shape(svf(noise(dur + 0.03, 'pink'), { type: 'bp', f: rr(500, 900) * (0.9 + 0.15 * g), q: 0.8 }), ad(dur + 0.03, dur * 0.3, dur * 0.7))), 0, { gain: 0.2, common: 0.4 });
    put(out, nrm(svf(svf(drop(0.08, rr(90, 100), rr(55, 60), 0.01, 0.012, 0.4), { type: 'lp', f: 150, q: 0.6 }), { type: 'lp', f: 150, q: 0.6 })), dur * 0.5, { gain: 0.22 * g });
    return finish(room(out, { amt: 0.04, tail: 0.1 }), -6); });
  // vee_rushLatch: full charge: a heavy latch snapping shut (a 2 ms burst into steel and carbon, three damped inharmonic places each a
  // beating pair, 15-35 ms; a dry crack of the composite; round 2: the steel seating as it bottoms out, a bright damped click 4-7 ms on),
  // and her weight locking into the deck (95 to 45 Hz in ~55 ms). k over 1.1 (level 2 and on): two bolts, a lighter chk and 45-60 ms later
  // the heavier CLACK with the housing's weight
  D.def('vee_rushLatch', ({ k = 1 } = {}) => { const g = clamp(k, 0.5, 1.4), two = g > 1.1, out = canvas(two ? 0.28 : 0.2);
    const bolt = (at, w) => { const bank = [];
      for (const [f, d, a] of [[1180, 0.02, 1], [2410, 0.018, 0.8], [4150, 0.014, 0.6]]) { const f1 = f * rr(0.96, 1.04) * (w > 1 ? 0.9 : 1); bank.push([f1, d, a], [f1 * rr(1.008, 1.02), d * 0.8, a * 0.6], [f1 * rr(1.3, 1.45), d * 0.5, a * 0.3]); }
      put(out, nrm(modes(shape(noise(0.004), ad(0.004, 0.0002, 0.002)), bank, 0.06)), at, { gain: 0.3 * w, pan: rr(-0.05, 0.05) });
      put(out, nrm(strike('bone', { ms: 0.12, hard: 0.92, rough: 0.3, sec: 0.04, args: [0.5] })), at + 0.0006, { gain: 0.3 * w });
      put(out, nrm(shape(svf(noise(0.06, 'pink'), { type: 'bp', f: rr(900, 1400), q: 0.5 }), ad(0.06, 0.0005, 0.035))), at, { gain: 0.16 * w });
      put(out, nrm(strike('trinket', { ms: 0.05, hard: 0.97, rough: 0.1, sec: 0.02, args: [rr(3200, 4400), 0.05] })), at + rr(0.004, 0.007), { gain: 0.14 * w });
      putPair(out, () => nrm(grains(0.03, 5, () => crinkle(rr(0.4, 1), 2500, 6000), { decay: 3 })), at + 0.001, { gain: 0.14 * w, common: 0.3 }); };
    const tw = two ? rr(0.045, 0.06) : 0; if (two) { bolt(0, 0.6); bolt(tw, 1.15); } else bolt(0, 1);
    put(out, nrm(svf(drop(0.12, rr(92, 98), rr(43, 47), 0.012, two ? 0.026 : 0.02, 1.4), { type: 'lp', f: 170, q: 0.6 })), tw + 0.001, { gain: (two ? 0.6 : 0.5) * g });
    putPair(out, () => boom(0.15, { at: 0.006, d: 0.03, lo: 180, hi: 320, slap: 0.9 }), tw, { gain: two ? 0.24 : 0.2, common: 0.5 });
    return finish(room(out, { amt: 0.05, tail: 0.12 }), -6); });
  // vee_rushBreak: the break, one event (in place of the launch's boom, the burst and the old break's crack, chirp and tones together):
  // a whip-crack (an N-wave and a clipped burst of air, its band falling 3.2 kHz to 300 Hz in ~4 ms, the top lifted), both boots tearing
  // traction off the concrete (a gouge each and a spray of grit 1-4 ms apart, saturated), the shock's weight (135 to 36 Hz, mostly in the
  // first 35 ms, clipped) with the air cavity's rumble under it and a low-mid body, the air cone ripping open past her, and the dome's
  // slap-back of the crack and the bite. Most of it gone by 0.6 s so the gears land in open air
  D.def('vee_rushBreak', ({ k = 1 } = {}) => { const g = clamp(k, 0.3, 1), out = canvas(1.0);
    const crk = new Float32Array(D.N(0.04)), nw = nwave(rr(0.9, 1.3)); for (let i = 0; i < nw.length; i++) crk[i] += nw[i] * 0.9;
    { const w = shape(noise(0.03), ad(0.03, 0.0003, 0.018)); for (let i = 0; i < w.length; i++) crk[i] += w[i] * 0.55; }
    { const f = burst(0.014, (t) => 300 + 2900 * Math.exp(-t / 0.0013), 1.2, 0.0002, 0.005); for (let i = 0; i < f.length; i++) crk[i] += f[i] * 0.5; }
    asym(crk); { const hi = svf(crk, { type: 'hp', f: 3500, q: 0.6 }); for (let i = 0; i < crk.length; i++) crk[i] += hi[i] * 0.9; } nrm(crk);
    put(out, crk, 0, { gain: 0.5, width: 0.15 });
    const bite = () => { const y = new Float32Array(D.N(0.09)); let t = 0.0005; for (let i = 0; i < 16; i++) { const p = pebble(rr(0.4, 1), rr(0.07, 0.16)), o = D.N(t); for (let j = 0; j < p.length && o + j < y.length; j++) y[o + j] += p[j]; t += rr(0.001, 0.004); }
      return nrm(sat(nrm(svf(y, { type: 'bp', f: rr(1400, 2000), q: 0.7 })), 2)); };
    putPair(out, bite, 0.001, { gain: 0.3, common: 0.35 });
    putPair(out, () => nrm(sat(nrm(svf(grains(0.05, 22, () => pebble(rr(0.3, 1), rr(0.03, 0.06)), { decay: 3 }), { type: 'bp', f: rr(2400, 3400), q: 0.6 })), 1.6)), 0.002, { gain: 0.16, common: 0.3 }); // (round 2: more concrete crunch up top)
    for (const [t, p] of [[0.0008, -0.25], [rr(0.004, 0.01), 0.25]]) put(out, nrm(modes(contact({ ms: rr(0.3, 0.6), hard: 0.85, rough: 0.5 }), MAT.stone(rr(0.8, 1.1), 0.35), 0.12)), t, { gain: 0.3, pan: p });
    putPair(out, () => burst(0.24, (t) => 420 + 3180 * Math.exp(-t / 0.05), 1.1, 0.002, 0.14, 'pink'), 0.008, { gain: 0.2 * g, common: 0.3 });
    slap(out, crk, 0, 0.14);
    return finish(out, -6); });
  // vee_rushShock: the break's weight, played with it (centred and dry: the crack's recipe is the wide one): the shock dropping 135 to 36 Hz,
  // mostly in its first 35 ms, clipped so a laptop hears it; the cavity's rumble closing down 220 to 70 Hz; a low-mid body
  D.def('vee_rushShock', ({ k = 1 } = {}) => { const g = clamp(k, 0.3, 1), out = canvas(1.0);
    { const x = drop(0.75, rr(128, 140), rr(34, 38), 0.035, 0.11 + 0.05 * g, 2.2), fl = rr(26, 32); for (let i = 0; i < x.length; i++) x[i] *= 0.78 + 0.22 * Math.sin(2 * Math.PI * fl * i / D.SR); put(out, x, 0, { gain: 0.9 }); }
    putPair(out, () => { const n = noise(0.8, 'brown'), x = svf(n, { type: 'lp', f: (t) => 70 + 150 * Math.exp(-t / 0.12), q: 0.7 }); return nrm(shape(x, ad(0.8, 0.004, 0.3 + 0.1 * g))); }, 0.001, { gain: 0.42, common: 0.6 });
    putPair(out, () => boom(0.6, { at: 0.02, d: 0.16, lo: 140, hi: 300, slap: 0.7 }), 0, { gain: 0.45, common: 0.5 });
    // (round 2, Neon: "borders on a clean 808 drop"): the displaced air's turbulence through its first ~70 ms, a field of low thumps
    put(out, nrm(shape(rumble(0.1, { density: 400, lo: 60, hi: 150, flutter: 24 }), ad(0.1, 0.003, 0.05))), 0.001, { gain: 0.3 });
    return finish(out, -6); });
  // vee_rushGear: the gear shifts, each an air barrier, bigger each time. Round 2 (Neon: g 1 and 2 "dry static rimshot slaps", lost):
  // g 1 and 2 a forward shift, a tight snap of the air giving way and then the push, air shoved past her (a band of noise surging in ~15 ms
  // and falling away 1.5 kHz to 300 Hz over 100-180 ms) on a sub shove; g 2 bigger, longer, darker, with the dome's slap. g 3 (30, on the
  // white ring): a small Mach cone, a twin crack, a hollow sub boom roughened by its air, a faint ring of the suit's frame clearing it, the
  // air torn open behind her, the dome's slap
  D.def('vee_rushGear', ({ g = 1 } = {}) => { const G = clamp(Math.round(g), 1, 3), out = canvas(G === 3 ? 0.8 : 0.45);
    if (G < 3) { const big = G === 2, L = big ? rr(0.16, 0.19) : rr(0.1, 0.13);
      const sn = new Float32Array(D.N(0.03)), nw = nwave(big ? rr(0.6, 0.8) : rr(0.35, 0.5)); for (let i = 0; i < nw.length; i++) sn[i] += nw[i] * 0.7;
      { const b = burst(0.02, rr(2200, 3000), 0.8, 0.0003, big ? 0.012 : 0.008); for (let i = 0; i < b.length; i++) sn[i] += b[i] * 0.6; }
      nrm(asym(sn, 2.2, 1.5)); put(out, sn, 0, { gain: big ? 0.4 : 0.36, width: 0.1 });
      putPair(out, () => burst(L + 0.06, (t) => (big ? 380 : 460) + (big ? 1500 : 1200) * Math.exp(-t / (L * 0.45)), 0.6, 0.014, L * 0.55, 'pink'), 0.003, { gain: big ? 0.55 : 0.45, common: 0.35 });
      if (big) putPair(out, () => nrm(shape(svf(noise(L + 0.08, 'brown'), { type: 'lp', f: 260, q: 0.6 }), ad(L + 0.08, 0.018, L * 0.6))), 0.004, { gain: 0.4, common: 0.6 });
      { const d = drop(0.2, rr(100, 108), big ? rr(42, 46) : rr(54, 58), 0.014, big ? 0.03 : 0.02, big ? 1.8 : 0.4); put(out, big ? d : nrm(svf(svf(d, { type: 'lp', f: 150, q: 0.6 }), { type: 'lp', f: 150, q: 0.6 })), 0.001, { gain: big ? 0.7 : 0.4 }); }
      if (big) { putPair(out, () => boom(0.25, { at: 0.012, d: 0.07, lo: 150, hi: 260, slap: 0.9 }), 0, { gain: 0.16, common: 0.5 }); slap(out, sn, 0, 0.1); }
      return finish(out, -6);
    }
    const crk = new Float32Array(D.N(0.05)); for (const [t, a] of [[0, 1], [0.014, 0.6]]) { const nw = nwave(rr(0.9, 1.2)), o = D.N(t); for (let i = 0; i < nw.length; i++) crk[o + i] += nw[i] * a; }
    { const b = svf(shape(noise(0.03), ad(0.03, 0.0003, 0.02)), { type: 'bp', f: 2500, q: 0.5 }); for (let i = 0; i < b.length; i++) crk[i] += b[i] * 1.6; }
    asym(crk, 2.6, 1.6); nrm(crk); put(out, crk, 0, { gain: 0.42, width: 0.15 });
    put(out, drop(0.5, rr(110, 120), rr(33, 36), 0.04, 0.085, 2.4), 0.001, { gain: 0.85 });
    putPair(out, () => nrm(shape(svf(noise(0.4, 'brown'), { type: 'lp', f: 180, q: 0.7 }), ad(0.4, 0.004, 0.22))), 0.002, { gain: 0.3, common: 0.6 });
    { const bank = []; for (const f of [480, 710]) { const f1 = f * rr(0.97, 1.03); bank.push([f1, 0.22, 1], [f1 * rr(1.006, 1.014), 0.18, 0.7]); } put(out, nrm(modes(contact({ ms: 0.4, hard: 0.7, rough: 0.3 }), bank, 0.3)), 0.004, { gain: 0.05 }); }
    put(out, nrm(shape(rumble(0.1, { density: 400, lo: 60, hi: 150, flutter: 24 }), ad(0.1, 0.003, 0.05))), 0.002, { gain: 0.28 }); // (round 2: its air, not a clean drop)
    putPair(out, () => burst(0.34, (t) => 260 + 3340 * Math.exp(-t / 0.075), 1.0, 0.002, 0.22, 'pink'), 0.004, { gain: 0.3, common: 0.3 }); // (round 2: the air cone torn longer)
    slap(out, crk, 0, 0.18);
    return finish(out, -6); });
  // vee_rushFoot ({ a }: 0 a lighter step, 1 the stride's accent), round 2 (Neon on round 1's: "a hollow, boxy low-mid knock", "too little
  // concrete grit", "almost no per-step variation"): the ground's tight shove (80-100 to ~45 Hz, gone in ~10 ms), a dry 10-20 ms scuff of
  // the boot grazing the concrete (grit through a broad 1.5-3.5 kHz band, each take its own colour, length and grain; a third of them heel
  // then toe), a dark stone click; nothing banded in 180-420 Hz. Every take rolls its own balance
  D.def('vee_rushFoot', ({ a = 0 } = {}) => { const A = a > 0.5, out = canvas(0.09);
    put(out, nrm(svf(drop(0.05, rr(80, 100), rr(42, 50), 0.006, A ? rr(0.008, 0.011) : rr(0.006, 0.008), 1.1), { type: 'lp', f: 170, q: 0.6 })), 0, { gain: (A ? 0.55 : 0.4) * rr(0.75, 1.1) }); // (its harmonics kept out of the box)
    put(out, nrm(shape(svf(noise(0.03, 'brown'), { type: 'lp', f: 140, q: 0.6 }), ad(0.03, 0.001, 0.012))), 0.0005, { gain: A ? 0.18 : 0.12 });
    const fq = Math.exp(rr(Math.log(1100), Math.log(2800))), q = rr(0.35, 0.65), len = rr(0.01, 0.022), hiss = rr(0.2, 0.6), dec = rr(1, 4), cnt = Math.round(rr(10, 22));
    const scuff = () => { const y = nrm(grains(len + 0.01, cnt, () => pebble(rr(0.3, 1), rr(0.05, 0.12)), { decay: dec })), n = shape(noise(len + 0.01), ad(len + 0.01, 0.0008, len * 0.6));
      for (let i = 0; i < y.length; i++) y[i] += n[i] * hiss; return nrm(sat(nrm(svf(y, { type: 'bp', f: fq * rr(0.92, 1.08), q })), 1.4)); };
    putPair(out, scuff, 0.0008, { gain: rr(0.26, 0.45) * (A ? 1.1 : 1), common: rr(0.3, 0.7) });
    if (rnd() < 0.35) putPair(out, scuff, rr(0.008, 0.014), { gain: rr(0.1, 0.2), common: 0.5 }); // (the toe after the heel)
    put(out, burst(0.02, rr(650, 1100), 0.5, 0.0005, rr(0.006, 0.012), 'pink'), 0.0005, { gain: rr(0.15, 0.28), pan: rr(-0.1, 0.1) }); // (the sole slapping flat, above the box: 650-1100 Hz)
    put(out, nrm(svf(svf(modes(contact({ ms: rr(0.12, 0.3), hard: 0.9, rough: 0.35 }), MAT.stone(rr(0.25, 0.4), 0.2), 0.02), { type: 'hp', f: 900, q: 0.6 }), { type: 'lp', f: rr(2200, 3400), q: 0.6 })), 0, { gain: rr(0.08, 0.2) });
    return finish(out, -6); });
  // ── round 2: the turns, the stop ──
  // vee_rushCarve: her boots carving concrete under lateral load (audio.js RB holds it on a loop for the turns' carve and the stop's skid,
  // its band, speed and level driven live): tread tearing across aggregate (stone micro-strikes, ~170 a second, each its own), a wandering
  // mid grit (750-2200 Hz) pushed into a soft clip, hard chips, the slab's low groan (220-340 Hz, broad); each ear its own; 1.6 s, seamless
  D.def('vee_rushCarve', () => { const sec = 1.6, xf = 0.25, all = sec + xf, c = canvas(all);
    putPair(c, () => nrm(grains(all, Math.round(170 * all), () => modes(contact({ ms: rr(0.06, 0.18), hard: 0.9, rough: 0.5 }), MAT.stone(rr(0.5, 0.9), 0.3), 0.02).map((v) => v * rr(0.1, 1)), { decay: 0 })), 0, { gain: 0.5, common: 0.3 });
    putPair(c, () => { const w = wander(all, 7), x = svf(noise(all), { type: 'bp', f: (t) => 1300 * Math.pow(2, 0.7 * w[Math.min(w.length - 1, Math.round(t * D.SR))]), q: 1.2 }); for (let i = 0; i < x.length; i++) x[i] *= 0.55 + 0.45 * Math.abs(w[i]); return nrm(sat(nrm(x), 1.6)); }, 0, { gain: 0.45, common: 0.3 });
    putPair(c, () => nrm(grains(all, Math.round(40 * all), () => pebble(rr(0.3, 1), rr(0.03, 0.07)), { decay: 0 })), 0, { gain: 0.3, common: 0 });
    putPair(c, () => { const x = svf(noise(all, 'brown'), { type: 'bp', f: rr(220, 340), q: 0.7 }), w = wander(all, 4); for (let i = 0; i < x.length; i++) x[i] *= 0.7 + 0.3 * w[i]; return nrm(x); }, 0, { gain: 0.25, common: 0.5 });
    const n = D.N(sec), m = D.N(xf), out = canvas(sec); for (const ch of ['L', 'R']) { const s = c[ch], o = out[ch]; for (let i = 0; i < n; i++) o[i] = s[i]; for (let i = 0; i < m; i++) { const u = i / m; o[i] = s[i] * Math.sin(u * Math.PI / 2) + s[n + i] * Math.cos(u * Math.PI / 2); } }
    return finish(out, -6); });
  // vee_rushBite: a turn's entry or a slalom's reversal: the boot's edge biting the slab (a short hard dig into stone, a burst of coarse grit
  // 1.5-4 kHz and its body round 300-900 Hz, a scrape of air falling 2.6 kHz to 900 Hz, a tight sub thump 85 to 45 Hz), 90-140 ms; six takes
  D.def('vee_rushBite', () => { const out = canvas(0.18);
    put(out, nrm(modes(contact({ ms: rr(0.2, 0.4), hard: 0.9, rough: 0.55 }), MAT.stone(rr(0.85, 1.15), 0.25), 0.05)), 0, { gain: 0.35, pan: rr(-0.1, 0.1) });
    putPair(out, () => { const L = rr(0.05, 0.08), y = nrm(grains(L, Math.round(rr(18, 30)), () => pebble(rr(0.3, 1), rr(0.04, 0.09)), { decay: 3 })), n = shape(noise(L), ad(L, 0.001, L * 0.5)); for (let i = 0; i < y.length; i++) y[i] += n[i] * 0.5; return nrm(sat(nrm(svf(y, { type: 'bp', f: rr(1500, 4000), q: 0.45 })), 1.6)); }, 0.001, { gain: 0.4, common: 0.35 });
    putPair(out, () => burst(rr(0.07, 0.11), (t) => 900 + 1700 * Math.exp(-t / 0.03), 0.8, 0.002, 0.05, 'pink'), 0, { gain: 0.22, common: 0.3 });
    put(out, drop(0.12, rr(82, 90), rr(44, 48), 0.01, 0.022, 1.5), 0.001, { gain: 0.45 });
    putPair(out, () => { const L = rr(0.07, 0.1); return nrm(sat(nrm(svf(shape(grains(L, Math.round(rr(14, 22)), () => pebble(rr(0.5, 1), rr(0.08, 0.16)), { decay: 2.2 }), ad(L, 0.002, L * 0.6)), { type: 'bp', f: rr(450, 650), q: 0.5 })), 1.5)); }, 0.002, { gain: 0.8, common: 0.45 }); // (round 3: the grit's body, ~300-900 Hz)
    putPair(out, () => { const f0 = rr(480, 640); return burst(rr(0.06, 0.09), (t) => f0 * (1 - 1.5 * t), 0.7, 0.002, 0.035, 'pink'); }, 0.001, { gain: 0.5, common: 0.5 });
    return finish(room(out, { amt: 0.03, tail: 0.08 }), -6); });
  // vee_rushPlant: the hard stop: both heels slammed into the slab (two digs 15-22 ms apart), a dense concrete crunch (~600-3200 Hz, ~70 ms),
  // the weight dumped into the ground (125 to 38 Hz in ~110 ms, clipped, roughened by its air), the dome's slap: the break's bookend
  D.def('vee_rushPlant', () => { const out = canvas(0.7);
    for (const [t, p, g] of [[0, -0.2, 1], [rr(0.015, 0.022), 0.2, 0.8]]) put(out, nrm(modes(contact({ ms: rr(0.4, 0.7), hard: 0.85, rough: 0.5 }), MAT.stone(rr(0.9, 1.2), 0.3), 0.1)), t, { gain: 0.35 * g, pan: p });
    const cr = nrm(sat(nrm(svf(grains(0.07, 34, () => pebble(rr(0.3, 1), rr(0.05, 0.14)), { decay: 2.5 }), { type: 'bp', f: rr(1100, 1700), q: 0.45 })), 1.8));
    putPair(out, () => nrm(sat(nrm(svf(grains(0.07, 34, () => pebble(rr(0.3, 1), rr(0.05, 0.14)), { decay: 2.5 }), { type: 'bp', f: rr(1100, 1700), q: 0.45 })), 1.8)), 0.001, { gain: 0.4, common: 0.35 });
    put(out, drop(0.5, rr(120, 130), rr(36, 40), 0.03, 0.1, 2.0), 0.002, { gain: 0.85 });
    put(out, nrm(shape(rumble(0.1, { density: 350, lo: 60, hi: 150, flutter: 22 }), ad(0.1, 0.003, 0.06))), 0.002, { gain: 0.3 });
    slap(out, cr, 0, 0.12);
    return finish(out, -6); });
  // vee_rushVent: the rush running out with no brake (rushLost, in place of the falling triangle): the suit's held pressure let go, a low
  // sigh of air (brown noise, its band closing 300 to 90 Hz over ~0.28 s), the plates easing (a few soft cloth crinkles), quiet
  D.def('vee_rushVent', () => { const out = canvas(0.45);
    putPair(out, () => nrm(shape(svf(noise(0.4, 'brown'), { type: 'lp', f: (t) => 90 + 160 * Math.exp(-t / 0.12), q: 0.5 }), ad(0.4, 0.03, 0.22))), 0, { gain: 0.6, common: 0.5 });
    putPair(out, () => nrm(shape(svf(noise(0.35, 'pink'), { type: 'bp', f: (t) => 500 + 700 * Math.exp(-t / 0.1), q: 0.45 }), ad(0.35, 0.02, 0.16))), 0, { gain: 0.26, common: 0.4 });
    putPair(out, () => nrm(grains(0.2, 7, () => crinkle(rr(0.3, 0.8), 900, 3000), { decay: 2 })), 0.02, { gain: 0.12, common: 0.3 });
    return finish(out, -6); });
});
