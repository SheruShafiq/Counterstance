// ─── Counterstance · the deep kit's first four sounds, take A (CS-228; dev/sound/booth.html; take B is Fable's, deep-b.js) ────────
// The four everyday sounds the user hears most (QUESTIONS 153, answered 2026-10-09: "Yes please, a, rebuild it"): a sword through air,
// a blade into a body, a heavy landing, an enemy dying. Each is what the moment is physically made of, layer by layer, every layer
// changing over time and each take its own: no layer is a clean tone, nothing slides in pitch, weight lives in bodies and air.
'use strict';

(() => {
  const D = Deep, { rr, put, canvas, finish, room, grains, crinkle, wet, pebble, strike, modes, contact, MAT, svf, noise, shape, ad, sat, wander, aeolian, clamp } = D;
  // a layer whose pan moves (a blade crossing in front of you)
  const sweep = (out, x, at, gain, p0, p1, steps = 6) => { const n = x.length, seg = Math.ceil(n / steps);
    for (let s = 0; s < steps; s++) { const part = x.subarray(s * seg, Math.min(n, (s + 1) * seg + 64)).slice(); for (let i = Math.max(0, part.length - 64); i < part.length; i++) part[i] *= (part.length - i) / 64;
      if (s > 0) for (let i = 0; i < Math.min(64, part.length); i++) part[i] *= i / 64; put(out, part, at + s * seg / D.SR, { gain, pan: p0 + (p1 - p0) * (s + 0.5) / steps }); } };
  // filtered noise with an envelope: the shortest way to a band of air, a scuff, a puff
  const band = (sec, { color = 'white', type = 'bp', f = 1000, q = 1, a = 0.002, d = sec } = {}) => shape(svf(noise(sec, color), { type, f, q }), ad(sec, a, d));
  // a flap of cloth: a low band fluttering (the coat, the sleeve), `rate` flaps a second
  const flap = (sec, rate = 30, f = 320) => { const x = band(sec, { color: 'pink', f, q: 1.4, a: sec * 0.25, d: sec * 0.8 }), w = wander(sec, rate); for (let i = 0; i < x.length; i++) x[i] *= 0.6 + 0.6 * Math.abs(w[i]); return x; };

  // ── a sword through air. The blade's air along its length (pitch from each strip's speed, physics), the sleeve and coat fluttering
  // with the speed, the weight shifting first (a foot, the cloth pulled), a tick from the guard as the grip tightens. Five cuts: each its
  // own speed curve, length and direction across you
  const CUT = [{ dur: 0.21, vmax: 30, p: [-0.55, 0.5], skew: 0.65 }, { dur: 0.23, vmax: 28, p: [0.55, -0.45], skew: 0.75 }, { dur: 0.15, vmax: 34, p: [-0.1, 0.25], skew: 0.5 },
    { dur: 0.29, vmax: 26, p: [-0.25, 0.3], skew: 0.95 }, { dur: 0.25, vmax: 31, p: [0.35, -0.35], skew: 0.6 }];
  D.def('a_swing', ({ power = 1, cut = 0 } = {}) => {
    const C = CUT[cut % 5], k = clamp(power, 0.5, 2), dur = C.dur * rr(0.93, 1.07) * (1 + 0.08 * (k - 1)), out = canvas(dur + 0.5), lead = 0.025;
    const V = (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, C.skew)), 1.5);
    const air = aeolian({ dur, vmax: C.vmax * rr(0.94, 1.06) * (0.85 + 0.15 * k), strips: 7, v: V, pass: rr(0.45, 0.6), low: 0.12 + 0.08 * k }); sweep(out, air, lead, 0.9, C.p[0], C.p[1]);
    // the tip alone, a little apart: the edge's own thin line across the sweep
    const tip = aeolian({ dur, vmax: C.vmax * 1.05, strips: 2, thick: 0.004, v: V }); sweep(out, tip, lead + 0.003, 0.25, C.p[0] * 1.2, C.p[1] * 1.2);
    // the sleeve and coat: crinkles thickest where the arm is fastest, a low flutter under them
    const cl = grains(dur, Math.round(26 * k), () => crinkle(0.5, 1800, 6000), { decay: 0 }); for (let i = 0; i < cl.length; i++) cl[i] *= V(clamp(i / D.SR / dur, 0, 1)); put(out, cl, lead, { gain: 0.35, pan: (C.p[0] + C.p[1]) * 0.3, width: 1 });
    put(out, flap(dur * 1.2, rr(22, 34), rr(240, 380)), lead - 0.01, { gain: 0.22 * k, pan: 0, width: 1 });
    // the weight going first: the foot turning on stone, the cloth pulled tight, the guard's tick under the grip
    put(out, band(0.05, { f: rr(1200, 2200), q: 1.1, a: 0.008, d: 0.04 }), 0, { gain: 0.06 * k, pan: rr(-0.2, 0.2) });
    put(out, grains(0.03, 6, () => crinkle(0.5, 1500, 4500)), 0.004, { gain: 0.2 });
    put(out, strike('trinket', { ms: 0.12, hard: 0.9, sec: 0.12, args: [rr(3400, 4200), 0.25] }), 0.006, { gain: 0.07, pan: rr(-0.1, 0.1) });
    room(out, { amt: 0.12, tail: 0.3 }); return finish(out, -6);
  });

  // ── a blade into a body. Within a millisecond: the edge meeting cloth and skin (a dull steel tick, the blade held and buried), a dry
  // crack of the impact; then the cloth parting (threads breaking, a rip), the flesh (a wet band opening, small wet pops), the body taking
  // it (a damped cavity, saturated so a phone hears the weight); bone at high power; a buckle on some; drops landing after on the bigger ones
  D.def('a_hit', ({ power = 1 } = {}) => {
    const k = clamp(power, 0.5, 2.5), out = canvas(0.9), pan = rr(-0.12, 0.12);
    put(out, strike('blade', { ms: 0.22, hard: 0.85, rough: 0.3, sec: 0.25, args: [rr(470, 600), 0.045] }), 0, { gain: 0.35, pan });
    put(out, sat(band(0.012, { type: 'hp', f: 1600, a: 0.0003, d: 0.006 }), 3), 0, { gain: 0.55 * (0.8 + 0.2 * k), pan });
    // the cloth: a dense run of threads breaking, and the rip's band moving up as it opens
    put(out, grains(0.05, Math.round(rr(70, 110)), () => crinkle(0.6, 2200, 7500), { decay: 1.8 }), 0.0015, { gain: 0.5, pan, width: 1 });
    { const d = rr(0.035, 0.055), x = shape(svf(noise(d + 0.01), { type: 'bp', f: (t) => rr(2300, 2700) * (1 + 1.2 * t / d), q: 2.2 }), ad(d + 0.01, 0.002, d)), w = wander(d + 0.01, 280); for (let i = 0; i < x.length; i++) x[i] *= 0.5 + Math.abs(w[i]); put(out, x, 0.002, { gain: 0.35, pan }); }
    // the flesh: two formants opening (a slice is a band of noise that changes shape), and the wet pops riding it
    { const d = rr(0.07, 0.11) * (0.85 + 0.15 * k), f1 = rr(700, 950), f2 = rr(1500, 2100), n = noise(d + 0.02), a = svf(n, { type: 'bp', f: (t) => f1 * (1 + 0.8 * t / d), q: 2.5 }), b = svf(n, { type: 'bp', f: (t) => f2 * (1 + 0.5 * t / d), q: 3 }), e = ad(d + 0.02, 0.003, d);
      const x = new Float32Array(a.length); for (let i = 0; i < x.length; i++) x[i] = (a[i] + 0.6 * b[i]) * e[i]; put(out, x, 0.003, { gain: 0.6, pan }); }
    put(out, grains(0.12, Math.round(rr(7, 13) * (0.7 + 0.3 * k)), () => wet(0.5, 450, 1700), { decay: 2.5 }), 0.004, { gain: 0.35, pan, width: 1 });
    // the body taking the blow: a damped cavity struck softly, and a short brown push of air, both driven so the low-mids carry it
    put(out, sat(strike('body', { ms: rr(5, 8), hard: 0.25, rough: 0.05, sec: 0.35, args: [rr(0.85, 1.15)] }), 2.2), 0.001, { gain: 3.2 * (0.7 + 0.3 * k), pan });
    put(out, sat(band(0.12, { color: 'brown', type: 'lp', f: rr(300, 420), a: 0.002, d: 0.09 }), 1.8), 0.001, { gain: 0.8 * k, pan });
    if (k > 1.3) put(out, strike('bone', { ms: 0.35, hard: 0.9, rough: 0.4, sec: 0.12, args: [0.9] }), rr(0.007, 0.014), { gain: 1.2 * (k - 1.1), pan });
    if (rr(0, 1) < 0.4) put(out, strike('trinket', { ms: 0.2, hard: 0.8, sec: 0.25, args: [rr(2200, 3200), 0.5] }), rr(0.01, 0.03), { gain: 0.2, pan: pan + rr(-0.2, 0.2) });
    if (k > 1) put(out, grains(0.3, Math.round(3 + 3 * k), () => wet(0.3, 900, 2600), { decay: 0.5 }), rr(0.12, 0.18), { gain: 0.18, pan, width: 1 });
    room(out, { amt: 0.16, tail: 0.35 }); return finish(out, -6);
  });

  // ── a hard landing on the roof. Two feet, each heel then toe, a few hundredths apart; the grit under the soles crushed and the slide of
  // the scuff; the knees taking the weight (the body's cavity, the roof's own low answer); the scabbard knocking the hip, a buckle; the
  // coat settling; dust; pebbles skittering away. `v`: the fall speed (8 a hop, 30 a long drop)
  D.def('a_land', ({ v = 18 } = {}) => {
    const k = clamp((v - 8) / 24, 0, 1), out = canvas(1.3), feet = [[0, -0.15, 1], [rr(0.012, 0.035), 0.15, rr(0.65, 0.85)]];
    for (const [t, p, g] of feet) for (const [dt, hard, gg] of [[0, 0.5, 1], [rr(0.006, 0.011), 0.35, 0.6]]) {
      const exc = contact({ ms: 2.6 - 1.2 * k, hard, rough: 0.25 }); put(out, modes(exc, MAT.stone(rr(1.0, 1.4), 0.8), 0.25), t + dt, { gain: 2.4 * g * gg * (0.5 + 0.5 * k), pan: p });
      put(out, modes(contact({ ms: 4, hard: 0.2 }), MAT.body(1.4, 0.6), 0.2), t + dt, { gain: 0.5 * g * gg * (0.4 + 0.6 * k), pan: p }); }
    put(out, grains(0.14, Math.round(24 + 50 * k), () => pebble(0.7), { decay: 4 }), 0.001, { gain: 0.7, pan: 0, width: 1 });
    if (k > 0.2) put(out, shape(svf(noise(0.08), { type: 'bp', f: (t) => 1300 + 9000 * t, q: 1.2 }), ad(0.08, 0.01, 0.06)), 0.015, { gain: 0.12 * k, pan: rr(-0.2, 0.2) });
    // the weight: the knees bend into it, the body's cavity driven, and the roof's slab answering low (no sine: a big damped stone)
    put(out, sat(strike('body', { ms: 10 - 3 * k, hard: 0.2, sec: 0.4, args: [1.2] }), 2.6), 0.02, { gain: 2.2 * (0.3 + 0.7 * k) });
    put(out, sat(modes(contact({ ms: 9, hard: 0.2 }), MAT.stone(3.6, 2.2), 0.5), 2.4), 0.004, { gain: 1.3 * k });
    put(out, sat(band(0.2, { color: 'brown', type: 'lp', f: 260, a: 0.004, d: 0.14 }), 2.4), 0.002, { gain: 0.4 * k });
    // the kit on the body: the scabbard's knock (wood), a buckle or two, the coat
    put(out, strike('wood', { ms: 1.5, hard: 0.5, sec: 0.2, args: [rr(1.6, 2.2), 0.6] }), rr(0.03, 0.05), { gain: 0.4 * (0.4 + 0.6 * k), pan: 0.25 });
    for (let i = 0, n = 1 + Math.round(2 * k); i < n; i++) put(out, strike('trinket', { ms: 0.2, hard: 0.8, sec: 0.25, args: [rr(2400, 3600), 0.5] }), rr(0.03, 0.16), { gain: 0.12, pan: rr(-0.4, 0.4) });
    put(out, grains(0.3, Math.round(30 + 30 * k), () => crinkle(0.5, 1200, 5000), { decay: 3 }), 0.01, { gain: 0.25, width: 1 });
    put(out, flap(0.22, rr(18, 26), rr(200, 320)), 0.02, { gain: 0.3 * k, width: 1 });
    // dust lifting, and the pebbles thrown skittering off on both sides
    put(out, band(0.6, { color: 'pink', type: 'hp', f: 700, a: 0.03, d: 0.45 }), 0.02, { gain: 0.05 + 0.06 * k, width: 1 });
    for (const p of [-0.6, 0.6]) put(out, grains(0.8, Math.round(4 + 16 * k), () => pebble(0.6, 0.18), { decay: 2.2 }), 0.03, { gain: 0.28, pan: p });
    room(out, { amt: 0.22, tail: 0.45 }); return finish(out, -6);
  });

  // ── an enemy dying. The cloth slumping, the knees meeting the roof (one, then the other), their sword let go: it strikes the stone and
  // bounces, each bounce quicker and quieter, the same blade ringing on until it settles and the stone damps it; the body coming down
  // after (the biggest, softest blow), an arm after it; dust, a last pebble, the cloth settling
  D.def('a_death', () => {
    const out = canvas(2.4);
    put(out, grains(0.18, 30, () => crinkle(0.5, 1200, 4500), { decay: 1 }), 0, { gain: 0.25, width: 1 });
    put(out, flap(0.25, rr(14, 20), rr(180, 300)), 0, { gain: 0.25, width: 1 });
    const t1 = rr(0.13, 0.2);
    for (const [dt, p] of [[0, -0.1], [rr(0.05, 0.11), 0.12]]) { put(out, sat(svf(strike('body', { ms: 3.5, hard: 0.3, sec: 0.3, args: [0.6, 0.4] }), { type: 'hp', f: 150 }), 3), t1 + dt, { gain: 1.6, pan: p });
      put(out, modes(contact({ ms: 3, hard: 0.35, rough: 0.2 }), MAT.stone(1.3, 0.7), 0.2), t1 + dt, { gain: 1.0, pan: p }); put(out, grains(0.06, 10, () => pebble(0.5)), t1 + dt, { gain: 0.3, pan: p }); }
    // the sword: one blade, struck again at every bounce (its ring carries across them), then the stone damps it where it lies
    { const bank = MAT.blade(rr(480, 620), 0.8), t = t1 + rr(0.04, 0.12), exc = new Float32Array(D.N(1.2)); let at = 0, gap = rr(0.15, 0.22), g = 1;
      for (let i = 0; i < 6; i++) { const c = contact({ ms: rr(0.12, 0.2), hard: 0.9, rough: 0.35 }), o = D.N(at); for (let j = 0; j < c.length && o + j < exc.length; j++) exc[o + j] += c[j] * g;
        put(out, modes(contact({ ms: 0.3, hard: 0.8, rough: 0.3 }), MAT.stone(0.8, 0.5), 0.1), t + at, { gain: 0.7 * g, pan: 0.35 }); at += gap; gap *= rr(0.52, 0.66); g *= rr(0.45, 0.6); }
      for (let i = 0; i < 7; i++) { const o = D.N(at + i * rr(0.006, 0.012)), c = contact({ ms: 0.1, hard: 0.9 }); for (let j = 0; j < c.length && o + j < exc.length; j++) exc[o + j] += c[j] * 0.04; }
      const ring = modes(exc, bank, 1.6), lay = D.N(at + 0.04); for (let i = lay; i < ring.length; i++) ring[i] *= Math.exp(-(i - lay) / D.SR / 0.07);
      put(out, ring, t, { gain: 0.07, pan: 0.35, width: 1 }); }
    // the body: the torso coming down on the roof, the slab answering, the air pushed out of the coat; an arm after
    const t2 = t1 + rr(0.3, 0.42);
    put(out, sat(svf(strike('body', { ms: 5, hard: 0.25, sec: 0.5, args: [0.75, 0.4] }), { type: 'hp', f: 120 }), 3), t2, { gain: 2.2, pan: -0.05 }); // (a fall is the coat and the chest, 120-800 Hz: the soft long contact alone left only the lowest modes, a "poom")
    put(out, sat(band(0.14, { color: 'pink', f: rr(260, 420), q: 1.3, a: 0.003, d: 0.1 }), 2), t2, { gain: 0.9 }); // (the thud a phone can play: the coat and the chest, 250-450 Hz)
    put(out, sat(modes(contact({ ms: 11, hard: 0.2 }), MAT.stone(2.4, 2), 0.5), 2.5), t2, { gain: 0.6 });
    put(out, sat(band(0.25, { color: 'pink', f: 380, q: 0.9, a: 0.006, d: 0.18 }), 1.5), t2, { gain: 0.5, width: 1 });
    put(out, flap(0.18, 22, 260), t2, { gain: 0.3, width: 1 });
    put(out, sat(svf(strike('body', { ms: 3, hard: 0.3, sec: 0.25, args: [0.6, 0.4] }), { type: 'hp', f: 150 }), 2), t2 + rr(0.09, 0.15), { gain: 1.1, pan: rr(-0.4, -0.2) });
    put(out, grains(0.5, 26, () => pebble(0.5, 0.16), { decay: 2.5 }), t2, { gain: 0.3, width: 1 });
    put(out, band(0.7, { color: 'pink', type: 'hp', f: 600, a: 0.04, d: 0.5 }), t2, { gain: 0.06, width: 1 });
    put(out, grains(0.6, 22, () => crinkle(0.4, 1200, 4000), { decay: 2 }), t2 + 0.05, { gain: 0.2, width: 1 });
    room(out, { amt: 0.25, tail: 0.5 }); return finish(out, -6);
  });
})();
