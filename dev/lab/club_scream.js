(o) => {
  // the club's scream (HQ, 2026-10-26: "the screams 'between pain and fun': a formant cry, not a sample"): a voice, a sawtooth (the glottis's
  // buzz) whose pitch leaps up like a whoop (the fun) and falls away cracking (the pain), through four formants gliding from "ah" toward
  // "eh", a breath under it, a little rasp (the drive) and the room. o.f: the voice's pitch (Hz), o.d its length, o.k its level
  const t = now(), k = o.k ?? 1, D = o.d ?? 1.05, f0 = o.f ?? 760, B = bus2(o.pan || 0, { drive: 0, space: 0.3, world: true }); // (no drive: a shaper folds the flutter back into a low buzz; the rasp is the flutter's)
  const src = ctx.createOscillator(); src.type = 'sawtooth';
  src.frequency.setValueAtTime(f0 * 0.82, t); src.frequency.linearRampToValueAtTime(f0 * 1.28, t + D * 0.2); src.frequency.linearRampToValueAtTime(f0 * 1.1, t + D * 0.55); src.frequency.linearRampToValueAtTime(f0 * 0.7, t + D);
  const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 6.3; vg.gain.setValueAtTime(f0 * 0.012, t); vg.gain.linearRampToValueAtTime(f0 * 0.045, t + D); vib.connect(vg); vg.connect(src.frequency); // (the shake grows as it breaks)
  const jit = ctx.createOscillator(), jg = ctx.createGain(); jit.frequency.value = 2.3 + (o.seed || 0) % 1.7; jg.gain.value = f0 * 0.05; jit.connect(jg); jg.connect(src.frequency); // (a slow unevenness: a voice is never held level)
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.05); g.gain.setValueAtTime(1, t + D * 0.62); g.gain.exponentialRampToValueAtTime(0.0001, t + D);
  // the rasp: the voice's level fluttering fast and unevenly (a throat pushed past clean), and nothing of it under 450 Hz (a scream lives high)
  const rough = ctx.createGain(), am = ctx.createOscillator(), amg = ctx.createGain(); rough.gain.value = 0.62; am.type = 'triangle'; am.frequency.setValueAtTime(68, t); am.frequency.linearRampToValueAtTime(91, t + D); amg.gain.setValueAtTime(0.12, t); amg.gain.linearRampToValueAtTime(0.38, t + D); am.connect(amg); amg.connect(rough.gain);
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 450; hp.Q.value = 0.7;
  src.connect(rough); rough.connect(hp); hp.connect(g); // (the flutter's own low buzz filtered off after it)
  for (const [a, b, q, lv] of [[950, 820, 7, 0.8], [1500, 1900, 9, 0.85], [2900, 2700, 10, 0.6], [3800, 3500, 12, 0.3]]) {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(a, t); bp.frequency.linearRampToValueAtTime(b, t + D * 0.8);
    const lg = ctx.createGain(); lg.gain.value = lv * 0.9 * k; g.connect(bp); bp.connect(lg); lg.connect(B);
  }
  noise({ buf: pink, t: t + 0.02, a: 0.08, d: D * 0.95, gain: 0.09 * k, dest: B, filter: 'bandpass', f: 2200, f2: 3000, q: 1.2 }); // (the breath, high)
  for (const n of [src, vib, am, jit]) { n.start(t); n.stop(t + D + 0.05); }
}
