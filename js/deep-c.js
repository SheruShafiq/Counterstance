// ─── Counterstance · deep recipes, take C (CS-228): take B (Fable's, the user's favourite) with the four redesigns' lessons ───────
// The user, 2026-10-09, after the study (RESEARCH "Four sound redesigns"): "Yeah go for it". Measured against the redesigns, B's swing
// already sat with them (kept as it is: "THIS, this is the depth I was looking for"); its hits and deaths kept a clean tone at their
// core (the body's resonances, saturated: one tone 63-100% of the time, the redesigns 18-49%), everything was narrower than theirs
// (-8 to -22 dB side against mid, theirs -3 to -10), and a fight was blips over silence. So, here: the weight is noise (a boom and a
// field of low thumps, `Deep.boom`, `Deep.rumble`), landing 30-45 ms after the crack as the hit-stop ends; a fast textured dive under
// the biggest blows (`Deep.dive`), never a tone sliding; textures different in each ear (`Deep.putPair`); tails of air and the low field
// that outlast the blow, so a fight's sounds overlap. B's events, order and timings otherwise. Loads after deep-b.js.
'use strict';

(() => {
  const D = Deep, { rr, rnd, clamp, canvas, put, putPair, noise, svf, onepole, sat, ad, shape, modes, contact, MAT, strike, grains, pebble, crinkle, wet, aeolian, rumble, dive, boom, room, finish } = D;
  // B's helpers (its file keeps them private): a layer to a known peak, a band of noise with a fast rise, a loose tile, a blade on stone
  const nrm = (x, pk = 1) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) { const g = pk / m; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; };
  const burst = (sec, f, q, a, d, color = 'white') => nrm(shape(svf(noise(sec, color), { type: 'bp', f, q }), ad(sec, a, d, 0.6)));
  const tile = (k = 1) => nrm(modes(contact({ ms: rr(0.3, 0.8), hard: 0.7, rough: 0.2 }), MAT.stone(rr(0.4, 0.75), 0.6), 0.09), k * rr(0.3, 1));
  function bladeOnStone(sec, f0, lie, hard = 0.9) { const exc = contact({ ms: 0.25 + 0.3 * lie, hard, rough: 0.3 });
    const ring = nrm(modes(exc, MAT.blade(f0, 0.22 - 0.14 * lie), sec)), clack = nrm(modes(exc, MAT.stone(0.9, 0.6), Math.min(sec, 0.18)));
    for (let i = 0; i < clack.length; i++) ring[i] = ring[i] * 0.4 + clack[i]; return nrm(ring); }
  // the weight of a blow: the boom in the middle, the low field under it different in each ear, and under the biggest a dive
  function weight(out, at, { sec = 0.7, peak = 0.035, d = 0.18, lo = 140, hi = 320, field = 0.5, fieldD = 0.35, density = 50, dv = 0, gain = 1 } = {}) {
    putPair(out, () => boom(sec, { at: peak, d, lo, hi }), at, { gain, common: 0.45 }); // (a boom of its own in each ear: centred alone it held the hit near mono)
    const env = (t) => (t < peak ? Math.pow(t / peak, 1.5) : Math.exp(-(t - peak) / (fieldD / 3)));
    putPair(out, () => nrm(rumble(sec, { density, env })), at, { gain: gain * field, common: 0.1 });
    if (dv > 0) put(out, nrm(dive(sec, { t: 0.09, tail: fieldD })), at + peak * 0.3, { gain: gain * dv, width: 0.5 });
  }
  // what's left in the air after a blow: a breath of air and the low field thinning out, a different one in each ear
  function after(out, at, sec, gain = 1) {
    putPair(out, () => nrm(shape(svf(noise(sec, 'pink'), { type: 'bp', f: rr(450, 1100), q: 0.7 }), ad(sec, sec * 0.12, sec * 0.8))), at, { gain: gain * 0.35, common: 0.2 });
    putPair(out, () => nrm(rumble(sec, { density: 22, lo: 45, hi: 140, env: (t) => Math.exp(-t / (sec / 3)) })), at, { gain: gain * 0.4, common: 0.2 });
  }

  // ── c_swing: B's, exactly (approved). The same name length gives the same seed per take, so these are B's takes note for note ──
  D.def('c_swing', (o = {}) => D.DEFS.b_swing(o));

  // ── c_hit: the crack at once, the weight 30-45 ms behind it (as the hit-stop lets go), the tail after ──
  D.def('c_hit', ({ power = 1 } = {}) => {
    const p = clamp(power, 0.5, 2.5), out = canvas(1.0), j = () => rr(0, 0.0025);
    put(out, nrm(contact({ ms: 0.3, hard: 0.95, rough: 0.5, sec: 0.01 })), 0, { gain: 0.55 });
    put(out, burst(0.012, rr(6500, 11000), 0.9, 0.0002, 0.003), 0, { gain: 0.4 });
    // cloth and leather parting, a different tear in each ear; the gear's lacquered knock
    putPair(out, () => burst(0.07, (t) => 600 + 3000 * Math.exp(-t * 45), 1.3, 0.0004, 0.035), j(), { gain: 0.6, common: 0.4 });
    put(out, nrm(strike('wood', { ms: 0.7, hard: 0.7, rough: 0.2, sec: 0.12, args: [0.55, 0.5] })), j(), { gain: rr(0.12, 0.3), pan: rr(-0.3, 0.3) });
    putPair(out, () => nrm(grains(0.12, Math.round(5 + 3 * p), (i, u) => wet(1 - u * 0.6, 320, 1300), { decay: 5 })), 0.001 + j(), { gain: 0.42, common: 0.2 });
    // the weight: noise, rising to its peak as the freeze ends; a dive under it on the heavy ones
    weight(out, 0.001, { sec: 0.8, peak: 0.028 + 0.008 * p, d: 0.11 + 0.05 * p, lo: 130, hi: 300, field: 0.5, fieldD: 0.25 + 0.15 * p, gain: 0.9 * Math.pow(p, 0.5), dv: p > 1.5 ? 0.3 * (p - 1.2) : 0 });
    if (p > 1.2) put(out, nrm(strike('bone', { ms: 0.3, hard: 0.9, rough: 0.3, sec: 0.08 })), 0.003 + j(), { gain: Math.min(0.6, (p - 1.2) * 0.5), pan: rr(-0.2, 0.2) });
    put(out, nrm(modes(contact({ ms: 0.5, hard: 0.9, rough: 0.2 }), MAT.blade(rr(470, 580), 0.08), 0.3)), 0.002 + j(), { gain: 0.07, width: 0.8 });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.25, args: [rr(2200, 3600), 0.5] })), rr(0.006, 0.022), { gain: rr(0.05, 0.12), pan: rr(-0.6, 0.6) });
    put(out, nrm(aeolian({ dur: 0.13, vmax: 11 + 4 * p, thick: 0.007, strips: 4, v: (u) => Math.pow(1 - u, 1.4) })), 0.01, { gain: 0.18, pan: rr(-0.3, 0.3) });
    // after: the air and the low field thinning out, and a few drops landing on the bigger ones
    after(out, 0.06, 0.55 + 0.2 * p, 0.55 + 0.15 * p);
    if (p > 1) putPair(out, () => nrm(grains(0.35, Math.round(2 + 2 * p), () => wet(0.4, 900, 2600), { decay: 0.6 })), rr(0.12, 0.2), { gain: 0.12, common: 0 });
    return finish(room(out, { amt: 0.17, tail: 0.45 }), -6);
  });

  // ── c_land: two feet, then the weight and the knees' second push (both noise, both landing a hair after their contact); the roof's
  // low answer is the field, not a slab's modes; grit and clothes different in each ear; dust hangs after ──
  D.def('c_land', ({ v = 18 } = {}) => {
    const s = clamp(v, 8, 32) / 18, out = canvas(1.4), feet = [[0, -0.3], [rr(0.008, 0.03), 0.3]];
    for (const [t, pan] of feet) {
      put(out, nrm(modes(contact({ ms: 2.6 / Math.pow(s, 0.3), hard: 0.35, rough: 0.25 }), MAT.stone(1.05 + rr(-0.1, 0.1), 0.8), 0.35)), t, { gain: 0.7, pan: pan * rr(0.6, 1.2) });
      put(out, burst(0.03, rr(900, 2200), 1.5, 0.0003, 0.012), t, { gain: 0.35, pan }); }
    weight(out, 0.004, { sec: 0.9, peak: 0.03, d: 0.16 + 0.08 * s, lo: 110, hi: 260, field: 0.6, fieldD: 0.35 + 0.2 * s, gain: Math.pow(s, 1.2), dv: s > 1.3 ? 0.35 : 0 });
    put(out, nrm(sat(shape(onepole(noise(0.6, 'brown'), 220), ad(0.6, 0.002, 0.22 + 0.1 * s)), 2.5)), 0.008, { gain: 0.25 * s });
    const tiles = Math.round(5 + 9 * s); for (let i = 0; i < tiles; i++) put(out, tile(1), rr(0.01, 0.04) + Math.pow(rnd(), 1.6) * 0.32, { gain: rr(0.08, 0.22), pan: rr(-0.9, 0.9) });
    putPair(out, () => nrm(grains(0.35, Math.round(40 + 30 * s), () => pebble(rr(0.3, 1), rr(0.08, 0.16)), { decay: 6 })), 0.002, { gain: 0.3, common: 0.2 });
    put(out, burst(0.14, (t) => 2600 - 1100 * Math.min(1, t * 8), 0.8, 0.005, 0.07, 'pink'), rr(0.008, 0.02), { gain: 0.14, pan: rr(-0.4, 0.4) });
    put(out, nrm(strike('wood', { ms: 1.2, hard: 0.5, rough: 0.15, sec: 0.25, args: [1.1, 0.8] })), rr(0.05, 0.12), { gain: 0.22, pan: rr(-0.5, 0) });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.3, args: [rr(2400, 3400), 0.7] })), rr(0.03, 0.09), { gain: 0.11, pan: rr(0, 0.6) });
    putPair(out, () => nrm(grains(0.5, 20, () => crinkle(1, 900, 4000), { decay: 2 })), 0.02, { gain: 0.2, common: 0.2 });
    weight(out, rr(0.09, 0.16), { sec: 0.5, peak: 0.04, d: 0.12, lo: 100, hi: 220, field: 0.4, fieldD: 0.3, gain: 0.38 * s });
    after(out, 0.1, 0.7 + 0.3 * s, 0.4 + 0.3 * s);
    return finish(room(out, { amt: 0.22, size: 1.1, tail: 0.5 }), -6);
  });

  // ── c_death: B's sequence (the knees, the body, the katana bouncing to rest, the cloth); every weight noise, the katana's ring the one
  // tone and a quiet one (a real ring, embedded), the body's tail of dust and the low field; heard at a distance (the top rolled off) ──
  D.def('c_death', () => {
    const out = canvas(2.3), tF = rr(0.28, 0.42), tS = tF + rr(0.05, 0.22), f0 = rr(440, 600), panK = rr(-0.5, 0.5);
    for (const [t, pan] of [[0, -0.2], [rr(0.015, 0.04), 0.2]]) put(out, nrm(modes(contact({ ms: 5, hard: 0.2, rough: 0.1 }), MAT.stone(1.2, 0.9), 0.3)), t, { gain: 0.5, pan });
    weight(out, 0.004, { sec: 0.6, peak: 0.035, d: 0.12, lo: 120, hi: 260, field: 0.45, fieldD: 0.3, gain: 0.6 });
    putPair(out, () => nrm(grains(0.3, 12, () => crinkle(1, 800, 3800), { decay: 3 })), 0.01, { gain: 0.15, common: 0.2 });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.25, args: [rr(2400, 3600), 0.6] })), rr(0.02, 0.06), { gain: 0.08, pan: rr(-0.5, 0.5) });
    // the body falls: the heaviest beat, a dive under it, the robe slapping the stone, grit, the scabbard, gear
    weight(out, tF, { sec: 1.0, peak: 0.04, d: 0.2, lo: 100, hi: 240, field: 0.65, fieldD: 0.5, gain: 1, dv: 0.3 });
    putPair(out, () => burst(0.12, rr(260, 340), 0.7, 0.004, 0.08, 'pink'), tF + 0.002, { gain: 0.3, common: 0.4 });
    putPair(out, () => nrm(grains(0.3, 40, () => pebble(rr(0.3, 1), rr(0.09, 0.18)), { decay: 5 })), tF, { gain: 0.2, common: 0.2 });
    put(out, nrm(strike('wood', { ms: 1.4, hard: 0.5, rough: 0.15, sec: 0.25, args: [1.1, 0.8] })), tF + rr(0.02, 0.06), { gain: 0.25, pan: rr(-0.4, 0.4) });
    put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.9, rough: 0.1, sec: 0.3, args: [rr(2200, 3200), 0.7] })), tF + rr(0.01, 0.05), { gain: 0.1, pan: rr(-0.6, 0.6) });
    // the katana: B's bounces, each interval shorter, the ring damped as it lies flatter; quieter than B's (the one tone in the sound)
    let t = tS, gap = rr(0.14, 0.22); const bounces = 2 + (rnd() < 0.5 ? 1 : 0);
    for (let k = 0; k <= bounces; k++) { const lie = k / bounces, g = Math.pow(0.58, k);
      put(out, bladeOnStone(1.1 - 0.25 * k, f0, lie, 0.9 - 0.15 * lie), t, { gain: 0.2 * g, pan: panK + k * rr(-0.12, 0.12), width: 0.9 });
      put(out, nrm(grains(0.05, 4, () => pebble(0.6, 0.1), { decay: 5 })), t, { gain: 0.08 * g, pan: panK });
      t += gap; gap *= rr(0.52, 0.68); }
    put(out, nrm(grains(0.16, 9, () => nrm(modes(contact({ ms: 0.15, hard: 0.9, rough: 0.2 }), MAT.blade(f0, 0.07), 0.06), rr(0.3, 1)), { decay: 4 })), t, { gain: 0.07, pan: panK });
    weight(out, tF + rr(0.45, 0.8), { sec: 0.4, peak: 0.03, d: 0.08, lo: 150, hi: 320, field: 0.3, fieldD: 0.2, gain: 0.2 });
    putPair(out, () => nrm(grains(1.0, 30, () => crinkle(1, 700, 3600), { decay: 2.5 })), tF + 0.02, { gain: 0.16, common: 0.2 });
    after(out, tF + 0.05, 1.1, 0.5);
    room(out, { amt: 0.3, size: 1.2, tail: 0.6 });
    // distance: the top rolled off gently
    const L = onepole(out.L, 8500), R = onepole(out.R, 8500); out.L.set(L); out.R.set(R);
    return finish(out, -6);
  });
})();
