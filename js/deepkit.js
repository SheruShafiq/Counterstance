// ─── Counterstance · the deep kit (CS-228; the game plays it behind pause → Try options → Sounds; dev/sound/booth.html compares) ──
// The user, 2026-10-09: "everything sounds like poom, pim, pam, bim, bom, basic early 2000s nintendo beeps and boops, rather than
// diverse, in depth multi layered sounds." Measured: half of each set is mostly a handful of clean tones; the kit was ten WebAudio
// primitives, 4-6 modes a material, one 96-sample click as every contact, and sine subs sliding down for weight (QUESTIONS 153).
// This kit computes the samples itself (no node graph), so a sound can afford what real ones are made of:
//   · materials as dense banks of resonances (a blade ~40 modes in beating pairs, stone ~60, a body's cavity ~24), highs dying first;
//   · contacts shaped by what meets what (a Hertz pulse: hard and short is bright, soft and long is dark) with the surfaces' roughness;
//   · textures as hundreds of tiny events (grit, cloth, wet flesh, debris), each its own tiny body;
//   · a blade through air from physics (vortex shedding along the blade: each strip's pitch is its speed over its thickness);
//   · weight from dense low-mid bodies and air, saturated, never a clean sine sliding down;
//   · a rooftop space: early reflections off nearby walls and a short dark tail (the user found the old echo too much: it stays low).
// Every sound is rendered offline into a few takes (seeded, so a take is the same every time) and played as buffers, so the cost is at
// load, not in play. Classic script; also loads in node (dev/sound/measure.mjs) through `module.exports`.
'use strict';

