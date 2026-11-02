(o) => {
  // the 06:17 wave, heard from the tunnel's mouth (the Storyboard: "they stay hidden in the warm dark and listen to the town scream"; HQ, 2026-11-01:
  // "distant and crowd-like (formant voices, filtered and reverbed by distance, the ripple heard in steps from the centre outward), never one
  // clean voice"). One ring of the ripple: a crowd turning at a distance, o.d from 0 (the street outside) to 1 (the town's centre), o.n voices,
  // o.k its level, o.pan where it is. Layers: the voices (club_scream's formant cry, each its own pitch, vowel and length, the farther ring's
  // spread wider in time: a crowd turning, not a chord), the crowd's roar under them (noise through vowel bands, fluttering at a syllable's
  // rate), the low of many bodies moving, and the town's walls answering (late echoes, longer and darker the farther it is). Distance is a
  // lowpass, a level and a wetter, later echo: far is a dull swell, near is a crowd you can pick voices out of.
  // o.bed: instead of a ring, the town under all of them for o.len seconds, a crowd's low roar swelling and brightening from o.d0 (far) to
  // o.d1 (near) as the ripple comes (HQ, take 5: "a low, continuous crowd bed under them that swells as the ripple nears")
  const R = (a, b) => (typeof crand === 'function' ? crand(a, b) : a + Math.random() * (b - a)), done = (n, at) => { if (typeof retire === 'function') retire(n, at); };
  if (o.bed) {
    const t = now(), len = o.len ?? 30, d0 = o.d0 ?? 1, d1 = o.d1 ?? 0.2, kk = (d) => (o.k ?? 1) * Math.pow(1 - 0.8 * d, 1.3), B = bus2(o.pan || 0, { drive: 0, comp: false, space: 0.35, world: true });
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.setValueAtTime(7000 * Math.pow(0.12, d0), t); lp.frequency.exponentialRampToValueAtTime(7000 * Math.pow(0.12, d1), t + len * 0.9); lp.connect(B);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05 * kk(d0), t + 2.5); g.gain.linearRampToValueAtTime(0.11 * kk(d1), t + len * 0.9); g.gain.linearRampToValueAtTime(0.0001, t + len); g.connect(lp);
    for (const [f, q, lv] of [[650, 2, 1], [1150, 2.5, 0.8], [2400, 3, 0.45], [260, 1.2, 0.7]]) { // (the vowels of a thousand people, and the chest of it)
      const src = ctx.createBufferSource(); src.buffer = f < 300 ? brown : pink; src.loop = true; const bp = ctx.createBiquadFilter(), fl = ctx.createGain(), sw = ctx.createOscillator(), sg = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = f * R(0.95, 1.05); bp.Q.value = q; fl.gain.value = lv * 0.6; sw.frequency.value = R(0.13, 0.3); sg.gain.value = lv * 0.3; am.frequency.value = R(3.5, 6); ag.gain.value = lv * 0.12; // (slow swells, a syllable's flutter on them)
      sw.connect(sg); sg.connect(fl.gain); am.connect(ag); ag.connect(fl.gain); src.connect(bp); bp.connect(fl); fl.connect(g);
      for (const x of [src, sw, am]) { x.start(t); x.stop(t + len + 0.1); done(x, t + len + 0.2); }
    }
    return;
  }
  const t = now(), d = Math.min(1, Math.max(0, o.d ?? 0.6)), n = o.n ?? Math.round(R(7, 15) - d * 4), k = (o.k ?? 1) * Math.pow(1 - 0.8 * d, 1.3), spread = R(0.25, 0.8) + d * 0.7, L = R(1.5, 2.6) + d * 1.2, men = R(0.15, 0.5); // (each ring its own: how many, how spread, how long, how many low voices)
  const B = bus2(o.pan || 0, { drive: 0, comp: false, space: 0.12 + d * 0.4, world: true });
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000 * Math.pow(0.12, d); lp.Q.value = 0.5; lp.connect(B); // (the air and the walls between: 7 kHz outside, ~840 Hz from the centre)
  // the walls answering: two late echoes, darker each time
  for (const [dt, dg] of [[0.16 + d * 0.32, 0.34], [0.38 + d * 0.55, 0.2], [0.7 + d * 0.8, 0.1]]) { const dl = ctx.createDelay(2.5), gg = ctx.createGain(), f = ctx.createBiquadFilter(); dl.delayTime.value = dt; gg.gain.value = dg * 0.7; f.type = 'lowpass'; f.frequency.value = 2600 * Math.pow(0.3, d); lp.connect(dl); dl.connect(f); f.connect(gg); gg.connect(B); }
  // the voices: men, women, the young; ah, eh, oh, ee
  const VOW = [[850, 1610, 2850], [580, 1800, 2600], [500, 950, 2500], [330, 2300, 3000]];
  for (let i = 0; i < n; i++) {
    const t0 = t + R(0, spread) * (i ? 1 : 0.2), D = R(0.6, 1.8), f0 = R(0, 1) < men ? R(180, 340) : R(420, 1050), A = R(0.05, 0.16), V = VOW[Math.floor(R(0, 4))], lv = R(0.4, 1) / Math.sqrt(n) * 0.55 * k;
    const src = ctx.createOscillator(); src.type = 'sawtooth';
    src.frequency.setValueAtTime(f0 * 0.8, t0); src.frequency.linearRampToValueAtTime(f0 * R(1.15, 1.35), t0 + A + D * 0.2); src.frequency.linearRampToValueAtTime(f0 * R(0.55, 0.75), t0 + D); // (the whoop up, the fall away)
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = R(5, 7.5); vg.gain.setValueAtTime(f0 * 0.012, t0); vg.gain.linearRampToValueAtTime(f0 * 0.05, t0 + D); vib.connect(vg); vg.connect(src.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(lv, t0 + A); g.gain.setValueAtTime(lv * 0.9, t0 + A + D * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260; src.connect(hp); hp.connect(g);
    const pn = ctx.createStereoPanner(); pn.pan.value = R(-0.7, 0.7) * (1 - d * 0.6); pn.connect(lp); // (far, the crowd narrows to one direction)
    const F1 = Math.max(V[0], f0 * 1.1);
    for (const [f, q, l] of [[F1, 6, 0.9], [V[1], 8, 0.7], [V[2], 10, 0.4]]) { const bp = ctx.createBiquadFilter(), lg = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.value = f * R(0.93, 1.07); lg.gain.value = l; g.connect(bp); bp.connect(lg); lg.connect(pn); }
    for (const x of [src, vib]) { x.start(t0); x.stop(t0 + D + 0.05); done(x, t0 + D + 0.1); }
  }
  // the crowd's roar under them: breath through the vowels, fluttering at a syllable's rate, swelling with the turn and dying slower than the voices
  for (const [f, q] of [[700, 2.5], [1300, 3], [2500, 4]]) {
    const src = ctx.createBufferSource(); src.buffer = pink; src.loop = true; const bp = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; am.frequency.value = R(4, 7); ag.gain.value = 0.45; am.connect(ag); // (the flutter before the swell: its depth follows the level, and it ends with it)
    const fl = ctx.createGain(); fl.gain.value = 0.55; ag.connect(fl.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * k, t + 0.4 + spread * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
    src.connect(bp); bp.connect(fl); fl.connect(g); g.connect(lp);
    for (const x of [src, am]) { x.start(t); x.stop(t + L + 0.1); done(x, t + L + 0.2); }
  }
  // the low of it: many bodies at once, a pressure more than a sound
  { const src = ctx.createBufferSource(); src.buffer = brown; src.loop = true; const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 180; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22 * k, t + 0.5 + spread * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + L * 1.1);
    src.connect(f); f.connect(g); g.connect(B); src.start(t); src.stop(t + L * 1.1 + 0.1); done(src, t + L * 1.2); }
}
