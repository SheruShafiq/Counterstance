// ─── Counterstance · synthesized sound ───────────────────────────────────────
// Everything is generated at runtime with WebAudio. No samples.
// Two buses: `sfx` (the player's own sounds — never muffled) and `world`
// (enemies, weather, ambience) which runs through a low-pass that closes during
// Flow and Release so the player's answers cut through a hushed world.
'use strict';

const Sound = (() => {
  let ctx = null;
  let master, comp, limiter, sfx, world, worldLP, verb, verbSend, duck;
  let white, pink, brown;
  let rainNode = null, rainGain = null, droneGain = null;
  let started = false;
  let muted = false;

  function makeNoise(type, seconds = 2) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (type === 'white') d[i] = w;
        else if (type === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
        } else {
          last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5;
        }
      }
    }
    return buf;
  }

  function makeImpulse(seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // early reflections + smooth tail
        const er = i < ctx.sampleRate * 0.03 && Math.random() < 0.02 ? 1.5 : 0;
        d[i] = ((Math.random() * 2 - 1) + er) * Math.pow(1 - t, decay);
      }
    }
    return buf;
  }

  function distCurve(k) {
    const n = 2048, c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return c;
  }
  let hardCurve, softCurve;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    buildGraph();
    started = true;
    startAmbience();
  }
  function buildGraph() {
    master = ctx.createGain(); master.gain.value = muted ? 0 : Settings.get('volume');
    duck = ctx.createGain(); duck.gain.value = 1;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.18;
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.attack.value = 0.001; limiter.release.value = 0.08;
    master.connect(duck); duck.connect(comp); comp.connect(limiter); limiter.connect(ctx.destination);

    sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(master);
    world = ctx.createGain(); world.gain.value = 1;
    worldLP = ctx.createBiquadFilter(); worldLP.type = 'lowpass'; worldLP.frequency.value = 20000; worldLP.Q.value = 0.9;
    world.connect(worldLP); worldLP.connect(master);

    verb = ctx.createConvolver(); verb.buffer = makeImpulse(3.2, 3.2);
    verbSend = ctx.createGain(); verbSend.gain.value = 0.55;
    verbSend.connect(verb); verb.connect(master);

    white = makeNoise('white'); pink = makeNoise('pink'); brown = makeNoise('brown', 4);
    hardCurve = distCurve(40); softCurve = distCurve(6);
  }

  // Test hook: render a sound offline and report its level (peak / RMS in dBFS)
  async function _measure(fn, seconds = 2) {
    const saved = { ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force };
    ctx = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
    buildGraph(); started = true; force = true;
    fn();
    const buf = await ctx.startRendering();
    ({ ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force } = saved);
    const d = buf.getChannelData(0);
    let peak = 0, sum = 0, early = 0;
    for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += v * v; if (i < 4410) early = Math.max(early, v); }
    const db = (x) => +(20 * Math.log10(x + 1e-9)).toFixed(1);
    return { peak: db(peak), rms: db(Math.sqrt(sum / d.length)), first100ms: db(early) };
  }

  const now = () => (ctx ? ctx.currentTime : 0);

  // ── primitives ────────────────────────────────────────────────────────────
  function out(bus, pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan || 0, -1, 1);
    p.connect(bus === 'world' ? world : sfx);
    return p;
  }
  function env(g, t, a, peak, d, sustain = 0.0001) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + a + d);
  }
  function tone({ type = 'sine', f = 440, f2 = null, t = now(), a = 0.002, d = 0.3, gain = 0.3, dest, verbAmt = 0, fEnd = null, detune = 0 }) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    if (f2 !== null) o.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), t + (fEnd || a + d));
    const g = ctx.createGain();
    env(g, t, a, gain, d);
    o.connect(g); g.connect(dest);
    if (verbAmt) { const s = ctx.createGain(); s.gain.value = verbAmt; g.connect(s); s.connect(verbSend); }
    o.start(t); o.stop(t + a + d + 0.05);
    return o;
  }
  function noise({ buf = white, t = now(), a = 0.001, d = 0.1, gain = 0.4, dest, filter = 'bandpass', f = 1000, f2 = null, q = 1, verbAmt = 0, rate = 1, shaper = null, fTime = null }) {
    const s = ctx.createBufferSource();
    s.buffer = buf; s.playbackRate.value = rate;
    const fl = ctx.createBiquadFilter(); fl.type = filter; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2 !== null) fl.frequency.exponentialRampToValueAtTime(Math.max(f2, 20), t + (fTime || a + d));
    const g = ctx.createGain(); env(g, t, a, gain, d);
    let node = s;
    if (shaper) { const ws = ctx.createWaveShaper(); ws.curve = shaper; node.connect(ws); node = ws; }
    node.connect(fl); fl.connect(g); g.connect(dest);
    if (verbAmt) { const sd = ctx.createGain(); sd.gain.value = verbAmt; g.connect(sd); sd.connect(verbSend); }
    s.start(t, Math.random() * 1.2); s.stop(t + a + d + 0.05);
    return s;
  }
  // metallic ring: inharmonic partials, like struck steel
  function ring({ f = 1400, t = now(), gain = 0.3, d = 0.8, dest, verbAmt = 0.4, partials = [1, 2.32, 3.87, 5.13, 7.2], bright = 1 }) {
    partials.forEach((p, i) => {
      tone({ type: 'sine', f: f * p * (1 + (Math.random() - 0.5) * 0.004), t, a: 0.0015, d: d * Math.pow(0.72, i), gain: gain * Math.pow(0.62, i) * (i > 2 ? bright : 1), dest, verbAmt });
    });
  }
  function sub({ f = 120, f2 = 38, t = now(), d = 0.18, gain = 0.8, dest }) {
    tone({ type: 'sine', f, f2, t, a: 0.003, d, gain, dest, fEnd: d * 0.8 });
  }
  function crack({ t = now(), gain = 0.6, dest, f = 5000, d = 0.02 }) {
    noise({ t, a: 0.0005, d, gain, dest, filter: 'highpass', f, q: 0.7 });
  }

  let force = false; // test hook: schedule sounds even while the context is suspended
  const ok = () => started && !muted && ctx && (ctx.state === 'running' || force);

  // ── world muffling (Flow / Release / Hurt) ──────────────────────────────────
  function muffle(freq, time = 0.12) {
    if (!ctx) return;
    const t = now();
    worldLP.frequency.cancelScheduledValues(t);
    worldLP.frequency.setValueAtTime(worldLP.frequency.value, t);
    worldLP.frequency.exponentialRampToValueAtTime(freq, t + time);
  }
  function unmuffle(time = 0.5) { muffle(20000, time); }
  function hush(seconds) { // total silence — the breath before the boom
    if (!ctx) return;
    const t = now();
    duck.gain.cancelScheduledValues(t);
    duck.gain.setValueAtTime(duck.gain.value, t);
    duck.gain.linearRampToValueAtTime(0.0001, t + 0.015);
    duck.gain.setValueAtTime(0.0001, t + seconds);
    duck.gain.linearRampToValueAtTime(1, t + seconds + 0.004);
  }

  // ── ambience ────────────────────────────────────────────────────────────────
  function startAmbience() {
    // rain: pink noise, band-passed, slow wobble
    rainNode = ctx.createBufferSource(); rainNode.buffer = pink; rainNode.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.4;
    rainGain = ctx.createGain(); rainGain.gain.value = 0.0;
    rainNode.connect(f); f.connect(rainGain); rainGain.connect(world);
    rainNode.start();
    // wind/fire low drone
    const dn = ctx.createBufferSource(); dn.buffer = brown; dn.loop = true;
    const df = ctx.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 220;
    droneGain = ctx.createGain(); droneGain.gain.value = 0.0;
    dn.connect(df); df.connect(droneGain); droneGain.connect(world);
    dn.start();
    rainGain.gain.linearRampToValueAtTime(0.09, now() + 2);
    droneGain.gain.linearRampToValueAtTime(0.25, now() + 2);
  }
  // ── the pulse: a percussion bed that only exists while you're answering well.
  // Each tier adds a layer; deep streaks sound like territory you haven't heard.
  const BPM = 96, BEAT = 60 / BPM;
  let nextStep = 0, stepN = 0, pulseTier = 0, pulseMode = 'normal';
  function setPulse(tier, mode) { pulseTier = tier; pulseMode = mode; }
  function schedulePulse() {
    const t0 = now();
    if (nextStep < t0) nextStep = t0 + 0.05;
    while (nextStep < t0 + 0.15) {
      const s = stepN % 16, T = pulseTier, t = nextStep;
      if (pulseMode !== 'gather' && T >= 1) {
        const d = out('sfx', 0);
        if (s % 4 === 0) sub({ t, f: 110, f2: 42, d: 0.22, gain: 0.34 + T * 0.03, dest: d });                             // heart
        if (T >= 2 && s % 8 === 4) taiko(t, 0.35 + Math.min(0.3, T * 0.04), 0.2);                                          // taiko
        if (T >= 3 && s % 2 === 1) noise({ t, d: 0.03, gain: 0.05 + (s % 4 === 3 ? 0.03 : 0), dest: d, filter: 'highpass', f: 7000 }); // hats
        if (T >= 4 && s === 0) tone({ type: 'sawtooth', f: 55, t, a: 0.3, d: BEAT * 3.5, gain: 0.05, dest: d });           // drone swell
        if (T >= 5 && s % 4 === 2) { const arp = [0, 3, 7, 10, 12, 15]; tone({ type: 'sine', f: 440 * Math.pow(2, (arp[(stepN >> 2) % arp.length] + (T % 3) * 2) / 12), t, a: 0.004, d: 0.5, gain: 0.035, dest: d, verbAmt: 0.6 }); }
        if (T >= 6 && s % 8 === 6) taiko(t, 0.3, -0.2);
        if (T >= 7 && s % 2 === 0) tone({ type: 'triangle', f: 110 * (s % 4 === 0 ? 1 : 1.5), t, a: 0.002, d: 0.09, gain: 0.05, dest: d });
      }
      nextStep += BEAT / 4; stepN++;
    }
  }

  let crackleT = 0;
  function tickAmbience(dt, intensity) {
    if (!ok()) return;
    schedulePulse();
    crackleT -= dt;
    if (crackleT <= 0) {
      crackleT = rand(0.03, 0.2);
      noise({ d: rand(0.004, 0.02), gain: rand(0.01, 0.05) * (0.6 + intensity), dest: out('world', rand(-1, 1)), filter: 'highpass', f: rand(1500, 5000) });
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  //  THE PARRY — one voice for every answer, pressed or carried.
  //  The struck-steel ring is Ashina's, the parry that was already right:
  //  eight inharmonic partials near 2 kHz that sing for almost two seconds,
  //  a hard contact transient, a "shing" rising as the blades slide apart and
  //  a small thump for mass. The world ducks while the lights are out, a new
  //  clang chokes the last one's tail so a barrage stays a rhythm, and the
  //  sparks tick as they land.
  // ═════════════════════════════════════════════════════════════════════════
  function duckWorld(depth, hold, rel) {
    const t = now();
    world.gain.cancelScheduledValues(t);
    world.gain.setValueAtTime(world.gain.value, t);
    world.gain.linearRampToValueAtTime(depth, t + 0.006);
    world.gain.setValueAtTime(depth, t + hold);
    world.gain.linearRampToValueAtTime(1, t + hold + rel);
  }
  const RING_R = [1, 1.412, 1.847, 2.36, 3.09, 4.02, 5.31, 6.84];
  const RING_A = [0.30, 0.24, 0.19, 0.15, 0.11, 0.085, 0.06, 0.04];
  const RING_D = [1.75, 1.42, 1.15, 0.92, 0.7, 0.52, 0.36, 0.25];
  let lastRing = null;
  function steelRing(t, f0, amp, dest, len = 1) {
    const bus = ctx.createGain(); bus.connect(dest);
    const wet = ctx.createGain(); wet.gain.value = 0.55; bus.connect(wet); wet.connect(verbSend);
    for (let i = 0; i < RING_R.length; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), dl = RING_D[i] * len;
      const f = f0 * RING_R[i] * (1 + (Math.random() - 0.5) * 0.012);
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.985, t + dl); // struck metal sags as it rings down
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(RING_A[i] * amp, t + 0.0016); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.0016 + dl);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dl + 0.06);
    }
    return bus;
  }
  function parry({ pan = 0, weight = 'light', tier = 0 }) {
    if (!ok()) return;
    const t = now() + 0.001, heavy = weight === 'heavy';
    const d = out('sfx', pan * 0.6);
    duckWorld(0.18, heavy ? 0.2 : 0.12, 0.3); // the world goes quiet while the lights are out
    // a new clang chokes the last one's tail, so every hit of a barrage lands clean
    if (lastRing) { const g = lastRing.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(g.value * 0.3, t + 0.03); }
    const f0 = 2040 * (0.94 + Math.random() * 0.12) * Math.pow(2, Math.min(tier, 7) / 12); // deeper streaks ring brighter
    const L = 1.6; // sits the parry where the old one sat in this mix (~-3.5 dBFS peak)
    lastRing = steelRing(t, f0, 0.62 * L, d, heavy ? 1.2 : 1);
    // the instant of contact
    noise({ t, a: 0.0012, d: 0.055, gain: 0.47 * L, dest: d, filter: 'bandpass', f: 4300, q: 0.85, verbAmt: 0.66 });
    // shing: a band of noise rising as the blades slide apart
    noise({ t: t + 0.004, a: 0.012, d: 0.16, gain: 0.17 * L, dest: d, filter: 'bandpass', f: 1500, f2: 7200, q: 4.2, fTime: 0.13, verbAmt: 1 });
    // mass, on anything with low end
    tone({ type: 'sine', f: 165, f2: 58, t, a: 0.002, d: 0.15, gain: 0.3 * L, dest: d, fEnd: 0.11 });
    if (heavy) { steelRing(t, f0 * 0.5, 0.4 * L, d, 1.1); sub({ t, f: 120, f2: 34, d: 0.5, gain: 0.8, dest: d }); scrape(t + 0.03, 0.42, pan); }
    // welding spatter: the sparks tick as they land
    for (let i = 0, n = heavy ? 14 : 9; i < n; i++) crack({ t: t + rand(0.14, 0.85), gain: rand(0.012, 0.045), dest: out('sfx', clamp(pan + rand(-0.4, 0.4), -1, 1)), f: rand(3500, 9000), d: rand(0.002, 0.006) });
  }
  function scrape(t, dur, pan) {
    const d = out('sfx', pan);
    const s = ctx.createBufferSource(); s.buffer = white;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 6;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 38; const lg = ctx.createGain(); lg.gain.value = 500;
    lfo.connect(lg); lg.connect(f.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(d);
    s.start(t); s.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
  }
  function whiff() {
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    noise({ t, a: 0.01, d: 0.1, gain: 0.18, dest: d, filter: 'bandpass', f: 900, f2: 2600, q: 1.2 });
  }
  function rust() { // pressing parry while locked out: a dull, wooden "no"
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    tone({ type: 'triangle', f: 240, f2: 150, t, a: 0.002, d: 0.08, gain: 0.4, dest: d });
    noise({ t, d: 0.03, gain: 0.15, dest: d, filter: 'lowpass', f: 600 });
  }
  function block({ pan = 0, heavy = false }) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', pan);
    ring({ f: 520, t, gain: 0.25, d: 0.35, dest: d, verbAmt: 0.2, partials: [1, 1.9, 3.1] });
    noise({ buf: brown, t, a: 0.002, d: heavy ? 0.4 : 0.15, gain: heavy ? 0.9 : 0.5, dest: d, filter: 'lowpass', f: 500 });
    sub({ t, f: 100, f2: 40, d: 0.15, gain: 0.6, dest: d });
    if (heavy) scrape(t, 0.35, pan);
  }

  // ── player offence ─────────────────────────────────────────────────────────
  function swing({ pan = 0, power = 1 }) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', pan);
    noise({ t, a: 0.012, d: 0.1 + power * 0.05, gain: 0.55 + power * 0.15, dest: d, filter: 'bandpass', f: 2800, f2: 500, q: 1.6 });
    tone({ type: 'sine', f: 900, f2: 300, t, a: 0.005, d: 0.08, gain: 0.05, dest: d });
  }
  function slashHit({ pan = 0, power = 1 }) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', pan);
    crack({ t, gain: 0.9, dest: d, f: 2500, d: 0.02 });
    noise({ t, d: 0.09, gain: 0.85, dest: d, filter: 'lowpass', f: 2200, f2: 400 });
    noise({ t, d: 0.07, gain: 0.35 * power, dest: d, filter: 'bandpass', f: 900, q: 3, shaper: hardCurve });
    sub({ t, f: 120, f2: 36, d: 0.16 + power * 0.08, gain: 0.8, dest: d });
    tone({ type: 'sawtooth', f: 180, f2: 60, t, a: 0.001, d: 0.06, gain: 0.12 * power, dest: d });
    if (power > 1.5) {
      noise({ buf: brown, t, d: 0.5, gain: 0.7, dest: d, filter: 'lowpass', f: 300, verbAmt: 0.3 });
      ring({ f: 820, t, gain: 0.12, d: 0.6, dest: d, verbAmt: 0.5 });
    }
  }
  function chargeTick(level) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    ring({ f: 660 * Math.pow(1.335, level), t, gain: 0.14, d: 0.5, dest: d, verbAmt: 0.6, partials: [1, 2, 3.01] });
    sub({ t, f: 90, f2: 50, d: 0.1, gain: 0.3, dest: d });
  }
  function iaiRelease(level) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    crack({ t, gain: 1, dest: d, f: 3000, d: 0.03 });
    noise({ t, a: 0.004, d: 0.25, gain: 0.7, dest: d, filter: 'bandpass', f: 4000, f2: 400, q: 1.1, verbAmt: 0.3 });
    sub({ t, f: 160, f2: 30, d: 0.3 + level * 0.1, gain: 1, dest: d });
  }
  function delayedCut(n) { // the "already cut" line appearing after the fact
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    for (let i = 0; i < Math.min(n, 5); i++) {
      const ti = t + i * 0.035;
      crack({ t: ti, gain: 0.6, dest: d, f: 4000, d: 0.02 });
      noise({ t: ti, d: 0.14, gain: 0.45, dest: d, filter: 'bandpass', f: 1500, f2: 300, q: 1.5 });
    }
    noise({ buf: brown, t, d: 0.6, gain: 0.8, dest: d, filter: 'lowpass', f: 240, verbAmt: 0.3 });
  }

  // ── hurt ────────────────────────────────────────────────────────────────────
  function hurt({ pan = 0, big = false }) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', pan);
    noise({ buf: brown, t, d: 0.3, gain: 1, dest: d, filter: 'lowpass', f: 700, f2: 120, shaper: softCurve });
    tone({ type: 'sawtooth', f: 90, f2: 40, t, a: 0.002, d: 0.22, gain: 0.25, dest: d });
    noise({ t, d: 0.05, gain: 0.5, dest: d, filter: 'bandpass', f: 1200, q: 2, shaper: hardCurve });
    tone({ type: 'sine', f: 2600, t: t + 0.02, a: 0.01, d: big ? 1.2 : 0.6, gain: 0.04, dest: d }); // ear-ring
    muffle(420, 0.02);
    setTimeout(() => unmuffle(0.6), 180);
  }
  function breakCharge() {
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    for (let i = 0; i < 6; i++) crack({ t: t + i * 0.018, gain: 0.5, dest: d, f: 2000 + i * 900, d: 0.03 });
    ring({ f: 300, t, gain: 0.3, d: 0.8, dest: d, verbAmt: 0.6, partials: [1, 1.41, 2.9] });
    noise({ buf: brown, t, d: 0.5, gain: 0.8, dest: d, filter: 'lowpass', f: 400, f2: 80 });
  }
  function death() {
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    hush(0.12);
    sub({ t: t + 0.13, f: 90, f2: 25, d: 1.5, gain: 1, dest: d });
    ring({ f: 220, t: t + 0.13, gain: 0.25, d: 2.5, dest: d, verbAmt: 1, partials: [1, 1.5, 2.01] });
  }

  // ── enemies & world ─────────────────────────────────────────────────────────
  function glint({ pan = 0, heavy = false }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    if (heavy) {
      ring({ f: 1180, t, gain: 0.2, d: 0.7, dest: d, verbAmt: 0.5, partials: [1, 1.5, 2.25] });
      tone({ type: 'sine', f: 220, t, a: 0.01, d: 0.6, gain: 0.12, dest: d });
    } else {
      crack({ t, gain: 0.25, dest: d, f: 6000, d: 0.008 });
      tone({ type: 'sine', f: 4200, f2: 5200, t, a: 0.004, d: 0.24, gain: 0.26, dest: d, verbAmt: 0.35 });
      tone({ type: 'sine', f: 3100, t, a: 0.004, d: 0.2, gain: 0.18, dest: d });
      tone({ type: 'triangle', f: 1550, t, a: 0.002, d: 0.12, gain: 0.08, dest: d });
    }
  }
  function enemySwing({ pan = 0, heavy = false }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    noise({ t, a: 0.02, d: heavy ? 0.28 : 0.12, gain: heavy ? 0.45 : 0.25, dest: d, filter: 'bandpass', f: heavy ? 700 : 1800, f2: heavy ? 200 : 500, q: 1.3 });
  }
  function gunshot({ pan = 0 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    crack({ t, gain: 0.85, dest: d, f: 1800, d: 0.035 });
    noise({ buf: brown, t, d: 0.22, gain: 0.8, dest: d, filter: 'lowpass', f: 900, f2: 150, verbAmt: 0.25 });
  }
  function barrageCharge({ pan = 0, dur = 1 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(1300, t + dur);
    const trem = ctx.createOscillator(); trem.frequency.setValueAtTime(8, t); trem.frequency.linearRampToValueAtTime(30, t + dur);
    const tg = ctx.createGain(); tg.gain.value = 0.5; trem.connect(tg);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + dur * 0.9); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    tg.connect(g.gain);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
    o.connect(f); f.connect(g); g.connect(d);
    o.start(t); o.stop(t + dur + 0.05); trem.start(t); trem.stop(t + dur + 0.05);
  }
  function reflect({ pan = 0 }) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', pan);
    tone({ type: 'sine', f: 2600, f2: 900, t, a: 0.001, d: 0.16, gain: 0.32, dest: d });
    crack({ t, gain: 0.2, dest: d, f: 5000, d: 0.006 });
  }
  function enemyHit({ pan = 0 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    noise({ t, d: 0.08, gain: 0.35, dest: d, filter: 'lowpass', f: 1600 });
    sub({ t, f: 100, f2: 45, d: 0.1, gain: 0.4, dest: d });
  }
  function stagger({ pan = 0 }) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', pan);
    ring({ f: 740, t, gain: 0.2, d: 0.9, dest: d, verbAmt: 0.6, partials: [1, 1.19, 1.5, 2] });
    noise({ buf: brown, t, d: 0.3, gain: 0.5, dest: d, filter: 'lowpass', f: 300 });
  }
  function enemyDeath({ pan = 0 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    noise({ t: t + 0.06, d: 0.35, gain: 0.35, dest: d, filter: 'bandpass', f: 700, f2: 250, q: 0.8 }); // wet ink spray
    noise({ buf: brown, t: t + 0.3, d: 0.18, gain: 0.5, dest: d, filter: 'lowpass', f: 260 }); // body down
  }
  function thunderWarn({ pan = 0 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    for (let i = 0; i < 10; i++) crack({ t: t + i * rand(0.03, 0.09), gain: rand(0.03, 0.09), dest: d, f: rand(2000, 7000), d: 0.01 });
  }
  function thunder({ pan = 0, near = true }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    if (near) {
      crack({ t, gain: 0.7, dest: d, f: 1200, d: 0.06 });
      noise({ t, d: 0.25, gain: 0.55, dest: d, filter: 'highpass', f: 800, shaper: hardCurve });
    }
    noise({ buf: brown, t: t + (near ? 0.02 : 0.2), a: near ? 0.01 : 0.2, d: 2.4, gain: near ? 1 : 0.4, dest: d, filter: 'lowpass', f: 420, f2: 90, verbAmt: 0.3, rate: 0.7 });
  }
  function explosion({ pan = 0, far = true }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    noise({ buf: brown, t, a: far ? 0.04 : 0.005, d: far ? 1.6 : 1.0, gain: far ? 0.55 : 1, dest: d, filter: 'lowpass', f: far ? 260 : 900, f2: 70, verbAmt: 0.4, shaper: softCurve });
    if (!far) crack({ t, gain: 0.7, dest: d, f: 1500, d: 0.05 });
  }
  function whistle({ pan = 0, dur = 0.9 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    tone({ type: 'sine', f: 1800, f2: 650, t, a: 0.1, d: dur, gain: 0.05, dest: d, fEnd: dur });
  }
  function debrisBreak({ pan = 0, heavy = false }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    for (let i = 0; i < (heavy ? 7 : 4); i++) noise({ t: t + i * 0.02, d: 0.05, gain: 0.3, dest: d, filter: 'bandpass', f: rand(800, 3000), q: 3 });
    noise({ buf: brown, t, d: heavy ? 0.7 : 0.25, gain: heavy ? 0.9 : 0.4, dest: d, filter: 'lowpass', f: 400, verbAmt: 0.2 });
  }
  function rumble({ dur = 2.5 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', 0);
    noise({ buf: brown, t, a: 0.6, d: dur, gain: 0.9, dest: d, filter: 'lowpass', f: 160, rate: 0.5 });
  }
  function beamCharge({ pan = 0, dur = 1 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    tone({ type: 'sawtooth', f: 90, f2: 440, t, a: dur * 0.9, d: 0.1, gain: 0.08, dest: d, fEnd: dur });
    tone({ type: 'sine', f: 180, f2: 880, t, a: dur * 0.9, d: 0.1, gain: 0.08, dest: d, fEnd: dur });
  }
  function beamFire({ pan = 0, dur = 1.2 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    noise({ t, a: 0.01, d: dur, gain: 0.35, dest: d, filter: 'bandpass', f: 1200, q: 0.6, shaper: softCurve, verbAmt: 0.3 });
    tone({ type: 'sawtooth', f: 110, t, a: 0.01, d: dur, gain: 0.12, dest: d });
  }
  function fireball({ pan = 0 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    noise({ buf: brown, t, a: 0.03, d: 0.4, gain: 0.5, dest: d, filter: 'lowpass', f: 900, f2: 300 });
  }

  // ── movement ────────────────────────────────────────────────────────────────
  function step(pan) { if (!ok()) return; noise({ t: now(), d: 0.03, gain: 0.22, dest: out('sfx', pan), filter: 'lowpass', f: 900 }); }
  function jump() { if (!ok()) return; noise({ t: now(), a: 0.01, d: 0.12, gain: 0.12, dest: out('sfx', 0), filter: 'bandpass', f: 600, f2: 1600, q: 1 }); }
  function land(hard) {
    if (!ok()) return; const t = now(); const d = out('sfx', 0);
    noise({ buf: brown, t, d: hard ? 0.18 : 0.08, gain: hard ? 0.7 : 0.45, dest: d, filter: 'lowpass', f: 500 });
  }
  function dash() {
    if (!ok()) return; const t = now(); const d = out('sfx', 0);
    noise({ t, a: 0.005, d: 0.2, gain: 0.35, dest: d, filter: 'bandpass', f: 500, f2: 3000, q: 0.9 });
    tone({ type: 'sine', f: 200, f2: 700, t, a: 0.005, d: 0.12, gain: 0.1, dest: d });
  }
  function flip() { if (!ok()) return; noise({ t: now(), a: 0.02, d: 0.25, gain: 0.18, dest: out('sfx', 0), filter: 'bandpass', f: 1200, f2: 500, q: 1.5 }); }
  // a read dodge: the air torn backwards past you, then a thin high ring
  function dodgeRead() {
    if (!ok()) return; const t = now(); const d = out('sfx', 0);
    noise({ t, a: 0.08, d: 0.06, gain: 0.32, dest: d, filter: 'bandpass', f: 4200, f2: 900, q: 1.2 });
    tone({ type: 'sine', f: 2600, f2: 2400, t: t + 0.02, a: 0.004, d: 0.5, gain: 0.05, dest: d });
    tone({ type: 'sine', f: 3900, f2: 3700, t: t + 0.02, a: 0.004, d: 0.35, gain: 0.03, dest: d });
    tone({ type: 'sine', f: 90, f2: 45, t, a: 0.005, d: 0.25, gain: 0.2, dest: d });
  }
  function wallKick() { if (!ok()) return; const t = now(); const d = out('sfx', 0); noise({ buf: brown, t, d: 0.1, gain: 0.4, dest: d, filter: 'lowpass', f: 700 }); crack({ t, gain: 0.2, dest: d, f: 3000 }); }

  // ═════════════════════════════════════════════════════════════════════════
  //  FLOW — the wall
  // ═════════════════════════════════════════════════════════════════════════
  function flowEnd(count) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    // sheathe: two clicks and a long ring
    crack({ t, gain: 0.35, dest: d, f: 4000, d: 0.01 });
    crack({ t: t + 0.09, gain: 0.5, dest: d, f: 2500, d: 0.015 });
    tone({ type: 'triangle', f: 330, f2: 200, t: t + 0.09, a: 0.001, d: 0.05, gain: 0.25, dest: d });
    ring({ f: 880, t: t + 0.09, gain: 0.1, d: 2, dest: d, verbAmt: 1, partials: [1, 2, 3.01, 4.2] });
    const ch = [0, 7, 12, 16, 19];
    for (let i = 0; i < Math.min(5, 1 + Math.floor(count / 4)); i++)
      tone({ type: 'sine', f: 440 * Math.pow(2, ch[i] / 12), t: t + 0.12 + i * 0.05, a: 0.01, d: 1.6, gain: 0.05, dest: d, verbAmt: 0.8 });
    noise({ t: t + 0.05, a: 0.02, d: 0.35, gain: 0.2, dest: d, filter: 'bandpass', f: 400, f2: 3000, q: 0.8 });
    unmuffle(0.7);
  }

  // ═════════════════════════════════════════════════════════════════════════
  //  THE DEBT — gathering and release
  // ═════════════════════════════════════════════════════════════════════════
  let gather = null;
  function gatherStart() {
    if (!ok()) return;
    gatherStop(true);
    const t = now(); const d = out('sfx', 0);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + 0.5);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(160, t); lp.frequency.exponentialRampToValueAtTime(3200, t + 3); lp.Q.value = 6;
    const oscs = [55, 55.4, 82.4, 110.2, 164.8].map((f, i) => {
      const o = ctx.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'square'; o.frequency.value = f;
      o.frequency.linearRampToValueAtTime(f * 1.06, t + 3);
      o.connect(lp); o.start(t); return o;
    });
    const nz = ctx.createBufferSource(); nz.buffer = white; nz.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.setValueAtTime(400, t); nf.frequency.exponentialRampToValueAtTime(6000, t + 3);
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.09, t + 2.5);
    nz.connect(nf); nf.connect(ng); ng.connect(d); nz.start(t);
    lp.connect(g); g.connect(d);
    gather = { g, ng, oscs, nz, t0: t, beat: 0 };
    muffle(500, 0.3);
  }
  function gatherTick(held) { // heartbeat that quickens as the charge deepens
    if (!gather || !ok()) return;
    const period = Math.max(0.2, 0.55 - held * 0.12);
    if (now() - gather.t0 - gather.beat >= period) {
      gather.beat = now() - gather.t0;
      const t = now(); const d = out('sfx', 0);
      sub({ t, f: 70, f2: 35, d: 0.14, gain: 0.7, dest: d });
      sub({ t: t + 0.12, f: 60, f2: 30, d: 0.12, gain: 0.45, dest: d });
    }
  }
  function gatherStop(silent) {
    if (!gather) return;
    const t = now();
    const { g, ng, oscs, nz } = gather;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + (silent ? 0.02 : 0.05));
    ng.gain.cancelScheduledValues(t); ng.gain.setValueAtTime(ng.gain.value, t); ng.gain.linearRampToValueAtTime(0.0001, t + 0.03);
    oscs.forEach((o) => o.stop(t + 0.1)); nz.stop(t + 0.1);
    gather = null;
  }
  function releaseLevel(level) { chargeTick(level + 1); }
  function release({ power = 1 }) {
    if (!ok()) return;
    gatherStop(true);
    const HUSH = 0.16;
    hush(HUSH);
    const t = now() + HUSH + 0.005;
    const d = out('sfx', 0);
    // the drop
    crack({ t, gain: 1, dest: d, f: 1800, d: 0.08 });
    sub({ t, f: 95, f2: 24, d: 1.6 + power * 0.2, gain: 1.2, dest: d });
    noise({ buf: brown, t, a: 0.004, d: 2.2, gain: 1.2, dest: d, filter: 'lowpass', f: 6000, f2: 120, q: 0.9, shaper: hardCurve, verbAmt: 0.5, fTime: 1.6 });
    noise({ t, a: 0.002, d: 0.6, gain: 0.7, dest: d, filter: 'bandpass', f: 5000, f2: 300, q: 0.6, verbAmt: 0.6 });
    // a steel chord that hangs in the air
    const chord = [0, 7, 12, 15, 19, 24];
    chord.slice(0, 3 + Math.min(3, Math.floor(power))).forEach((s, i) => {
      ring({ f: 330 * Math.pow(2, s / 12), t: t + i * 0.012, gain: 0.14, d: 3.2, dest: d, verbAmt: 1.1, partials: [1, 2.01, 3.02] });
    });
    // world stays under water for a moment, then floods back
    muffle(300, 0.01);
    setTimeout(() => unmuffle(1.4), 900);
  }
  function releaseSlash(i) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', rand(-0.6, 0.6));
    crack({ t, gain: 0.8, dest: d, f: 3000 + i * 300, d: 0.025 });
    noise({ t, a: 0.003, d: 0.22, gain: 0.55, dest: d, filter: 'bandpass', f: 5000, f2: 500, q: 1.2, verbAmt: 0.4 });
    sub({ t, f: 130, f2: 40, d: 0.2, gain: 0.7, dest: d });
  }

  // ── streak ─────────────────────────────────────────────────────────────────
  function tierUp(tier) {
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    taiko(t, 0.55); taiko(t + 0.12, 0.4);
    const arp = [0, 5, 7, 12, 17, 19, 24];
    for (let i = 0; i < 4; i++) tone({ type: 'sine', f: 523 * Math.pow(2, (arp[(i + tier) % arp.length]) / 12), t: t + 0.05 + i * 0.06, a: 0.005, d: 1.2, gain: 0.07, dest: d, verbAmt: 0.9 });
  }
  function taiko(t, g = 1, pan = 0) {
    if (!ok()) return;
    const d = out('sfx', pan);
    sub({ t, f: 140, f2: 55, d: 0.35, gain: 0.9 * g, dest: d });
    noise({ buf: brown, t, d: 0.18, gain: 0.5 * g, dest: d, filter: 'lowpass', f: 600 });
    crack({ t, gain: 0.15 * g, dest: d, f: 2000, d: 0.01 });
  }
  function waveStart() { if (!ok()) return; const t = now(); taiko(t, 1); taiko(t + 0.18, 0.8); taiko(t + 0.3, 1.1); }
  function ui() { if (!ok()) return; tone({ type: 'sine', f: 1320, t: now(), a: 0.002, d: 0.1, gain: 0.06, dest: out('sfx', 0) }); }

  function _force(v) { force = v; }
  function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : Settings.get('volume'); }
  function setVolume(v) { Settings.set('volume', v); if (master && !muted) master.gain.value = v; }

  return {
    init, _force, _measure, setPulse, get started() { return started; }, get muted() { return muted; }, setMuted, setVolume, now,
    muffle, unmuffle, hush, tickAmbience, taiko,
    parry, whiff, rust, block, swing, slashHit, chargeTick, iaiRelease, delayedCut,
    hurt, breakCharge, death, glint, enemySwing, gunshot, barrageCharge, reflect, enemyHit, stagger, enemyDeath,
    thunderWarn, thunder, explosion, whistle, debrisBreak, rumble, beamCharge, beamFire, fireball,
    step, jump, land, dash, flip, wallKick, dodgeRead, flowEnd,
    gatherStart, gatherTick, gatherStop, releaseLevel, release, releaseSlash, tierUp, waveStart, ui,
  };
})();
