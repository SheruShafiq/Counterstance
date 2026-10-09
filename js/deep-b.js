// ─── Counterstance · deep recipes, take B (CS-228): the user compares this with take A and picks ───────────────────────────────
// The brief (the user, 2026-10-09): "everything sounds like poom, pim, pam, bim, bom ... rather than diverse, in depth multi layered
// sounds". The approach here: every sound is a short film of separate physical events, each its own layer with its own timing, so
// nothing is one tone with an envelope. Weight lives in saturated low-mid bodies (a phone keeps the harmonics), textures are
// hundreds of tiny events, and every take rolls its own timings and levels so repeats never machine-gun. Loads after deepkit.js.
'use strict';

Deep.recipe(function (Deep) {
  const D = Deep, { rr, rnd, gauss, N, clamp, canvas, put, noise, svf, onepole, sat, ad, shape, modes, contact, MAT, strike, grains, pebble, crinkle, wet, aeolian, room, finish } = D;

  // ── helpers the kit lacks (kept here: the kit is the other designer's) ──
  // a layer scaled to a known peak, so the mix below is a choice and not whatever the resonators happened to output
  const nrm = (x, pk = 1) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) { const g = pk / m; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; };
  // a mono layer placed with a pan that travels along its length (`pan(u)`, u 0..1): a blade crosses the stereo field, the kit's put can't
  function sweep(out, x, at, pan, gain = 1) { const o = Math.round(at * D.SR), n = out.L.length;
    for (let i = 0; i < x.length; i++) { const j = o + i; if (j < 0) continue; if (j >= n) break; const a = (pan(i / x.length) + 1) * Math.PI / 4; out.L[j] += x[i] * gain * Math.cos(a) * Math.SQRT2; out.R[j] += x[i] * gain * Math.sin(a) * Math.SQRT2; } return out; }
  // a band of noise with a fast rise and a fall (`f` a number or a function of time): cloth parting, a sole's slap, a robe hitting stone
  const burst = (sec, f, q, a, d, color = 'white') => nrm(shape(svf(noise(sec, color), { type: 'bp', f, q }), ad(sec, a, d, 0.6)));
  // weight: a body's cavity driven by a soft contact plus a short brown rumble, then saturated so the harmonics carry on a phone speaker.
  // Never a sine: the user's "poom" was exactly that
  // `mid` is a low-mid slap (150-450 Hz) under the same envelope: the part of weight a phone keeps (first measure: -12 dB lost without it)
  function thud(sec, { size = 1, ms = 6, hard = 0.25, drive = 3, damp = 1, sub = 0.5, subHz = 70, subD = 0.12, mid = 0.6 } = {}) {
    const body = nrm(modes(contact({ ms, hard, rough: 0.05 }), MAT.body(size, damp), sec)), low = nrm(shape(svf(noise(sec, 'brown'), { type: 'lp', f: subHz, q: 0.9 }), ad(sec, 0.0015, subD)));
    const slap = nrm(shape(svf(noise(sec, 'pink'), { type: 'bp', f: rr(170, 300), q: 0.55 }), ad(sec, 0.001, subD * 0.7)));
    for (let i = 0; i < body.length; i++) body[i] += low[i] * sub + slap[i] * mid; return nrm(sat(body, drive)); }
  // one loose roof tile chattering (a stone grain bigger and ringier than the kit's pebble)
  const tile = (k = 1) => nrm(modes(contact({ ms: rr(0.3, 0.8), hard: 0.7, rough: 0.2 }), MAT.stone(rr(0.4, 0.75), 0.6), 0.09), k * rr(0.3, 1));
  // a katana meeting stone: the edge's clack through the stone and the blade's own ring, damped more the flatter it lies (`lie` 0..1)
  function bladeOnStone(sec, f0, lie, hard = 0.9) { const exc = contact({ ms: 0.25 + 0.3 * lie, hard, rough: 0.3 });
    const ring = nrm(modes(exc, MAT.blade(f0, 0.22 - 0.14 * lie), sec)), clack = nrm(modes(exc, MAT.stone(0.9, 0.6), Math.min(sec, 0.18)));
    for (let i = 0; i < clack.length; i++) ring[i] = ring[i] * 0.4 + clack[i]; return nrm(ring); }

  // ── b_swing: Vee's katana through air. Five cuts, each its own speed curve, length, pass point and travel across the stereo field ──
  // The blade is the kit's vortex-shedding air; on top the edge's thin strip hisses higher (it is thinner, so sheds faster), the sleeve
  // and hakama crinkle at the blade's speed, and the hips push a low whump at the start: the body moves before the blade does
  const CUTS = [
    { dur: 0.26, V: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.6), pass: 0.5, pan: (u) => -0.8 + 1.6 * u, thick: 0.007, snap: 0 },            // horizontal slash, left to right
    { dur: 0.22, V: (u) => (u < 0.72 ? Math.pow(u / 0.72, 1.4) : Math.pow(1 - (u - 0.72) / 0.28, 0.5)), pass: 0.72, pan: (u) => -0.15 + 0.25 * u, thick: 0.007, snap: 1 },  // overhead cut: accelerates, stops hard
    { dur: 0.24, V: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.45)), 1.3), pass: 0.3, pan: (u) => 0.7 - 1.2 * u, thick: 0.007, snap: 0 },             // rising cut: early peak, slows as it climbs
    { dur: 0.17, V: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9)), 3.2), pass: 0.6, pan: (u) => 0.05 * Math.sin(u * 6), thick: 0.0035, strips: 3, snap: 0 },  // thrust: point first, thin and brief
    { dur: 0.34, V: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9)), 1.15), pass: 0.55, pan: (u) => Math.sin(u * Math.PI * 1.5) * 0.9, thick: 0.0075, snap: 0 },  // wide spinning sweep, around and back
  ];
  D.def('b_swing', ({ power = 1, cut = 0 } = {}) => {
    const p = clamp(power, 0.5, 2), c = CUTS[((cut | 0) % 5 + 5) % 5], dur = c.dur * (1 + 0.1 * (p - 1)) * rr(0.96, 1.04), vmax = 26 * Math.pow(p, 0.55) * rr(0.93, 1.07), sec = dur + 0.08, out = canvas(sec + 0.06);
    // the blade: body of the swing, and the edge: the same physics on a strip ten times thinner, high-passed so only its hiss is added
    const blade = nrm(aeolian({ dur, vmax, thick: c.thick, strips: c.strips || 6, v: c.V, pass: c.pass }));
    const edge = nrm(svf(aeolian({ dur, vmax, thick: c.thick * 0.14, strips: 2, v: c.V, pass: c.pass }), { type: 'hp', f: 3200, q: 0.6 }));
    sweep(out, blade, 0, c.pan, 1); sweep(out, edge, 0, c.pan, c.thick < 0.005 ? 0.42 : 0.24);
    // the wake: broadband turbulence behind the blade, wide and dark, following its speed (the shedding bands alone read as tones)
    const wake = noise(sec, 'pink'); for (let i = 0; i < wake.length; i++) wake[i] *= Math.pow(c.V(clamp(i / D.SR / dur, 0, 1)), 2.2);
    sweep(out, nrm(svf(wake, { type: 'lp', f: (t) => 500 + 2600 * c.V(clamp(t / dur, 0, 1)), q: 0.5 })), 0, c.pan, 0.55);
    // the hips' push a few ms before the blade moves, dark and saturated: the weight of the person swinging, scaled by power
    put(out, thud(0.16, { size: 1.3, ms: 9, hard: 0.15, drive: 3, sub: 0.6, subHz: 85, subD: 0.07 }), 0, { gain: 0.26 * Math.pow(p, 1.3), width: 0.6 });
    // the sleeve and hakama: crinkles at the blade's speed, travelling with it; the overhead cut's sleeve snaps when the blade stops
    const V = c.V, cloth = grains(sec, Math.round(16 + 12 * p), (i, u) => crinkle(Math.pow(V(clamp(u * sec / dur, 0, 1)), 1.5), 1100, 5200), { decay: 0 });
    sweep(out, nrm(cloth), 0, (u) => c.pan(u) * 0.6, 0.22);
    if (c.snap) put(out, burst(0.05, rr(1800, 3200), 1.4, 0.0005, 0.02), dur * 0.72, { gain: 0.22, pan: c.pan(0.72) * 0.5 });
    // the step into the cut: a little grit under the lead foot, off to one side
    put(out, nrm(grains(0.07, 7, () => pebble(0.7, 0.1), { decay: 4 })), rr(0, 0.01), { gain: 0.1, pan: rr(-0.4, 0.4) });
    return finish(room(out, { amt: 0.07, tail: 0.2 }), -6);
  });

  // ── b_hit: the blade landing in a body in clothes and light gear. The most frequent impact: punch in the first sample, done in 0.6 s ──
  // Order of events, as the blade goes in: the edge's tick, cloth and leather parting, flesh, the chest's weight (saturated), bone at
  // high power, the held blade's damped answer, a buckle jolting, the blade's follow-through air. Each take shifts its timings
  D.def('b_hit', ({ power = 1 } = {}) => {
    const p = clamp(power, 0.5, 2.5), out = canvas(0.72), j = () => rr(0, 0.0025);
    // the edge arrives: a hard sub-ms contact plus a 3 ms high tick, the first thing the ear gets
    put(out, nrm(contact({ ms: 0.3, hard: 0.95, rough: 0.5, sec: 0.01 })), 0, { gain: 0.55 });
    put(out, burst(0.012, rr(6500, 11000), 0.9, 0.0002, 0.003), 0, { gain: 0.4 });
    // cloth and leather parting: a descending band (bright at the surface, dull inside), and a lacquered-leather knock from the gear
    put(out, burst(0.07, (t) => 600 + 3000 * Math.exp(-t * 45), 1.3, 0.0004, 0.035), j(), { gain: 0.6, width: 0.4 });
    put(out, nrm(strike('wood', { ms: 0.7, hard: 0.7, rough: 0.2, sec: 0.12, args: [0.55, 0.5] })), j(), { gain: rr(0.12, 0.3), pan: rr(-0.3, 0.3) });
    // flesh: a few wet pops in the first 60 ms, low and short (weight, not gore)
    put(out, nrm(grains(0.12, Math.round(8 + 5 * p), (i, u) => wet(1 - u * 0.6, 320, 1300), { decay: 5 })), 0.001 + j(), { gain: 0.42, width: 0.5 });
    // the chest's weight: the layer that carries the hit; deeper, longer and more saturated with power
    // (a small `size`: the chest's modes then sit at 100-400 Hz, where a phone still has them; the sub below is only a fraction)
    put(out, thud(0.5, { size: 0.55 + 0.15 * p, ms: 4 + 2 * p, hard: 0.35, drive: 2.5 + p, damp: 1.8, sub: 0.14 + 0.1 * p, subHz: 64, subD: 0.07 + 0.045 * p, mid: 0.9 }), 0, { gain: 0.85 * Math.pow(p, 0.5), width: 0.3 });
    // the slap: a thick thing hitting a torso is mostly this, a short saturated band around 300-700 Hz
    put(out, nrm(sat(burst(0.1, rr(320, 700), 0.8, 0.0005, 0.045, 'pink'), 3)), 0.0005, { gain: 0.7, width: 0.3 });
    // bone: only past medium power, a dry crack a few ms in (the blade reaches it after the flesh)
    if (p > 1.2) put(out, nrm(strike('bone', { ms: 0.3, hard: 0.9, rough: 0.3, sec: 0.08 })), 0.003 + j(), { gain: Math.min(0.6, (p - 1.2) * 0.5), pan: rr(-0.2, 0.2) });
    // the katana's own answer, held in a hand and buried: a short damped zing, quiet (a ring is a tone; this stays a flavour)
    put(out, nrm(modes(contact({ ms: 0.5, hard: 0.9, rough: 0.2 }), MAT.blade(rr(470, 580), 0.08), 0.3)), 0.002 + j(), { gain: 0.11, width: 0.8 });
    // a buckle or ring on the belt jolts, somewhere, a bit later
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.25, args: [rr(2200, 3600), 0.5] })), rr(0.006, 0.022), { gain: rr(0.05, 0.14), pan: rr(-0.6, 0.6) });
    // the blade carries on through and out: a short low whoosh after the contact
    put(out, nrm(aeolian({ dur: 0.13, vmax: 11 + 4 * p, thick: 0.007, strips: 4, v: (u) => Math.pow(1 - u, 1.4) })), 0.01, { gain: 0.22, pan: rr(-0.3, 0.3) });
    return finish(room(out, { amt: 0.17, tail: 0.4 }), -6);
  });

  // ── b_land: a hero landing hard on a stone roof. Two feet, then the body sinks: two beats, not one. The roof answers; grit skids ──
  D.def('b_land', ({ v = 18 } = {}) => {
    const s = clamp(v, 8, 32) / 18, out = canvas(1.05), feet = [[0, -0.3], [rr(0.008, 0.03), 0.3]];
    for (const [t, pan] of feet) { // each sole: a soft-ish contact into the slab (leather on stone), with the sole's slap on top
      put(out, nrm(modes(contact({ ms: 2.6 / Math.pow(s, 0.3), hard: 0.35, rough: 0.25 }), MAT.stone(1.05 + rr(-0.1, 0.1), 0.8), 0.35)), t, { gain: 0.7, pan: pan * rr(0.6, 1.2) });
      put(out, burst(0.03, rr(900, 2200), 1.5, 0.0003, 0.012), t, { gain: 0.35, pan }); }
    // the weight: a tall body's mass arriving a hair after the soles, saturated, deeper and longer the faster the fall
    put(out, thud(0.6, { size: 1.5, ms: 8, hard: 0.2, drive: 2 + s, sub: 0.38, subHz: 56, subD: 0.1 + 0.08 * s, mid: 0.8 }), 0.004, { gain: Math.pow(s, 1.2), width: 0.3 });
    // the roof: a big slab's low knock and the structure's short rumble underneath (highs die first: a onepole on the brown noise)
    put(out, nrm(modes(contact({ ms: 5, hard: 0.3, rough: 0.1 }), MAT.stone(3.2, 1.6), 0.5)), 0.006, { gain: 0.32 * s, width: 0.5 });
    put(out, nrm(sat(shape(onepole(noise(0.6, 'brown'), 220), ad(0.6, 0.002, 0.22 + 0.1 * s)), 2.5)), 0.008, { gain: 0.3 * s });
    // loose tiles chattering around the landing, wider and more of them with speed
    const tiles = Math.round(5 + 9 * s); for (let i = 0; i < tiles; i++) put(out, tile(1), rr(0.01, 0.04) + Math.pow(rnd(), 1.6) * 0.32, { gain: rr(0.08, 0.22), pan: rr(-0.9, 0.9) });
    // grit scattering from under the soles, and the sole skidding a few centimetres
    put(out, nrm(grains(0.35, Math.round(60 + 40 * s), () => pebble(rr(0.3, 1), rr(0.08, 0.16)), { decay: 6 })), 0.002, { gain: 0.3, width: 0.8 });
    put(out, burst(0.14, (t) => 2600 - 1100 * Math.min(1, t * 8), 0.8, 0.005, 0.07, 'pink'), rr(0.008, 0.02), { gain: 0.14, pan: rr(-0.4, 0.4) });
    // gear: the scabbard swings into the hip, a buckle and a ring on the belt answer
    put(out, nrm(strike('wood', { ms: 1.2, hard: 0.5, rough: 0.15, sec: 0.25, args: [1.1, 0.8] })), rr(0.05, 0.12), { gain: 0.22, pan: rr(-0.5, 0) });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.3, args: [rr(2400, 3400), 0.7] })), rr(0.03, 0.09), { gain: 0.11, pan: rr(0, 0.6) });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.25, args: [rr(3000, 4200), 0.5] })), rr(0.12, 0.2), { gain: 0.06, pan: rr(-0.6, 0.6) });
    // clothes settling through the crouch
    put(out, nrm(grains(0.5, 26, () => crinkle(1, 900, 4000), { decay: 2 })), 0.02, { gain: 0.2, width: 0.6 });
    // the crouch: the knees absorb the rest, a second softer low push
    put(out, thud(0.3, { size: 1.6, ms: 14, hard: 0.1, drive: 2, sub: 0.5, subHz: 60, subD: 0.09 }), rr(0.09, 0.16), { gain: 0.38 * s, width: 0.3 });
    return finish(room(out, { amt: 0.22, size: 1.1, tail: 0.5 }), -6);
  });

  // ── b_death: after the killing cut. Knees, then the body, then the katana hits stone and bounces to rest, then the cloth settles ──
  // Heard on the world bus, often far: the top is gently rolled off and the room is a touch bigger than on the player's own sounds
  D.def('b_death', () => {
    const out = canvas(2.0), tF = rr(0.28, 0.42), tS = tF + rr(0.05, 0.22), f0 = rr(440, 600), panK = rr(-0.5, 0.5);
    // the knees: two soft knocks into the slab, close together, the torso's weight behind them, cloth and a buckle
    for (const [t, pan] of [[0, -0.2], [rr(0.015, 0.04), 0.2]]) put(out, nrm(modes(contact({ ms: 5, hard: 0.2, rough: 0.1 }), MAT.stone(1.2, 0.9), 0.3)), t, { gain: 0.5, pan });
    put(out, thud(0.4, { size: 1.3, ms: 9, hard: 0.15, drive: 2.5, sub: 0.45, subHz: 70, subD: 0.08 }), 0.004, { gain: 0.6, width: 0.3 });
    put(out, nrm(grains(0.3, 14, () => crinkle(1, 800, 3800), { decay: 3 })), 0.01, { gain: 0.15, width: 0.5 });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.25, args: [rr(2400, 3600), 0.6] })), rr(0.02, 0.06), { gain: 0.08, pan: rr(-0.5, 0.5) });
    // the body falls: the heaviest beat, the roof's slab answering, the robe slapping the stone, grit, the scabbard knocking, gear
    put(out, thud(0.7, { size: 1.3, ms: 12, hard: 0.1, drive: 3, sub: 0.4, subHz: 50, subD: 0.16, mid: 1 }), tF, { gain: 1, width: 0.3 });
    put(out, nrm(modes(contact({ ms: 6, hard: 0.25, rough: 0.1 }), MAT.stone(3.2, 1.6), 0.5)), tF + 0.003, { gain: 0.35, width: 0.5 });
    put(out, burst(0.12, 300, 0.7, 0.004, 0.08, 'pink'), tF + 0.002, { gain: 0.3, width: 0.5 });
    put(out, nrm(grains(0.3, 50, () => pebble(rr(0.3, 1), rr(0.09, 0.18)), { decay: 5 })), tF, { gain: 0.2, width: 0.8 });
    put(out, nrm(strike('wood', { ms: 1.4, hard: 0.5, rough: 0.15, sec: 0.25, args: [1.1, 0.8] })), tF + rr(0.02, 0.06), { gain: 0.25, pan: rr(-0.4, 0.4) });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.3, args: [rr(2200, 3200), 0.7] })), tF + rr(0.01, 0.05), { gain: 0.1, pan: rr(-0.6, 0.6) });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.25, args: [rr(3000, 4400), 0.5] })), tF + rr(0.08, 0.16), { gain: 0.06, pan: rr(-0.6, 0.6) });
    // the katana: hits, bounces two or three times (each interval shorter, ballistically), skids a little across the field, then
    // rocks to rest in a skitter of tiny contacts; the ring is damped more each time it lies flatter
    let t = tS, gap = rr(0.14, 0.22); const bounces = 2 + (rnd() < 0.5 ? 1 : 0);
    for (let k = 0; k <= bounces; k++) { const lie = k / bounces, g = Math.pow(0.58, k);
      put(out, bladeOnStone(1.1 - 0.25 * k, f0, lie, 0.9 - 0.15 * lie), t, { gain: 0.3 * g, pan: panK + k * rr(-0.12, 0.12), width: 0.9 });
      put(out, nrm(grains(0.05, 4, () => pebble(0.6, 0.1), { decay: 5 })), t, { gain: 0.08 * g, pan: panK });
      t += gap; gap *= rr(0.52, 0.68); }
    put(out, nrm(grains(0.16, 9, () => nrm(modes(contact({ ms: 0.15, hard: 0.9, rough: 0.2 }), MAT.blade(f0, 0.07), 0.06), rr(0.3, 1)), { decay: 4 })), t, { gain: 0.1, pan: panK });
    // an arm or the head comes to rest later, soft; the cloth settles for a second
    put(out, thud(0.3, { size: 0.8, ms: 7, hard: 0.15, drive: 2, sub: 0.3, subHz: 90, subD: 0.05 }), tF + rr(0.45, 0.8), { gain: 0.2, pan: rr(-0.4, 0.4) });
    put(out, nrm(grains(1.0, 34, () => crinkle(1, 700, 3600), { decay: 2.5 })), tF + 0.02, { gain: 0.16, width: 0.6 });
    room(out, { amt: 0.3, size: 1.2, tail: 0.6 });
    const L = onepole(out.L, 8500), R = onepole(out.R, 8500); out.L.set(L); out.R.set(R); // distance: the top rolled off gently
    return finish(out, -6);
  });
});
