// ─── Counterstance · the fight's everyday sounds, take B's way (CS-228; the deep kit, js/deepkit.js) ──────────────────────────────
// The user, 2026-10-10: "rebuild as many sounds as you can in one pass in B style" (B: Fable's take, picked "after extensive testing").
// B's way (js/deep-b.js): every sound is a short film of separate physical events, each layer brought to a chosen peak before the mix
// (so the balance is a decision), weight in low-mid bodies and a slap band a phone keeps, textures of many tiny events, each take
// rolling its own timings and levels. Here: the enemy's swing, its reaction to a hit, its block, its stagger, the tell; the hero's
// steps, jump, air jump, dash, wall kicks, hard landing in the knees, block, refusal, hurt, death; the kill; the enemy's body landing,
// Vee's wheel cutting. Untouched (approved): the parry's ring (rule 3), level 3's four, Clyde's gun and his limb parries.
'use strict';

Deep.recipe(function (Deep) {
  const D = Deep, { rr, rnd, clamp, canvas, put, putPair, noise, svf, sat, ad, shape, modes, contact, MAT, strike, grains, pebble, crinkle, wet, aeolian, wander, rumble, boom, room, finish, onepole } = D;
  // B's helpers (deep-b.js keeps them private): a layer to a known peak, a band of noise with a fast rise, a body's weight
  const nrm = (x, pk = 1) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) { const g = pk / m; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; };
  const burst = (sec, f, q, a, d, color = 'white') => nrm(shape(svf(noise(sec, color), { type: 'bp', f, q }), ad(sec, a, d, 0.6)));
  function thud(sec, { size = 1, ms = 6, hard = 0.25, drive = 3, damp = 1, sub = 0.5, subHz = 70, subD = 0.12, mid = 0.6 } = {}) {
    const body = nrm(modes(contact({ ms, hard, rough: 0.05 }), MAT.body(size, damp), sec)), low = nrm(shape(svf(noise(sec, 'brown'), { type: 'lp', f: subHz, q: 0.9 }), ad(sec, 0.0015, subD)));
    const slap = nrm(shape(svf(noise(sec, 'pink'), { type: 'bp', f: rr(170, 300), q: 0.55 }), ad(sec, 0.001, subD * 0.7)));
    for (let i = 0; i < body.length; i++) body[i] += low[i] * sub + slap[i] * mid; return nrm(sat(body, drive)); }
  // a sole on the roof: leather on stone (soft contact into the slab), the sole's slap, a few grains under it
  const sole = (out, t, pan, k = 1) => { put(out, nrm(modes(contact({ ms: rr(1.6, 2.6), hard: 0.35, rough: 0.25 }), MAT.stone(rr(0.95, 1.2), 0.8), 0.25)), t, { gain: 0.55 * k, pan });
    put(out, burst(0.03, rr(900, 2200), 1.5, 0.0003, 0.012), t, { gain: 0.28 * k, pan }); put(out, nrm(grains(0.08, Math.round(rr(4, 9)), () => pebble(rr(0.3, 1), rr(0.06, 0.12)), { decay: 5 })), t, { gain: 0.16 * k, pan }); };
  // a short whoosh of air from a body or a limb moving (`v` m/s), its pan travelling
  const air = (dur, v, thick = 0.02) => nrm(aeolian({ dur, vmax: v, thick, strips: 4, low: 0.4, v: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.4) }));
  const fin = (out, amt = 0.14, tail = 0.35) => finish(room(out, { amt, tail }), -6);
  // a struck blade with no one mode in charge: the modes' balance flattened (a clash, not a bell; one ringing mode reads as a beep)
  const clash = (f0, damp, sec, ms = 0.3) => nrm(modes(contact({ ms, hard: 0.85, rough: 0.5 }), MAT.blade(f0, damp).map(([f, d, a]) => [f, d, Math.sqrt(a)]), sec));

  // ── the enemy's swing: their blade through the air toward you (a tell as much as a sound: the air arrives first, the body after);
  // heavy: a bigger blade (thicker, lower air), the weight of the body behind it, the gear swinging ──
  D.def('f_enemySwing', ({ heavy = false } = {}) => { const h = heavy ? 1 : 0, dur = (heavy ? 0.36 : 0.22) * rr(0.92, 1.08), out = canvas(dur + 0.4);
    put(out, nrm(aeolian({ dur, vmax: heavy ? 20 : 27, thick: heavy ? 0.013 : 0.007, strips: 6, low: 0.3, v: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, heavy ? 0.85 : 0.65)), 1.5) })), 0, { gain: 0.8, pan: rr(-0.2, 0.2) });
    putPair(out, () => { const w = noise(dur + 0.05, 'pink'); for (let i = 0; i < w.length; i++) w[i] *= Math.pow(Math.sin(Math.PI * clamp(i / D.SR / dur, 0, 1)), 2.2); return nrm(svf(w, { type: 'lp', f: heavy ? 1600 : 2600, q: 0.5 })); }, 0, { gain: 0.4, common: 0.4 });
    put(out, thud(0.18, { size: 1.3, ms: 9, hard: 0.15, drive: 2.5, sub: 0.5, subHz: 80, subD: 0.07 }), 0, { gain: 0.15 + 0.2 * h });
    putPair(out, () => nrm(grains(dur, Math.round(10 + 8 * h), () => crinkle(0.6, 900, 4200), { decay: 0 })), 0, { gain: 0.18, common: 0.2 });
    if (heavy) put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.85, sec: 0.25, args: [rr(1900, 2700), 0.5] })), dur * rr(0.3, 0.6), { gain: 0.07, pan: rr(-0.4, 0.4) });
    return fin(out, 0.12, 0.3); });

  // ── the enemy taking a hit (with the hero's own hit sound): not the blow again but the body answering it: the gear jolting, the feet
  // skidding back, the cloth, a breath of air knocked out, a little weight ──
  D.def('f_enemyHit', () => { const out = canvas(0.55);
    put(out, thud(0.25, { size: 0.9, ms: 5, hard: 0.3, drive: 2.5, sub: 0.25, subHz: 80, subD: 0.06, mid: 0.9 }), 0.006, { gain: 0.45 });
    for (let i = 0, n = 1 + (rnd() < 0.6 ? 1 : 0); i < n; i++) put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.85, sec: 0.25, args: [rr(2000, 3600), 0.45] })), rr(0.008, 0.04), { gain: rr(0.05, 0.12), pan: rr(-0.5, 0.5) });
    put(out, burst(0.09, (t) => 1900 - 900 * clamp(t / 0.09, 0, 1), 1.0, 0.004, 0.06, 'pink'), rr(0.02, 0.05), { gain: 0.2, pan: rr(-0.3, 0.3) });
    putPair(out, () => nrm(grains(0.18, 12, () => crinkle(0.7, 900, 4000), { decay: 3 })), 0.004, { gain: 0.2, common: 0.2 });
    put(out, burst(0.16, rr(500, 800), 1.1, 0.01, 0.12, 'pink'), rr(0.03, 0.06), { gain: 0.1 });
    return fin(out, 0.12, 0.3); });

  // ── the enemy's block: their blade meets yours square. A flat, dull clash (never the parry's ring: that's the parry's alone), the two
  // edges grinding a moment, the guard rattling, a push of weight; audio.js raises its pitch with each block in a row (they're counting) ──
  D.def('f_enemyBlock', () => { const out = canvas(0.5), f0 = rr(560, 640);
    put(out, nrm(contact({ ms: 0.25, hard: 0.95, rough: 0.5, sec: 0.01 })), 0, { gain: 0.5 });
    put(out, clash(f0, 0.035, 0.2), 0, { gain: 0.3, pan: rr(-0.1, 0.1) });
    put(out, clash(f0 * rr(1.25, 1.4), 0.03, 0.15, 0.4), 0.002, { gain: 0.2, pan: rr(-0.2, 0.2) });
    putPair(out, () => { const d = rr(0.08, 0.13), x = burst(d + 0.02, (t) => 3400 - 1600 * clamp(t / d, 0, 1), 1.4, 0.002, d), w = wander(d + 0.02, 220); for (let i = 0; i < x.length; i++) x[i] *= 0.5 + Math.abs(w[i]); return nrm(x); }, 0.004, { gain: 0.45, common: 0.4 });
    putPair(out, () => burst(0.06, rr(700, 1200), 0.8, 0.0008, 0.035, 'pink'), 0, { gain: 0.35, common: 0.5 });
    put(out, nrm(strike('trinket', { ms: 0.15, hard: 0.9, sec: 0.2, args: [rr(2400, 3400), 0.4] })), rr(0.005, 0.02), { gain: 0.1, pan: rr(-0.4, 0.4) });
    put(out, thud(0.2, { size: 1, ms: 4, hard: 0.35, drive: 2.2, sub: 0.2, subHz: 90, subD: 0.05, mid: 1 }), 0.003, { gain: 0.35 });
    return fin(out, 0.13, 0.3); });

  // ── the enemy staggered (their posture breaks): a jolt through the whole body, two stumbling steps back, the gear swinging loose,
  // the cloth, a crack of the guard giving way. It opens them: it has to read ──
  D.def('f_stagger', () => { const out = canvas(0.9);
    put(out, nrm(modes(contact({ ms: 0.5, hard: 0.85, rough: 0.5 }), MAT.wood(0.7, 0.5), 0.2)), 0, { gain: 0.4 });
    put(out, nrm(modes(contact({ ms: 0.3, hard: 0.9, rough: 0.4 }), MAT.blade(rr(500, 600), 0.1), 0.35)), 0.002, { gain: 0.22, pan: rr(-0.2, 0.2) });
    put(out, thud(0.35, { size: 1.1, ms: 7, hard: 0.2, drive: 2.5, sub: 0.35, subHz: 75, subD: 0.1, mid: 0.9 }), 0.01, { gain: 0.6 });
    for (const [t, p] of [[rr(0.12, 0.18), -0.2], [rr(0.28, 0.36), 0.2]]) sole(out, t, p, 0.8);
    for (let i = 0; i < 3; i++) put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.85, sec: 0.25, args: [rr(2000, 3800), 0.5] })), rr(0.03, 0.3), { gain: rr(0.05, 0.1), pan: rr(-0.6, 0.6) });
    putPair(out, () => nrm(grains(0.45, 26, () => crinkle(0.7, 800, 4000), { decay: 2 })), 0.01, { gain: 0.22, common: 0.2 });
    return fin(out, 0.16, 0.4); });

  // ── the tell: an enemy's blade catching the light before it strikes. It must cut through any fight and never be mistaken: a bright
  // steel glint (the edge's high modes struck lightly, a shimmer of air rising off it); heavy: the big wind-up, a lower, longer glint,
  // the weapon's weight shifting, grit under the planted foot ──
  D.def('f_glint', ({ heavy = false } = {}) => { const out = canvas(heavy ? 1.0 : 0.6), f0 = heavy ? rr(820, 900) : rr(1500, 1700);
    const bank = MAT.blade(f0, heavy ? 0.35 : 0.2).filter(([f]) => f > f0 * 2 && f < 12000).map(([f, d, a]) => [f, d, Math.sqrt(a)]);
    putPair(out, () => nrm(modes(contact({ ms: 0.12, hard: 0.95, rough: 0.2 }), bank, heavy ? 0.8 : 0.45)), 0, { gain: 0.6, common: 0.6 });
    putPair(out, () => burst(heavy ? 0.4 : 0.22, (t) => (heavy ? 3500 : 5000) + (heavy ? 4000 : 5000) * clamp(t / (heavy ? 0.4 : 0.22), 0, 1), 1.6, heavy ? 0.12 : 0.05, heavy ? 0.25 : 0.12), 0, { gain: 0.3, common: 0.3 });
    if (heavy) { put(out, thud(0.3, { size: 1.4, ms: 10, hard: 0.15, drive: 2, sub: 0.4, subHz: 70, subD: 0.12 }), 0.02, { gain: 0.25 });
      put(out, nrm(grains(0.15, 8, () => pebble(0.6, 0.12), { decay: 4 })), 0.05, { gain: 0.15 }); }
    out.L.set(svf(out.L, { type: 'hp', f: 300, q: 0.6 })); out.R.set(svf(out.R, { type: 'hp', f: 300, q: 0.6 }));
    return fin(out, 0.2, 0.45); });

  // ── a footstep on the roof: heel then toe, a few grains, the trouser's brush; `heavy` (a sprint, a big body) weights it ──
  D.def('f_step', ({ heavy = 0 } = {}) => { const out = canvas(0.3), k = clamp(heavy, 0, 1), p = rr(-0.15, 0.15);
    sole(out, 0, p, 0.7 + 0.3 * k); put(out, nrm(modes(contact({ ms: 1.2, hard: 0.4, rough: 0.2 }), MAT.stone(rr(0.8, 1), 0.7), 0.15)), rr(0.025, 0.045), { gain: 0.25 + 0.15 * k, pan: p });
    if (k > 0.3) put(out, thud(0.12, { size: 1.2, ms: 7, hard: 0.2, drive: 2, sub: 0.3, subHz: 80, subD: 0.05 }), 0.004, { gain: 0.25 * k });
    put(out, nrm(grains(0.07, 6, () => crinkle(0.5, 1200, 4500), { decay: 2 })), 0.01, { gain: 0.1, pan: p });
    return fin(out, 0.08, 0.2); });

  // ── the jump: the push off the roof (the soles driving, grit spat out), the body's thrust in the low-mids, the clothes snapping up,
  // the air rising past ──
  D.def('f_jump', () => { const out = canvas(0.6);
    sole(out, 0, -0.15, 1); sole(out, rr(0.005, 0.015), 0.15, 0.7);
    put(out, thud(0.2, { size: 1.2, ms: 6, hard: 0.3, drive: 2.5, sub: 0.35, subHz: 85, subD: 0.06, mid: 0.9 }), 0, { gain: 0.5 });
    putPair(out, () => nrm(grains(0.18, 16, () => pebble(rr(0.3, 1), rr(0.06, 0.12)), { decay: 5 })), 0.004, { gain: 0.25, common: 0.2 });
    putPair(out, () => nrm(grains(0.2, 16, () => crinkle(0.8, 900, 4500), { decay: 2.5 })), 0.01, { gain: 0.25, common: 0.2 });
    put(out, air(0.3, 9, 0.03), 0.02, { gain: 0.35, pan: rr(-0.2, 0.2) });
    return fin(out, 0.1, 0.3); });

  // ── the air jump: nothing to push off but the body itself: the clothes cracking taut, a twist of the torso through the air, a pulse
  // of air pushed down ──
  D.def('f_airJump', () => { const out = canvas(0.6);
    putPair(out, () => burst(0.05, rr(1400, 2600), 1.2, 0.0008, 0.025), 0, { gain: 0.35, common: 0.5 });
    putPair(out, () => nrm(grains(0.22, 20, () => crinkle(0.9, 800, 4500), { decay: 2.5 })), 0, { gain: 0.3, common: 0.2 });
    put(out, air(0.32, 12, 0.05), 0.005, { gain: 0.45, pan: rr(-0.2, 0.2) });
    putPair(out, () => nrm(shape(svf(noise(0.25, 'pink'), { type: 'bp', f: rr(180, 320), q: 0.7 }), ad(0.25, 0.01, 0.15))), 0.005, { gain: 0.3, common: 0.5 });
    return fin(out, 0.1, 0.3); });

  // ── the dash: the drive off the ground (one sole hard into the slab, a skid), the body's burst, the clothes cracking, the air torn
  // past at speed and pulling away ──
  D.def('f_dash', () => { const out = canvas(0.6), p = rr(-0.15, 0.15);
    sole(out, 0, p, 1.1); put(out, burst(0.1, (t) => 2600 - 1200 * clamp(t * 10, 0, 1), 0.8, 0.003, 0.06, 'pink'), 0.004, { gain: 0.22, pan: p });
    put(out, thud(0.2, { size: 1.1, ms: 5, hard: 0.3, drive: 2.5, sub: 0.3, subHz: 85, subD: 0.06, mid: 1 }), 0, { gain: 0.45 });
    putPair(out, () => burst(0.04, rr(1600, 2800), 1.2, 0.0006, 0.02), 0.01, { gain: 0.3, common: 0.5 });
    { const x = air(0.28, 16, 0.04); for (let i = 0; i < x.length; i++) { const u = i / x.length, pn = -0.5 + u; out.L[i + D.N(0.01)] += x[i] * 0.55 * Math.cos((pn + 1) * Math.PI / 4); out.R[i + D.N(0.01)] += x[i] * 0.55 * Math.sin((pn + 1) * Math.PI / 4); } }
    putPair(out, () => nrm(grains(0.2, 14, () => crinkle(0.8, 900, 4500), { decay: 2.5 })), 0.01, { gain: 0.2, common: 0.2 });
    return fin(out, 0.12, 0.3); });

  // ── the wall kick (into the wall): the foot slammed flat on the stone face, chips spitting, the body's weight taken in the leg ──
  D.def('f_wallKick', () => { const out = canvas(0.6), p = rr(-0.3, 0.3);
    put(out, nrm(modes(contact({ ms: 1.4, hard: 0.5, rough: 0.35 }), MAT.stone(rr(0.9, 1.2), 0.7), 0.25)), 0, { gain: 0.6, pan: p });
    put(out, thud(0.22, { size: 1.1, ms: 5, hard: 0.35, drive: 2.5, sub: 0.3, subHz: 85, subD: 0.07, mid: 1 }), 0.002, { gain: 0.45, pan: p * 0.5 });
    putPair(out, () => nrm(grains(0.2, 18, () => pebble(rr(0.3, 1), rr(0.06, 0.14)), { decay: 4 })), 0.003, { gain: 0.3, common: 0.2 });
    putPair(out, () => nrm(grains(0.15, 10, () => crinkle(0.7, 900, 4200), { decay: 3 })), 0.01, { gain: 0.2, common: 0.2 });
    return fin(out, 0.16, 0.35); });

  // ── off the wall (the leap away): a scuff as the foot pushes and slides, the clothes, the air of the body launched sideways ──
  D.def('f_wallOff', () => { const out = canvas(0.6), p = rr(-0.3, 0.3);
    put(out, burst(0.08, (t) => 2200 - 900 * clamp(t * 12, 0, 1), 0.9, 0.004, 0.05, 'pink'), 0, { gain: 0.35, pan: p });
    put(out, nrm(modes(contact({ ms: 2.2, hard: 0.35, rough: 0.3 }), MAT.stone(rr(1, 1.3), 0.8), 0.2)), 0, { gain: 0.3, pan: p });
    put(out, air(0.3, 11, 0.04), 0.02, { gain: 0.45, pan: -p });
    putPair(out, () => nrm(grains(0.2, 14, () => crinkle(0.8, 900, 4500), { decay: 2.5 })), 0.01, { gain: 0.22, common: 0.2 });
    put(out, nrm(grains(0.12, 6, () => pebble(0.6, 0.1), { decay: 4 })), 0.01, { gain: 0.15, pan: p });
    return fin(out, 0.14, 0.3); });

  // ── a fall taken in the knees (with the landing's own sound): the knees giving, the body sinking into them, the joints, the breath
  // knocked out of the chest (breath, not a voice), the clothes settling. `k`: how hard ──
  D.def('f_knees', ({ k = 0.5 } = {}) => { const g = clamp(k, 0.1, 1), out = canvas(0.8);
    put(out, thud(0.4, { size: 1.3, ms: 10, hard: 0.15, drive: 2.5, sub: 0.4, subHz: 70, subD: 0.1 + 0.08 * g, mid: 0.9 }), rr(0.02, 0.04), { gain: 0.6 });
    put(out, nrm(modes(contact({ ms: 0.3, hard: 0.9, rough: 0.3 }), MAT.bone(0.8), 0.06)), rr(0.03, 0.06), { gain: 0.12 * g, pan: rr(-0.2, 0.2) });
    putPair(out, () => burst(0.3, (t) => 750 - 300 * clamp(t / 0.3, 0, 1), 1.0, 0.04, 0.22, 'pink'), rr(0.07, 0.1), { gain: 0.14 + 0.1 * g, common: 0.6 });
    putPair(out, () => nrm(grains(0.35, 18, () => crinkle(0.7, 800, 3800), { decay: 2 })), 0.02, { gain: 0.2, common: 0.2 });
    return fin(out, 0.12, 0.35); });

  // ── the hero's guard catching a blow (not a parry: the parry's ring is the parry's): steel on steel, damped by the grip, a grind as the
  // blades slide, the arms and the body taking it, the feet pushed back on the stone; heavy: harder, a longer grind, a skid ──
  D.def('f_block', ({ heavy = false } = {}) => { const h = heavy ? 1 : 0, out = canvas(0.8), f0 = rr(480, 560);
    put(out, nrm(contact({ ms: 0.3, hard: 0.9, rough: 0.5, sec: 0.01 })), 0, { gain: 0.45 });
    put(out, clash(f0, 0.035 + 0.02 * h, 0.25), 0, { gain: 0.3 });
    putPair(out, () => burst(0.06, rr(700, 1200), 0.8, 0.0008, 0.035, 'pink'), 0, { gain: 0.35, common: 0.5 });
    putPair(out, () => { const d = 0.06 + 0.12 * h, x = burst(d + 0.02, (t) => 3000 - 1500 * clamp(t / d, 0, 1), 2.0, 0.002, d), w = wander(d + 0.02, 200); for (let i = 0; i < x.length; i++) x[i] *= 0.5 + Math.abs(w[i]); return nrm(x); }, 0.003, { gain: 0.3, common: 0.4 });
    put(out, thud(0.3, { size: 1.1, ms: 5, hard: 0.3, drive: 2.5, sub: 0.3, subHz: 80, subD: 0.07 + 0.05 * h, mid: 1 }), 0.002, { gain: 0.5 + 0.2 * h });
    if (heavy) put(out, burst(0.18, (t) => 2200 - 1000 * clamp(t / 0.18, 0, 1), 0.8, 0.01, 0.12, 'pink'), 0.03, { gain: 0.2 });
    putPair(out, () => nrm(grains(0.15, 10, () => crinkle(0.6, 900, 4000), { decay: 3 })), 0.005, { gain: 0.15, common: 0.2 });
    return fin(out, 0.13, 0.3); });

  // ── the refusal (a parry or a power pressed when it can't be had): a dull, dry knock of the hilt in the hand, the blade's muffled
  // tick, short: a "no" you feel in the grip, not an alarm ──
  D.def('f_refuse', () => { const out = canvas(0.3);
    put(out, nrm(modes(contact({ ms: 1, hard: 0.5, rough: 0.4 }), MAT.wood(0.5, 0.2), 0.08)), 0, { gain: 0.35 });
    put(out, nrm(svf(modes(contact({ ms: 0.6, hard: 0.6, rough: 0.2 }), MAT.blade(rr(480, 560), 0.02), 0.08), { type: 'lp', f: 2500, q: 0.6 })), 0.002, { gain: 0.1 });
    putPair(out, () => burst(0.05, rr(280, 480), 0.7, 0.001, 0.03, 'pink'), 0, { gain: 0.5, common: 0.6 });
    putPair(out, () => burst(0.03, rr(1200, 2200), 0.9, 0.0006, 0.015), 0, { gain: 0.25, common: 0.6 });
    return fin(out, 0.06, 0.15); });

  // ── hurt: a blow landing on the hero: the impact in the body (saturated low-mids), the gear and clothes jolted, the breath knocked out,
  // the feet skidding; big: heavier, longer, and a ringing in the ears made of air (a narrow, wavering hiss: not a sine) ──
  D.def('f_hurt', ({ big = false } = {}) => { const b = big ? 1 : 0, out = canvas(big ? 1.4 : 0.8);
    put(out, nrm(contact({ ms: 0.6, hard: 0.7, rough: 0.6, sec: 0.01 })), 0, { gain: 0.35 });
    put(out, thud(0.4, { size: 1, ms: 5, hard: 0.3, drive: 3, sub: 0.35, subHz: 75, subD: 0.1 + 0.06 * b, mid: 1 }), 0.001, { gain: 0.8 });
    put(out, nrm(sat(burst(0.1, rr(320, 600), 0.8, 0.0005, 0.05, 'pink'), 3)), 0.001, { gain: 0.45 });
    for (let i = 0; i < 2; i++) put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.85, sec: 0.25, args: [rr(2000, 3500), 0.45] })), rr(0.005, 0.04), { gain: rr(0.05, 0.1), pan: rr(-0.5, 0.5) });
    putPair(out, () => burst(0.28, (t) => 800 - 350 * clamp(t / 0.28, 0, 1), 1.0, 0.02, 0.2, 'pink'), rr(0.04, 0.07), { gain: 0.16, common: 0.6 });
    putPair(out, () => nrm(grains(0.25, 16, () => crinkle(0.7, 900, 4000), { decay: 3 })), 0.003, { gain: 0.2, common: 0.2 });
    if (big) putPair(out, () => { const d = 1.0, w = wander(d, 6), x = svf(noise(d), { type: 'bp', f: (t) => 3100 * (1 + 0.03 * w[Math.min(w.length - 1, Math.round(t * D.SR))]), q: 9 }); const e = ad(d, 0.05, 0.9); for (let i = 0; i < x.length; i++) x[i] *= e[i]; return nrm(x); }, 0.03, { gain: 0.06, common: 0.7 });
    return fin(out, 0.14, 0.35); });

  // ── death: the hero falls. The last blow's weight, the knees, then the body on the stone (the heaviest beat, the roof's low answer),
  // the blade dropped from the hand ringing once and choked, the clothes settling, the dust (audio.js hushes the world just before) ──
  D.def('f_death', () => { const out = canvas(2.2), tK = rr(0.25, 0.35), tF = tK + rr(0.3, 0.42);
    put(out, thud(0.5, { size: 0.9, ms: 5, hard: 0.3, drive: 3, sub: 0.35, subHz: 70, subD: 0.12, mid: 1 }), 0, { gain: 0.7 });
    for (const [t, p] of [[tK, -0.15], [tK + rr(0.03, 0.07), 0.15]]) put(out, nrm(modes(contact({ ms: 5, hard: 0.2, rough: 0.1 }), MAT.stone(1.2, 0.9), 0.3)), t, { gain: 0.45, pan: p });
    put(out, thud(0.8, { size: 1.3, ms: 12, hard: 0.1, drive: 3, sub: 0.45, subHz: 55, subD: 0.18, mid: 1 }), tF, { gain: 1 });
    putPair(out, () => nrm(rumble(0.9, { density: 30, lo: 45, hi: 150, env: (t) => Math.exp(-t / 0.25) })), tF, { gain: 0.35, common: 0.2 });
    { const f0 = rr(470, 560), ring = nrm(modes(contact({ ms: 0.2, hard: 0.9, rough: 0.3 }), MAT.blade(f0, 0.25), 0.9)), lay = D.N(0.12); for (let i = lay; i < ring.length; i++) ring[i] *= Math.exp(-(i - lay) / D.SR / 0.08);
      put(out, ring, tF + rr(0.05, 0.15), { gain: 0.16, pan: rr(-0.4, 0.4), width: 0.6 }); }
    putPair(out, () => nrm(grains(1.2, 34, () => crinkle(0.8, 700, 3600), { decay: 2.2 })), tF, { gain: 0.2, common: 0.2 });
    putPair(out, () => nrm(grains(0.6, 24, () => pebble(rr(0.3, 0.8), rr(0.08, 0.16)), { decay: 3 })), tF, { gain: 0.2, common: 0.2 });
    putPair(out, () => burst(0.9, rr(500, 900), 0.6, 0.05, 0.7, 'pink'), tF + 0.02, { gain: 0.12, common: 0.2 });
    return fin(out, 0.22, 0.5); });

  // ── a kill (every one): the blade's work finished: a dry parting, a short release of weight as the body gives up, a breath of air,
  // quick, so a run of kills stays clean ──
  D.def('f_kill', () => { const out = canvas(0.6);
    putPair(out, () => burst(0.06, (t) => 4200 - 2200 * clamp(t / 0.06, 0, 1), 1.6, 0.0008, 0.035), 0, { gain: 0.35, common: 0.5 });
    put(out, nrm(grains(0.08, 8, (i, u) => wet(0.8 - u * 0.5, 350, 1200), { decay: 4 })), 0.004, { gain: 0.2 });
    put(out, thud(0.4, { size: 1.2, ms: 9, hard: 0.15, drive: 2.5, sub: 0.45, subHz: 60, subD: 0.16, mid: 0.7 }), 0.03, { gain: 0.55 });
    putPair(out, () => burst(0.3, rr(500, 900), 0.7, 0.03, 0.2, 'pink'), 0.05, { gain: 0.12, common: 0.3 });
    return fin(out, 0.14, 0.35); });

  // ── an enemy's body landing on the roof (thrown, launched, falling): the body on stone, the gear, the grit, the clothes; `k` how fast ──
  D.def('f_bodyLand', ({ k = 0.5 } = {}) => { const g = clamp(k, 0.1, 1), out = canvas(0.9);
    put(out, thud(0.5, { size: 1.2, ms: 9 - 3 * g, hard: 0.2, drive: 2.5, sub: 0.4, subHz: 65, subD: 0.1 + 0.08 * g, mid: 1 }), 0, { gain: 0.8 });
    put(out, nrm(modes(contact({ ms: 4, hard: 0.25, rough: 0.2 }), MAT.stone(1.6, 1), 0.3)), 0.002, { gain: 0.35 });
    for (let i = 0, n = 1 + Math.round(2 * g); i < n; i++) put(out, nrm(strike('trinket', { ms: 0.2, hard: 0.85, sec: 0.25, args: [rr(2000, 3500), 0.5] })), rr(0.01, 0.12), { gain: rr(0.05, 0.1), pan: rr(-0.5, 0.5) });
    putPair(out, () => nrm(grains(0.4, Math.round(14 + 20 * g), () => pebble(rr(0.3, 1), rr(0.08, 0.16)), { decay: 3 })), 0.004, { gain: 0.25, common: 0.2 });
    putPair(out, () => nrm(grains(0.4, 18, () => crinkle(0.7, 800, 3800), { decay: 2.5 })), 0.01, { gain: 0.2, common: 0.2 });
    return fin(out, 0.18, 0.4); });

  // ── Vee's wheel cutting through someone as it spins: quicker and lighter than a planted cut, the spin's air carrying it on; `power`
  // up to 2 (the wheel's last cut) adds the weight ──
  D.def('f_wheelHit', ({ power = 1 } = {}) => { const p = clamp(power, 0.4, 2), out = canvas(0.6);
    put(out, nrm(contact({ ms: 0.25, hard: 0.95, rough: 0.5, sec: 0.01 })), 0, { gain: 0.5 });
    putPair(out, () => burst(0.05, (t) => 600 + 2800 * Math.exp(-t * 50), 1.3, 0.0004, 0.028), 0.001, { gain: 0.5, common: 0.4 });
    put(out, nrm(grains(0.08, Math.round(4 + 3 * p), (i, u) => wet(1 - u * 0.6, 320, 1300), { decay: 5 })), 0.002, { gain: 0.3 });
    put(out, thud(0.3, { size: 0.6 + 0.15 * p, ms: 4, hard: 0.35, drive: 2.5 + p, damp: 1.8, sub: 0.12 + 0.1 * p, subHz: 64, subD: 0.05 + 0.04 * p, mid: 0.9 }), 0, { gain: 0.55 * Math.pow(p, 0.5) });
    { const x = air(0.18, 14 + 4 * p, 0.007); const dir = rnd() < 0.5 ? -1 : 1; for (let i = 0; i < x.length; i++) { const pn = dir * (-0.4 + 0.8 * i / x.length); out.L[i + D.N(0.006)] += x[i] * 0.3 * Math.cos((pn + 1) * Math.PI / 4); out.R[i + D.N(0.006)] += x[i] * 0.3 * Math.sin((pn + 1) * Math.PI / 4); } }
    return fin(out, 0.12, 0.3); });
});