// The kit is a named function so its own source can build a Web Worker (audio.js renders the takes off the main thread, 2026-10-09:
// one per idle moment left them ~20 s behind the start); the recipe files register through Deep.recipe(fn) for the same reason
function DeepKit() {
  let SR = 48000;
  // ── randomness: one seeded stream per take (a take renders the same every time) ──
  let s0 = 1; const seed = (n) => { s0 = (n * 7919 + 13) | 0; }, rnd = () => { s0 = s0 + 0x6d2b79f5 | 0; let t = Math.imul(s0 ^ s0 >>> 15, 1 | s0); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd(), gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return u - 3; }, N = (sec) => Math.max(1, Math.round(sec * SR));
  const db = (x) => Math.pow(10, x / 20), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ── a stereo canvas, and placing a mono layer on it (gain, pan, a start time, a little width from a delayed copy) ──
  function canvas(sec) { return { L: new Float32Array(N(sec)), R: new Float32Array(N(sec)), sec }; }
  function put(out, x, at = 0, { gain = 1, pan = 0, width = 0 } = {}) {
    const o = Math.round(at * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = gain * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2, w = Math.round(width * 0.0006 * SR), n = out.L.length;
    for (let i = 0; i < x.length; i++) { const j = o + i; if (j < 0) continue; if (j >= n) break; out.L[j] += x[i] * gl; const k = j + w; if (k < n) out.R[k] += x[i] * gr; }
    return out;
  }
  const mix = (n, ...xs) => { const y = new Float32Array(n); for (const [x, g = 1, at = 0] of xs) { const o = Math.round(at * SR); for (let i = 0; i < x.length && o + i < n; i++) if (o + i >= 0) y[o + i] += x[i] * g; } return y; };
  const scale = (x, g) => { for (let i = 0; i < x.length; i++) x[i] *= g; return x; };

  // ── sources ──
  function noise(sec, color = 'white') {
    const n = N(sec), y = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, l = 0;
    for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1;
      if (color === 'white') y[i] = w;
      else if (color === 'pink') { b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; y[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; }
      else { l = (l + 0.02 * w) / 1.02; y[i] = l * 3.5; } }
    return y;
  }
  // a slowly wandering value (0 centred, about ±1): what keeps a held layer from sounding like a machine
  function wander(sec, rate = 8) { const n = N(sec), y = new Float32Array(n), step = Math.max(1, Math.round(SR / rate)); let a = gauss() * 0.5, b = gauss() * 0.5;
    for (let i = 0; i < n; i++) { if (i % step === 0) { a = b; b = gauss() * 0.5; } const u = (i % step) / step, s = u * u * (3 - 2 * u); y[i] = a + (b - a) * s; } return y; }

  // ── envelopes: a fast rise and an exponential fall (`a`, `d` in seconds, the fall to -60 dB) ──
  function ad(sec, a = 0.002, d = 0.2, curve = 1) { const n = N(sec), y = new Float32Array(n), na = Math.max(1, N(a)), k = 6.91 / Math.max(1e-4, d);
    for (let i = 0; i < n; i++) { const t = i / SR; y[i] = i < na ? Math.pow(i / na, curve) : Math.exp(-k * (t - a)); } return y; }
  const shape = (x, e) => { for (let i = 0; i < x.length; i++) x[i] *= e[i] !== undefined ? e[i] : 0; return x; };

  // ── filters: a state-variable filter (Zavalishin's TPT), its cutoff a number or a function of time (seconds), updated every 16 ──
  function svf(x, { type = 'lp', f = 1000, q = 0.707 } = {}) {
    const y = new Float32Array(x.length), fn = typeof f === 'function' ? f : null; let ic1 = 0, ic2 = 0, a1 = 0, a2 = 0, a3 = 0;
    const k = 1 / q, set = (hz) => { const g = Math.tan(Math.PI * clamp(hz, 15, SR * 0.45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }; set(fn ? fn(0) : f);
    for (let i = 0; i < x.length; i++) { if (fn && (i & 15) === 0) set(fn(i / SR));
      const v3 = x[i] - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3; ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
      y[i] = type === 'lp' ? v2 : type === 'bp' ? v1 * k : type === 'hp' ? x[i] - k * v1 - v2 : x[i] - k * v1; } // ('bp' at unity gain; else a notch)
    return y;
  }
  const onepole = (x, hz) => { const y = new Float32Array(x.length), a = Math.exp(-2 * Math.PI * hz / SR); let s = 0; for (let i = 0; i < x.length; i++) { s = x[i] * (1 - a) + s * a; y[i] = s; } return y; };
  // saturation (tanh, gain-compensated): harmonics from a body's low end, so a laptop and a phone hear the weight
  const sat = (x, drive = 2) => { const c = 1 / Math.tanh(drive); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * drive) * c; return x; };

  // ── contact: two surfaces meeting (Hertz): a pulse `ms` long, its shape harder (sharper) with `hard`; the surfaces' roughness on top.
  // Its area is 1 whatever its length (the same push): a longer, softer contact only darkens what it strikes, it doesn't make it louder
  // (2026-10-09: unscaled, a 4 ms footfall rang a body ~50 dB over a pebble's click and no recipe's balance held)
  function contact({ ms = 1.5, hard = 0.5, rough = 0.2, sec = null } = {}) {
    const n = N(sec || ms / 1000 * 3 + 0.01), w = Math.max(2, N(ms / 1000)), y = new Float32Array(n), p = 1.5 - hard; let area = 0;
    for (let i = 0; i < w; i++) { y[i] = Math.pow(Math.sin(Math.PI * i / w), Math.max(0.3, p)); area += y[i]; }
    for (let i = 0; i < w; i++) y[i] /= area;
    if (rough > 0) for (let i = 0; i < w * 2 && i < n; i++) y[i] += (rnd() * 2 - 1) * rough * Math.exp(-i / w) / w;
    return y;
  }

  // ── materials: banks of modes (frequency, -60 dB decay in seconds, amplitude), each take its own ──
  // `damp` < 1 shortens every decay (held in a hand, buried in flesh); highs die faster than lows everywhere (`dk`)
  const BEAM = [1, 2.756, 5.404, 8.933, 13.344, 18.638, 24.81, 31.87, 39.81, 48.6];
  const MAT = {
    // a blade: a free-free beam's bending modes, each split into a beating pair (the edge and the spine aren't the same), and the
    // cross-section's plate modes high up; long rings when free
    blade(f0 = 520, damp = 1) { const m = []; BEAM.forEach((r, i) => { const f = f0 * r * (1 + gauss() * 0.004); if (f > 16000) return; const d = 2.4 * damp / (1 + i * 0.55), a = 1 / (1 + i * 0.35);
        m.push([f, d, a]); m.push([f * (1 + rr(0.0015, 0.004)), d * rr(0.7, 1), a * rr(0.4, 0.8)]); });
      for (let i = 0; i < 18; i++) { const f = rr(2800, 12500); m.push([f, rr(0.15, 0.6) * damp * 2200 / f, rr(0.05, 0.25)]); } return m; },
    // stone: dense, short, irregular (a roof slab, rubble); `size` lowers it
    stone(size = 1, damp = 1) { const m = [], f0 = 210 / size; for (let i = 0; i < 60; i++) { const f = f0 * Math.pow(1 + i * rr(0.6, 1.4), 1.18); if (f > 14000) break; m.push([f, damp * rr(0.03, 0.09) * Math.pow(400 / f, 0.35), rr(0.3, 1) / Math.pow(1 + i, 0.45)]); } return m; },
    // a body: the chest and the belly as damped cavities (weight you feel, not a tone), the skin and the gear on it brighter and shorter
    body(size = 1, damp = 1) { const m = []; for (let i = 0; i < 16; i++) m.push([rr(62, 260) / size, damp * rr(0.05, 0.13), rr(0.5, 1)]); for (let i = 0; i < 8; i++) m.push([rr(300, 900), damp * rr(0.02, 0.05), rr(0.1, 0.3)]); return m; },
    // wood (a crate, a scabbard, a staff)
    wood(size = 1, damp = 1) { const m = [], f0 = 190 / size; for (let i = 0; i < 30; i++) { const f = f0 * (1 + i * rr(0.7, 1.5)); if (f > 9000) break; m.push([f, damp * rr(0.05, 0.16) * Math.pow(300 / f, 0.4), rr(0.3, 1) / (1 + i * 0.3)]); } return m; },
    // small metal (a buckle, a guard, a ring on a belt): high and short, a jingle
    trinket(f0 = 2600, damp = 1) { const m = []; for (let i = 0; i < 8; i++) m.push([f0 * [1, 1.51, 2.12, 2.84, 3.5, 4.3, 5.1, 6.2][i] * rr(0.97, 1.03), damp * rr(0.08, 0.25), 1 / (1 + i * 0.5)]); return m; },
    // bone: a dry, high crack
    bone(damp = 1) { const m = []; for (let i = 0; i < 14; i++) m.push([rr(700, 4500), damp * rr(0.012, 0.035), rr(0.3, 1)]); return m; },
  };
  // the bank, driven by an excitation: each mode a two-pole resonator (`a` its share); the whole bank scaled so a unit strike peaks near 1
  // whatever the material's number of modes (a 24-mode body and a 60-mode stone sit at the same level for the same push)
  function modes(exc, bank, sec) {
    const n = N(sec), y = new Float32Array(n); let sum = 0; for (const m of bank) if (m[0] < SR * 0.45) sum += m[2]; const norm = 1 / Math.max(1e-6, sum);
    for (const [f, d, a] of bank) { if (f >= SR * 0.45) continue; const w = 2 * Math.PI * f / SR, r = Math.exp(-6.91 / (Math.max(0.002, d) * SR)), c1 = 2 * r * Math.cos(w), c2 = -r * r, b = a * norm * Math.sin(w);
      let y1 = 0, y2 = 0; const stop = Math.min(n, N(d * 1.1) + exc.length);
      for (let i = 0; i < stop; i++) { const v = b * (i < exc.length ? exc[i] : 0) + c1 * y1 + c2 * y2; y2 = y1; y1 = v; y[i] += v; } }
    return y;
  }
  const strike = (mat, { ms = 1, hard = 0.6, rough = 0.15, sec = 1, args = [] } = {}) => modes(contact({ ms, hard, rough }), MAT[mat](...args), sec);

  // ── textures: `count` tiny events over `sec`, their density falling with `decay` (0 = even); `make(i, u)` builds each (u: 0..1 in time) ──
  function grains(sec, count, make, { decay = 3, spread = 1 } = {}) {
    const y = new Float32Array(N(sec));
    for (let i = 0; i < count; i++) { const u = decay > 0 ? -Math.log(1 - rnd() * (1 - Math.exp(-decay))) / decay : rnd(), g = make(i, u), o = Math.round(u * sec * spread * SR);
      for (let j = 0; j < g.length && o + j < y.length; j++) y[o + j] += g[j]; }
    return y;
  }
  // one grain of grit: a pebble's click and its tiny ring
  const pebble = (k = 1, size = 0.12) => modes(contact({ ms: rr(0.08, 0.3), hard: 0.8, rough: 0.3 }), MAT.stone(size * rr(0.6, 1.6), 0.5), 0.05).map((v) => v * k * rr(0.2, 1));
  // one crinkle of cloth: a short band of noise
  const crinkle = (k = 1, lo = 1500, hi = 6500) => { const d = rr(0.0015, 0.006); return shape(svf(noise(d + 0.004), { type: 'bp', f: rr(lo, hi), q: rr(1.5, 4) }), ad(d + 0.004, 0.0004, d)).map((v) => v * k * rr(0.2, 1)); };
  // one wet click: a small resonant pop (flesh, blood)
  const wet = (k = 1, lo = 450, hi = 1800) => { const f = rr(lo, hi), d = rr(0.008, 0.03), x = noise(d + 0.01); return shape(svf(x, { type: 'bp', f: (t) => f * (1 + t * rr(4, 14)), q: rr(5, 12) }), ad(d + 0.01, 0.0015, d)).map((v) => v * k); };

  // ── air: a blade through it. Vortex shedding off each strip of the blade: pitch = 0.2 · speed / thickness; loudness ∝ speed³.
  // `v(u)` is the tip's speed (m/s) over the swing (u 0..1), `dur` its length; the strips from the guard (r 0.25) to the tip (r 1)
  function aeolian({ dur = 0.25, vmax = 30, thick = 0.007, strips = 6, v = null, pass = 0.55, low = 0.5 } = {}) { // (low: the arm's push of air)
    const sec = dur + 0.05, n = N(sec), y = new Float32Array(n), V = v || ((u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.6));
    for (let s = 0; s < strips; s++) { const r = 0.25 + 0.75 * s / Math.max(1, strips - 1), jitter = wander(sec, rr(20, 60)), src = noise(sec, 'white');
      const fOf = (t) => { const u = clamp(t / dur, 0, 1), sp = vmax * V(u) * r, dop = 1 + 0.06 * Math.cos(Math.PI * clamp((u - pass) * 3, -1, 1)); return Math.max(60, 0.2 * sp / thick * dop * (1 + 0.05 * jitter[Math.min(n - 1, Math.round(t * SR))])); };
      const band = svf(src, { type: 'bp', f: fOf, q: rr(2.5, 5) });
      for (let i = 0; i < n; i++) { const u = clamp(i / SR / dur, 0, 1), sp = V(u) * r; band[i] *= Math.pow(sp, 3) * (1 + 0.25 * jitter[i]) * (0.6 + 0.4 * r); }
      for (let i = 0; i < n; i++) y[i] += band[i]; }
    // the turbulence behind the blade: broadband, darker, and the arm and sleeve moving the air (low)
    const turb = svf(noise(sec, 'pink'), { type: 'lp', f: (t) => 600 + 3200 * V(clamp(t / dur, 0, 1)) });
    const whump = svf(noise(sec, 'brown'), { type: 'lp', f: 260 });
    for (let i = 0; i < n; i++) { const u = clamp(i / SR / dur, 0, 1), sp = V(u); y[i] += turb[i] * 0.35 * Math.pow(sp, 2.5) + whump[i] * low * Math.pow(sp, 2); }
    return y;
  }

  // ── what four professional redesigns are made of (RESEARCH "Four sound redesigns", 2026-10-09): textures that differ in each ear,
  // lows that are a field of impacts rather than a note, a pitch dive that's fast and textured, and weight that lands just after the crack ──
  // two takes of one layer, one per ear (each call of `gen` rolls its own randomness): width from difference, not from delay
  function putPair(out, gen, at = 0, { gain = 1, common = 0.35 } = {}) { const a = gen(), b = gen(), c = common > 0 ? gen() : null, n = Math.min(a.length, b.length);
    const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { const m = c && i < c.length ? c[i] * common : 0; L[i] = a[i] * (1 - common) + m; R[i] = b[i] * (1 - common) + m; }
    const o = Math.round(at * SR), N_ = out.L.length; for (let i = 0; i < n; i++) { const j = o + i; if (j < 0) continue; if (j >= N_) break; out.L[j] += L[i] * gain; out.R[j] += R[i] * gain; } return out; }
  // the low field: short low thumps of noise (20-60 ms, a broad band each, never a tone), `density` a second, fluttering (`flutter` Hz):
  // under Tengen's fight the lows are hundreds of these, not one deep note. `env` shapes the whole (a function of t, 0..1)
  function rumble(sec, { density = 45, lo = 40, hi = 160, flutter = 18, env = null } = {}) {
    const n = N(sec), y = new Float32Array(n), count = Math.max(1, Math.round(density * sec));
    for (let k = 0; k < count; k++) { const d = rr(0.02, 0.06), x = shape(svf(noise(d + 0.02), { type: 'bp', f: rr(lo, hi), q: rr(0.6, 1.2) }), ad(d + 0.02, 0.002, d)), o = Math.floor(rnd() * n), g = rr(0.3, 1);
      for (let i = 0; i < x.length && o + i < n; i++) y[o + i] += x[i] * g; }
    const w = wander(sec, 6); for (let i = 0; i < n; i++) { const t = i / SR, fl = 0.65 + 0.35 * Math.abs(Math.sin(2 * Math.PI * flutter * t + 2 * w[i])); y[i] *= fl * (env ? env(t) : 1); }
    return y;
  }
  // a dive: dense noise through a band sweeping down fast (`f0` to `f1` in about `t` seconds), into a fluttering sub of noise. Rider's big
  // hits: pitch, but textured and quick; the old `chirp` was a clean tone sliding down slowly, the "poom"
  function dive(sec, { f0 = 320, f1 = 48, t = 0.09, flutter = 20, tail = 0.4 } = {}) {
    const n = N(sec), tau = t / 3, sw = shape(svf(noise(sec, 'pink'), { type: 'bp', f: (x) => f1 + (f0 - f1) * Math.exp(-x / tau), q: 1.6 }), ad(sec, 0.003, t * 2.2));
    const sub = shape(svf(svf(noise(sec, 'white'), { type: 'lp', f: f1 * 1.6, q: 0.7 }), { type: 'lp', f: f1 * 1.6, q: 0.7 }), ad(sec, t * 0.8, tail)), y = new Float32Array(n);
    for (let i = 0; i < n; i++) { const tt = i / SR; y[i] = sw[i] * 0.8 + sub[i] * 6 * (0.6 + 0.4 * Math.abs(Math.sin(2 * Math.PI * flutter * tt))); }
    return y;
  }
  // the weight of a blow, landing just after the crack: broadband noise in the body's range (a pink band and a slap band, low Q) rising
  // to its peak at `at` seconds (the redesigns peak 38-47 ms after the onset; the hit-stop is 45-60 ms) and falling over `d`
  function boom(sec, { at = 0.035, d = 0.18, lo = 140, hi = 320, slap = 0.6, drive = 1.6 } = {}) {
    const n = N(sec), a = svf(noise(sec, 'pink'), { type: 'bp', f: rr(lo, hi), q: 0.8 }), b = svf(noise(sec, 'white'), { type: 'bp', f: rr(380, 800), q: 0.9 }), e = ad(sec, at, d, 1.6), y = new Float32Array(n);
    for (let i = 0; i < n; i++) y[i] = (a[i] + b[i] * slap * 0.5) * e[i]; let pk = 0; for (const v of y) pk = Math.max(pk, Math.abs(v)); if (pk > 0) for (let i = 0; i < n; i++) y[i] /= pk;
    return sat(y, drive);
  }

  // ── the rooftop space: early reflections off nearby walls (dark, alternating sides) and a short dark tail; `amt` 0..1, kept low ──
  function room(out, { amt = 0.25, size = 1, tail = 0.5 } = {}) {
    if (amt <= 0) return out; const n = out.L.length, M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = (out.L[i] + out.R[i]) * 0.5;
    const dark = onepole(M, 3200), taps = [[0.009, 0.42, -0.7], [0.0145, 0.33, 0.6], [0.021, 0.27, -0.3], [0.031, 0.2, 0.8], [0.043, 0.15, -0.8], [0.058, 0.1, 0.4]];
    for (const [d, g, p] of taps) { const o = Math.round(d * size * SR), gl = g * amt * (1 - p) * 0.7, gr = g * amt * (1 + p) * 0.7; for (let i = 0; i + o < n; i++) { out.L[i + o] += dark[i] * gl; out.R[i + o] += dark[i] * gr; } }
    if (tail > 0) { // four delay lines, fed back through a Householder matrix, damped (highs die first)
      const len = [1171, 1453, 1777, 2111].map((l) => Math.round(l * size * SR / 48000)), buf = len.map((l) => new Float32Array(l)), ix = [0, 0, 0, 0], lp = [0, 0, 0, 0], fb = 0.55 + 0.25 * tail, dmp = 0.45;
      for (let i = 0; i < n; i++) { const o = buf.map((b, k) => b[ix[k]]); for (let k = 0; k < 4; k++) lp[k] = o[k] * (1 - dmp) + lp[k] * dmp; const s = (lp[0] + lp[1] + lp[2] + lp[3]) * 0.5;
        for (let k = 0; k < 4; k++) { buf[k][ix[k]] = dark[i] * 0.3 + (lp[k] - s) * fb; ix[k] = (ix[k] + 1) % len[k]; }
        out.L[i] += (o[0] + o[2]) * amt * 0.35; out.R[i] += (o[1] + o[3]) * amt * 0.35; } }
    return out;
  }

  // ── finishing: the whole sound to a peak (dBFS), and its stereo samples ──
  function finish(out, peakDb = -6) { let pk = 0; for (let i = 0; i < out.L.length; i++) pk = Math.max(pk, Math.abs(out.L[i]), Math.abs(out.R[i])); const g = pk > 0 ? db(peakDb) / pk : 1;
    for (let i = 0; i < out.L.length; i++) { out.L[i] *= g; out.R[i] *= g; } // (a soft fade on the last 20 ms: no click at the end)
    const f = N(0.02); for (let i = 0; i < f; i++) { const k = i / f, j = out.L.length - 1 - i; out.L[j] *= k; out.R[j] *= k; } return out; }

  // ── how loud it sounds: the loudest 400 ms, K-weighted the way loudness meters hear (the lows below ~60 Hz count less, the presence
  // above ~1.5 kHz about 4 dB more). 2026-10-09: matched by plain energy, the new swing (more low-mid weight) came out "a bit too quiet"
  function loudK(L, R, sr = SR) { const n = L.length, m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = (L[i] + R[i]) * 0.5;
    const saved = SR; SR = sr; const hp = svf(m, { type: 'hp', f: 60, q: 0.5 }), hi = svf(hp, { type: 'hp', f: 1500, q: 0.7 }); SR = saved;
    const w = Math.round(0.4 * sr); let acc = 0, best = 0; for (let i = 0; i < n; i++) { const v = hp[i] + 0.58 * hi[i]; acc += v * v; if (i >= w) { const u = hp[i - w] + 0.58 * hi[i - w]; acc -= u * u; } if (acc > best) best = acc; }
    return Math.sqrt(best / w); }

  // ── the sounds: recipes register here (`Deep.def(name, fn)`; fn(o) returns a finished canvas) and render into takes ──
  const DEFS = {};
  function def(name, fn) { DEFS[name] = fn; }
  function render(name, take = 0, o = {}, rate = 48000) { SR = rate; seed(take * 101 + name.length * 7 + 1); return DEFS[name](o); }
  // into a WebAudio buffer (the booth, later the game)
  function toBuffer(ctx, c) { const b = ctx.createBuffer(2, c.L.length, SR); b.copyToChannel(c.L, 0); b.copyToChannel(c.R, 1); return b; }

  const RECIPES = [], api = { get SR() { return SR; }, seed, rnd, rr, gauss, N, db, clamp, canvas, put, mix, scale, noise, wander, ad, shape, svf, onepole, sat, contact, MAT, modes, strike,
    grains, pebble, crinkle, wet, aeolian, putPair, rumble, dive, boom, room, finish, loudK, def, DEFS, render, toBuffer,
    recipe: (fn) => { RECIPES.push(fn); fn(api); }, recipes: RECIPES };
  return api;
}
const Deep = DeepKit();
if (typeof module !== 'undefined') module.exports = Deep;
