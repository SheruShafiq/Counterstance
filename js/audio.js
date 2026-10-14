// ─── Counterstance · synthesized sound ───────────────────────────────────────
// Everything is generated at runtime with WebAudio. No samples.
// Two buses: `sfx` (the player's own sounds — never muffled) and `world`
// (enemies, weather, ambience) which runs through a low-pass that closes during
// Flow and Release so the player's answers cut through a hushed world.
'use strict';

const Sound = (() => {
  let ctx = null;
  let master, comp, limiter, sfx, world, worldLP, verb, verbSend, duck;
  let white, pink, brown, verbBuf = null, exciter = null, probe = null, probeBuf = null;
  let rainNode = null, rainGain = null, droneGain = null;
  let started = false;
  let muted = false, away = false;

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

  const curves = new Map(); // made once per drive and shared (a shaper copies its curve): every thump and glue chain made a fresh one
  function distCurve(k) {
    if (curves.has(k)) return curves.get(k);
    const c = mkCurve(k); if (curves.size < 48) curves.set(k, c); return c;
  }
  function mkCurve(k) {
    const n = 2048, c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return c;
  }
  let hardCurve, softCurve;

  function init() {
    // iOS gives a web page the 'ambient' audio session, which the silent switch mutes: on a phone set to silent the whole game
    // was quiet (the user, 2026-10-05: "with silent mode on iPhone makes no sound"). 'playback' keeps it playing; Settings →
    // Audio → "Mute with the silent switch" gives the switch back (and lets other apps' music mix in). init() runs on every
    // press, so a change applies at once. (Safari 16.4+; elsewhere navigator.audioSession doesn't exist.)
    try { if (navigator.audioSession) navigator.audioSession.type = Settings.get('silentMutes') ? 'ambient' : 'playback'; } catch (e) { /* not this browser */ }
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    // Leaving the app stops the sound (the user, 2026-10-05: with the 'playback' session "it keeps playing after I exit the app
    // too"): hidden or put away, the audio sleeps; back on screen, it wakes.
    const sleep = () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); });
    window.addEventListener('pagehide', sleep);
    buildGraph();
    started = true;
    startAmbience();
    deepPrepare(); bedPrepare(); // (the new sounds' takes and the fight bed, if Try options has them on: CS-228)
  }
  function buildGraph() {
    master = ctx.createGain(); master.gain.value = muted || away ? 0 : Settings.get('volume');
    duck = ctx.createGain(); duck.gain.value = 1;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.18;
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.attack.value = 0.001; limiter.release.value = 0.08;
    master.connect(duck); duck.connect(comp); comp.connect(limiter); limiter.connect(ctx.destination);
    // phones: a missing-fundamental exciter. A phone speaker can't play the 24-70 Hz subs every hit's weight lives
    // in, so their 2nd-4th harmonics are made in parallel and the ear fills the fundamental back in.
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches && !(ctx instanceof OfflineAudioContext)) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 70; bp.Q.value = 0.7;
      const ws = ctx.createWaveShaper(); ws.curve = distCurve(8);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      const g = ctx.createGain(); g.gain.value = 0.35;
      duck.connect(bp); bp.connect(ws); ws.connect(hp); hp.connect(lp); lp.connect(g); g.connect(limiter); exciter = g;
    }

    sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(master);
    world = ctx.createGain(); world.gain.value = 1;
    worldLP = ctx.createBiquadFilter(); worldLP.type = 'lowpass'; worldLP.frequency.value = 20000; worldLP.Q.value = 0.9;
    world.connect(worldLP); worldLP.connect(master);

    verb = ctx.createConvolver(); if (!verbBuf || verbBuf.sampleRate !== ctx.sampleRate) verbBuf = makeImpulse(3.2, 3.2); verb.buffer = verbBuf; // made once per rate (offline renders rebuild the graph)
    verbSend = ctx.createGain(); verbSend.gain.value = 0.55;
    verbSend.connect(verb); verb.connect(master);

    white = makeNoise('white'); pink = makeNoise('pink'); brown = makeNoise('brown', 4);
    hardCurve = distCurve(40); softCurve = distCurve(6);
  }

  // Test hook: render a sound offline and report its level (peak / RMS in dBFS)
  // Test hooks: render a sound offline through the whole chain. _render returns the AudioBuffer (the Sound Lab, dev/lab/,
  // draws and plays it; dev/refs-analysis/render_sounds.mjs saves it); _measure returns its levels. Neither changes a sound.
  // (the pre-roll, 2026-10-12, CS-230: an offline render's master compressor starts clamped, so a sound made on the render's first sample
  // lost up to 26 dB in its first 20 ms: through this hook today's swing measured 20 dB under itself and the deep hit 6 dB under today's,
  // and the new sounds of 2026-10-09 were level-matched on those numbers. The sound now starts `preroll` seconds in, on a settled chain,
  // and the buffer returned starts there; preroll 0 is the old behaviour)
  async function _render(fn, seconds = 2, { rate = 44100, raw = false, preroll = 0.25 } = {}) { // raw: the master's compressor and limiter left out
    const saved = { ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force };
    const k = Math.round(preroll * rate / 128) * 128, off = new OfflineAudioContext(2, Math.ceil(rate * seconds) + k, rate);
    ctx = off; buildGraph(); started = true; force = true;
    if (raw) { duck.disconnect(); duck.connect(ctx.destination); }
    const offG = { ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force };
    const put = (g) => ({ ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force } = g);
    put(saved); // the game's own graph is back while the render runs, so a live sound can't land in it
    const go = () => { put(offG); try { fn(); } finally { put(saved); } };
    if (!k) { go(); return off.startRendering(); }
    let err = null; off.suspend(k / rate).then(() => { try { go(); } catch (e) { err = e; } off.resume(); }); // (a sound that throws still lets the render finish; the error is thrown after)
    const full = await off.startRendering(); if (err) throw err; const b = new AudioBuffer({ numberOfChannels: 2, length: full.length - k, sampleRate: rate });
    for (let ch = 0; ch < 2; ch++) b.copyToChannel(full.getChannelData(ch).subarray(k), ch);
    return b;
  }
  async function _measure(fn, seconds = 2) {
    const buf = await _render(fn, seconds);
    const d = buf.getChannelData(0);
    let peak = 0, sum = 0, early = 0;
    for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += v * v; if (i < 4410) early = Math.max(early, v); }
    const db = (x) => +(20 * Math.log10(x + 1e-9)).toFixed(1);
    return { peak: db(peak), rms: db(Math.sqrt(sum / d.length)), first100ms: db(early) };
  }

  // A whole stretch of play rendered offline (CS-183): `events` are [seconds, fn] pairs, each fn run at its time on an offline copy
  // of the graph (the render pauses at each moment, the sounds are made, it goes on). It returns the audio, how long the render
  // took (ms, the audio thread's cost) and any sample that wasn't a number. `events` empty measures the pauses alone.
  async function _renderTimeline(events, seconds = 4, { raw = false } = {}) { // (raw: the master's compressor and limiter left out, to measure what they take)
    const SWAP = () => ({ ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force });
    const put = (g) => ({ ctx, master, duck, comp, limiter, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force } = g);
    const live = SWAP(), off = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
    ctx = off; buildGraph(); if (raw) { duck.disconnect(); duck.connect(ctx.destination); } started = true; force = true; const offG = SWAP(); put(live);
    const q = 128 / 44100, groups = new Map();
    for (const [t, fn] of events) { const k = Math.max(1, Math.round(t / q)); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(fn); }
    let made = 0, threw = 0;
    for (const [k, fns] of groups) off.suspend(k * q).then(() => { put(offG); try { for (const f of fns) { try { f(); made++; } catch (e) { threw++; } } } finally { put(live); } off.resume(); });
    const t0 = performance.now(), buf = await off.startRendering(), ms = performance.now() - t0;
    let bad = 0, peak = 0; for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) { const v = d[i]; if (!Number.isFinite(v)) bad++; else if (Math.abs(v) > peak) peak = Math.abs(v); } }
    return { buf, ms, seconds, made, threw, bad, peak: +(20 * Math.log10(peak + 1e-9)).toFixed(1), groups: groups.size };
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
    if (verbAmt) { const s = ctx.createGain(); s.gain.value = verbAmt * wetK; g.connect(s); s.connect(verbSend); }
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
    if (verbAmt) { const sd = ctx.createGain(); sd.gain.value = verbAmt * wetK; g.connect(sd); sd.connect(verbSend); }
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

  // ── the heavy toolkit (Fire Force, read off the spectrogram of the user's compilation) ──
  // A falling tone: a big hit is a pitch that plunges from ~3 kHz to ~40 Hz in half a second.
  function chirp({ t = now(), f0 = 2800, f1 = 40, d = 0.5, gain = 0.6, dest, type = 'triangle', shaper = softCurve, verbAmt = 0 }) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + d * 0.6);
    const ws = ctx.createWaveShaper(); ws.curve = shaper;
    const g = ctx.createGain(); env(g, t, 0.002, gain, d);
    o.connect(ws); ws.connect(g); g.connect(dest);
    if (verbAmt) { const s = ctx.createGain(); s.gain.value = verbAmt; g.connect(s); s.connect(verbSend); }
    o.start(t); o.stop(t + d + 0.05);
  }
  // The long rumble after: highs die first, the lows hang on for seconds.
  function tail({ t = now(), d = 2, gain = 0.5, dest, f = 2400 }) {
    noise({ buf: brown, t, a: 0.01, d, gain, dest, filter: 'lowpass', f, f2: 45, fTime: d * 0.9, shaper: softCurve, verbAmt: 0.35 });
  }
  // Fire crackle: a scatter of tiny bright cracks.
  function crackle({ t = now(), d = 0.4, n = 10, gain = 0.2, dest }) {
    for (let i = 0; i < n; i++) crack({ t: t + Math.random() * d * Math.random(), gain: gain * (0.3 + Math.random() * 0.7), dest, f: 1500 + Math.random() * 5500, d: 0.003 + Math.random() * 0.01 });
  }
  // Speed, the Fire Force way: noise through a comb filter (a short delay fed back on
  // itself), which rings as a pitched, flanged whoosh. Sweep the delay and the pitch moves.
  // (The first version stacked distorted saws; the user disliked it: it read as harsh.)
  function flange({ t = now(), d = 0.3, f0 = 600, f1 = 300, gain = 0.3, dest, fb = 0.82, shape = 'decay', buf = white, hp = 180 }) {
    const s = ctx.createBufferSource(); s.buffer = buf;
    const dl = ctx.createDelay(0.05);
    dl.delayTime.setValueAtTime(1 / f0, t); dl.delayTime.exponentialRampToValueAtTime(1 / Math.max(20, f1), t + d);
    const loop = ctx.createGain(); loop.gain.value = fb;
    const mix = ctx.createGain(); mix.gain.value = 0.5;
    const hi = ctx.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = hp;
    const g = ctx.createGain();
    if (shape === 'swell') { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + d * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + d); }
    else env(g, t, 0.003, gain, d);
    s.connect(mix); s.connect(dl); dl.connect(loop); loop.connect(dl); dl.connect(mix);
    mix.connect(hi); hi.connect(g); g.connect(dest);
    s.start(t, Math.random()); s.stop(t + d + 0.1);
  }
  // Kept as a name: a rising flanged roar with a sub under it, for breaks and launches.
  function jet({ t = now(), d = 0.6, f0 = 150, glide = 1.3, gain = 0.2, dest }) {
    flange({ t, d, f0: f0 * 2, f1: f0 * 2 * glide * 1.6, gain: gain * 1.6, dest, shape: 'swell', buf: pink, fb: 0.85 });
    tone({ type: 'sine', f: f0 * 0.4, f2: f0 * 0.4 * glide, t, a: 0.01, d, gain: gain * 1.1, dest });
  }
  // The deathly growl: a ~60 Hz buzz with its whole ladder of harmonics, steady and
  // sinking, under noise (the compilation's opening, 2.3-4.9 s). A loop set every frame.
  let drA = null, drB, drF, drG, drN;
  function diveDrone(v) {
    if (!ctx || !started) return;
    if (!drA) {
      drF = ctx.createBiquadFilter(); drF.type = 'lowpass'; drF.frequency.value = 400; drF.Q.value = 0.9;
      const ws = ctx.createWaveShaper(); ws.curve = softCurve;
      drG = ctx.createGain(); drG.gain.value = 0;
      drA = ctx.createOscillator(); drA.type = 'sawtooth'; drA.frequency.value = 62;
      drB = ctx.createOscillator(); drB.type = 'sawtooth'; drB.frequency.value = 62.4;
      drA.connect(drF); drB.connect(drF); drF.connect(ws); ws.connect(drG); drG.connect(sfx); drA.start(); drB.start();
      const n = ctx.createBufferSource(); n.buffer = brown; n.loop = true;
      const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 500;
      drN = ctx.createGain(); drN.gain.value = 0; n.connect(nf); nf.connect(drN); drN.connect(sfx); n.start();
    }
    const t = now(), on = !muted && v > 0;
    glide(drG.gain, on ? Math.min(0.35, 0.08 + v * 0.004) : 0, t, on ? 0.08 : 0.02);
    glide(drN.gain, on ? Math.min(0.5, 0.1 + v * 0.006) : 0, t, on ? 0.08 : 0.02);
    const f = 62 - Math.min(10, v * 0.06);
    glide(drA.frequency, f, t, 0.1); glide(drB.frequency, f * 1.007, t, 0.1);
    glide(drF.frequency, Math.min(2400, 300 + v * 22), t, 0.1);
  }
  // An explosion (the compilation, 22.9 s): everything at once, then a sub boom that
  // HOLDS for a second or two, fluttering, while the highs close off above it.
  function explode({ t = now(), size = 0.5, dest }) {
    const s = size, hold = 0.6 + s * 1.4;
    crack({ t, gain: 0.9, dest, f: 1800, d: 0.04 });
    noise({ t, a: 0.001, d: 0.3, gain: 0.6, dest, filter: 'lowpass', f: 9000, f2: 800, fTime: 0.3, shaper: hardCurve });
    const flut = ctx.createGain(); flut.gain.value = 0.55;                   // the flutter: a fast tremolo on the boom
    const lfo = ctx.createOscillator(); lfo.frequency.value = 26 + Math.random() * 8;
    const lg = ctx.createGain(); lg.gain.value = 0.45; lfo.connect(lg); lg.connect(flut.gain);
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(34, t + hold);
    const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.9 + s * 0.4, t + 0.01);
    og.gain.setValueAtTime(0.9 + s * 0.4, t + hold * 0.6); og.gain.exponentialRampToValueAtTime(0.0001, t + hold);
    o.connect(og); og.connect(flut); flut.connect(dest);
    o.start(t); lfo.start(t); o.stop(t + hold + 0.05); lfo.stop(t + hold + 0.05);
    noise({ buf: brown, t, a: 0.005, d: hold * 1.3, gain: 0.6 + s * 0.3, dest, filter: 'lowpass', f: 8000, f2: 150, fTime: hold, shaper: softCurve, verbAmt: 0.4 });
    crackle({ t: t + 0.05, d: hold * 1.5, n: Math.floor(10 + s * 30), gain: 0.28, dest });
  }
  // A reverse swell: rushing up into a hit, cut dead at the moment of impact.
  function swell({ t = now(), d = 0.4, gain = 0.3, dest }) {
    const s = ctx.createBufferSource(); s.buffer = pink;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(7000, t + d);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + d); g.gain.setValueAtTime(0, t + d + 0.001);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + d + 0.02);
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(320, t + d);
    const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(gain * 0.6, t + d); og.gain.setValueAtTime(0, t + d + 0.001);
    o.connect(og); og.connect(dest); o.start(t); o.stop(t + d + 0.02);
  }
  // The slam: every band at once, then the drop, the sub, the crackle and the long tail.
  function slam({ t = now(), size = 0.5, dest }) {
    const s = size;
    crack({ t, gain: 0.9, dest, f: 2200, d: 0.03 });
    noise({ t, a: 0.001, d: 0.14 + s * 0.1, gain: 0.5, dest, filter: 'bandpass', f: 1400, f2: 250, q: 0.8, shaper: hardCurve });
    chirp({ t, f0: 2600 + s * 900, f1: 36, d: 0.35 + s * 0.35, gain: 0.5 + s * 0.35, dest, verbAmt: 0.3 });
    sub({ t, f: 100, f2: 24, d: 0.4 + s * 0.6, gain: 0.7 + s * 0.4, dest });
    tail({ t: t + 0.02, d: 0.8 + s * 2.4, gain: 0.35 + s * 0.35, dest });
    crackle({ t, d: 0.3 + s * 0.7, n: Math.floor(5 + s * 22), gain: 0.25, dest });
  }
  // The slide's scrape: a loop that follows your speed.
  let scrG = null, scrF;
  function slideScrape(v) {
    if (!ctx || !started) return;
    if (!scrG) {
      const s = ctx.createBufferSource(); s.buffer = pink; s.loop = true;
      scrF = ctx.createBiquadFilter(); scrF.type = 'bandpass'; scrF.Q.value = 1.4; scrF.frequency.value = 900;
      scrG = ctx.createGain(); scrG.gain.value = 0; s.connect(scrF); scrF.connect(scrG); scrG.connect(sfx); s.start();
    }
    const t = now();
    glide(scrG.gain, muted || v <= 0 ? 0 : Math.min(0.32, 0.05 + v * 0.016), t, v <= 0 ? 0.05 : 0.04);
    glide(scrF.frequency, 500 + v * 110, t, 0.05);
    if (v > 6 && ok() && Math.random() < 0.25) crack({ t, gain: 0.05 + Math.random() * 0.08, dest: out('sfx', (Math.random() - 0.5) * 0.4), f: 3000 + Math.random() * 4000, d: 0.004 });
  }

  let wetK = 1; // the echo on the sound being made (say() sets it for the new sounds)
  let force = false; // test hook: schedule sounds even while the context is suspended
  const ok = () => started && !muted && ctx && (ctx.state === 'running' || force);

  // ── world muffling (Flow / Release / Hurt) ──────────────────────────────────
  function muffle(freq, time = 0.12) {
    if (!ctx || realSfx) return; if (bakeCap) { bakeCap.unsafe = true; return; } // (nor muffles it)
    const t = now();
    worldLP.frequency.cancelScheduledValues(t);
    worldLP.frequency.setValueAtTime(worldLP.frequency.value, t);
    worldLP.frequency.exponentialRampToValueAtTime(freq, t + time);
  }
  function unmuffle(time = 0.5) { muffle(20000, time); }
  // The mix put back (the user, 2026-10-02: "constant audio loss, at extreme moments my audio stops working"). Found: dying muffles
  // the world to 260 Hz and nothing on the way back into play lifted it (only the title and unpausing did), so after a death and a
  // retry the enemies, the weather and every world sound stayed smothered. Now every start restores it, and a watchdog does too if
  // the master duck stays down (a hush is never longer than half a second) or the world stays muffled in plain play, and it wakes
  // an audio context the browser suspended or interrupted.
  function restoreMix() {
    if (!ctx) return; const t = now();
    for (const p of [duck.gain, world.gain]) { p.cancelScheduledValues(t); p.setValueAtTime(Math.max(0.0001, p.value), t); p.linearRampToValueAtTime(1, t + 0.15); }
    worldLP.frequency.cancelScheduledValues(t); worldLP.frequency.setValueAtTime(Math.max(20, worldLP.frequency.value), t); worldLP.frequency.exponentialRampToValueAtTime(20000, t + 0.3);
    restores++;
  }
  let lowT = 0, lpT = 0, restores = 0, stalls = 0, heals = 0, checkAt = 0, lastCt = 0;
  // Two ways Web Audio goes silent for good, checked once a second (CS-183): the clock stops while the context says it's running
  // (the audio thread choked: a suspend and resume restarts the output), or a sample that isn't a number reaches the master's
  // compressor, whose state then stays not-a-number and mutes everything (a fresh compressor and limiter fix it).
  function healMaster() {
    const c2 = ctx.createDynamicsCompressor(), l2 = ctx.createDynamicsCompressor();
    for (const [a, b] of [[c2, comp], [l2, limiter]]) for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) a[k].value = b[k].value;
    try { duck.disconnect(comp); comp.disconnect(); limiter.disconnect(); if (exciter) exciter.disconnect(limiter); } catch (e) {}
    comp = c2; limiter = l2; duck.connect(comp); comp.connect(limiter); limiter.connect(ctx.destination); if (exciter) exciter.connect(limiter);
    if (probe) limiter.connect(probe); heals++;
  }
  function watch() {
    const w = performance.now(); if (w < checkAt) return; const dw = checkAt ? (w - checkAt + 1000) / 1000 : 0; checkAt = w + 1000;
    if (ctx.state === 'running' && dw > 0.9 && dw < 5 && ctx.currentTime - lastCt < 0.2 * dw) { stalls++; ctx.suspend().then(() => ctx.resume()).catch(() => {}); }
    lastCt = ctx.currentTime;
    if (!probe) { probe = ctx.createAnalyser(); probe.fftSize = 512; probeBuf = new Float32Array(512); limiter.connect(probe); }
    probe.getFloatTimeDomainData(probeBuf); for (let i = 0; i < 512; i++) if (!Number.isFinite(probeBuf[i])) { healMaster(); break; }
  }
  function guard(dt, playing, quietOk) {
    if (!ctx || ctx instanceof OfflineAudioContext) return;
    if ((ctx.state === 'suspended' || ctx.state === 'interrupted') && started && !muted) ctx.resume().catch(() => {});
    // Silent while another window has the focus (the user, 2026-10-12: "Everytime you are working in the bg on the game I keep
    // hearing the rain/ambience in my headphones": the game open in an agent's browser pane, never focused, played the rain and
    // the parries into theirs). A glide, not a cut; Settings → Audio → "Mute when not focused" turns it off.
    const a = Settings.get('muteAway') && !document.hasFocus();
    if (a !== away) { away = a; if (master && !muted) master.gain.setTargetAtTime(a ? 0 : Settings.get('volume'), ctx.currentTime, 0.06); }
    if (started && !muted) watch();
    if (!playing) { lowT = lpT = 0; return; }
    lowT = duck.gain.value < 0.5 ? lowT + dt : 0; lpT = !quietOk && worldLP.frequency.value < 5000 ? lpT + dt : 0;
    if (lowT > 1.5 || lpT > 4) { restoreMix(); lowT = lpT = 0; }
  }
  // A dip, not a silence (the second look, 2026-09-28: the Kagura clip's "silences" are ~25 dB dips under a bed that never
  // stops; its one true silence is ~0.1 s). The mix drops to `depth`; `silent` makes only its last moment truly silent.
  function dip(seconds, depth = 0.06, silent = 0) {
    if (!ctx || realSfx) return; if (bakeCap) { bakeCap.unsafe = true; return; }
    const t = now();
    duck.gain.cancelScheduledValues(t);
    duck.gain.setValueAtTime(duck.gain.value, t);
    duck.gain.linearRampToValueAtTime(depth, t + 0.015);
    if (silent > 0) { duck.gain.setValueAtTime(depth, t + seconds - silent); duck.gain.linearRampToValueAtTime(0.0001, t + seconds - silent + 0.01); }
    duck.gain.setValueAtTime(silent > 0 ? 0.0001 : depth, t + seconds);
    duck.gain.linearRampToValueAtTime(1, t + seconds + 0.004);
  }
  function hush(seconds) { // total silence — the breath before the boom
    if (!ctx || realSfx) return; if (bakeCap) { bakeCap.unsafe = true; return; } // a partner's replayed moment never silences your mix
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
    const v = Settings.get('rain') ?? 0.3; // the hiss was too loud (the user): it has its own level now, and 0 is off
    rainGain.gain.linearRampToValueAtTime(0.09 * v, now() + 2);
    droneGain.gain.linearRampToValueAtTime(0.25 * Math.min(1, v * 1.5), now() + 2);
  }
  function setAmbience(v) {
    if (!ctx || !rainGain) return; const t = now();
    rainGain.gain.setTargetAtTime(0.09 * v, t, 0.2); droneGain.gain.setTargetAtTime(0.25 * Math.min(1, v * 1.5), t, 0.2);
  }
  // Co-op: your partner's sounds (replayed from their machine) go through their own, quieter pair of
  // buses. Sitting side by side you hear their laptop too, so at full level everything doubles.
  let pSfx = null, pWorld = null, realSfx = null, realWorld = null;
  function partner(on, gain = 1) {
    if (!ctx) return;
    if (on) {
      if (realSfx) return;
      if (!pSfx || pSfx.context !== ctx) { pSfx = ctx.createGain(); pSfx.connect(sfx); pWorld = ctx.createGain(); pWorld.connect(world); }
      pSfx.gain.value = pWorld.gain.value = gain;
      realSfx = sfx; realWorld = world; sfx = pSfx; world = pWorld;
    } else if (realSfx) { sfx = realSfx; world = realWorld; realSfx = realWorld = null; }
  }
  // ── the abilities (abilities.js): each its own voice ──
  function abilityOpen() { if (!ok()) return; const t = now(), d = out('sfx', 0); tone({ type: 'sine', f: 520, f2: 780, t, a: 0.01, d: 0.12, gain: 0.05, dest: d }); noise({ t, a: 0.01, d: 0.1, gain: 0.04, dest: d, filter: 'highpass', f: 5000 }); }
  function abilityTick(i = 0) { if (!ok()) return; const t = now(); tone({ type: 'triangle', f: 700 + (i % 6) * 90, t, a: 0.002, d: 0.05, gain: 0.04, dest: out('sfx', 0) }); }
  function abilityBegin(id) { if (!ok()) return; const t = now(), d = out('sfx', 0), f = { heal: 660, revive: 523, shield: 880, lance: 392, launch: 330, surge: 440 }[id] || 500; tone({ type: 'sine', f, f2: f * 1.5, t, a: 0.02, d: 0.25, gain: 0.07, dest: d, verbAmt: 0.4 }); }
  function abilityPour(w = 1, id = '') { if (!ok()) return; const t = now(), base = { heal: 660, lance: 392, launch: 330 }[id] || 500; tone({ type: 'sine', f: base * Math.pow(2, Math.min(24, w) / 24), t, a: 0.003, d: 0.1, gain: 0.035, dest: out('sfx', 0) }); }
  function abilityHeal(w = 1) { // a rising chord of glass, bigger with the Weight
    if (!ok()) return; const t = now(), d = out('sfx', 0), g = Math.min(0.1, 0.05 + w * 0.004);
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone({ type: 'sine', f, t: t + i * 0.05, a: 0.01, d: 0.9, gain: g * (1 - i * 0.15), dest: d, verbAmt: 0.8 }));
    noise({ t, a: 0.05, d: 0.5, gain: 0.05, dest: d, filter: 'bandpass', f: 6000, f2: 9000, q: 3, verbAmt: 0.6 });
  }
  function abilityRevive() { // a long bell and a breath taken
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    ring({ f: 392, t, gain: 0.14, d: 2.2, dest: d, verbAmt: 0.8, partials: [1, 2.01, 2.76, 4.1] });
    noise({ t: t + 0.1, a: 0.4, d: 0.5, gain: 0.08, dest: d, filter: 'bandpass', f: 900, f2: 2200, q: 1 });
  }
  function abilityShield() { // a flash across: a tight whip and a glassy stop
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.005, d: 0.14, gain: 0.3, dest: d, filter: 'bandpass', f: 1800, f2: 5000, q: 2 });
    tone({ type: 'triangle', f: 1320, t: t + 0.12, a: 0.002, d: 0.4, gain: 0.08, dest: d, verbAmt: 0.5 });
  }
  function abilityLance(w = 1) { // a spear of light: a charged hum that snaps into a long ringing zing
    if (!ok()) return; const t = now(), d = out('sfx', 0), k = Math.min(1, 0.5 + w * 0.03);
    tone({ type: 'sawtooth', f: 2400, f2: 600, t, a: 0.002, d: 0.35, gain: 0.07 * k, dest: d, verbAmt: 0.4 });
    tone({ type: 'sine', f: 96, f2: 48, t, a: 0.003, d: 0.4, gain: 0.3 * k, dest: d });
    noise({ t, a: 0.001, d: 0.25, gain: 0.25 * k, dest: d, filter: 'highpass', f: 3500 });
  }
  function abilityLaunch(w = 1) { // a spring let go: a rising thump
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    tone({ type: 'sine', f: 80, f2: 260, t, a: 0.004, d: 0.3, gain: 0.35, dest: d });
    noise({ buf: brown, t, a: 0.002, d: 0.2, gain: 0.4, dest: d, filter: 'lowpass', f: 400 });
    noise({ t: t + 0.03, a: 0.01, d: 0.3 + w * 0.01, gain: 0.12, dest: d, filter: 'bandpass', f: 900, f2: 3000, q: 1.5 });
  }
  function abilitySurge() { // gold: a low swell that opens into a shimmer
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    tone({ type: 'sawtooth', f: 110, f2: 220, t, a: 0.3, d: 0.8, gain: 0.08, dest: d, verbAmt: 0.5 });
    [880, 1318.5, 1760].forEach((f, i) => tone({ type: 'sine', f, t: t + 0.3 + i * 0.07, a: 0.01, d: 0.8, gain: 0.04, dest: d, verbAmt: 0.8 }));
  }
  function airLunge() { // up at them: a rising tear
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.005, d: 0.18, gain: 0.9, dest: d, filter: 'bandpass', f: 700, f2: 4000, q: 2 });
    tone({ type: 'sine', f: 300, f2: 900, t, a: 0.005, d: 0.16, gain: 0.24, dest: d });
  }
  function flyerDown({ pan = 0 } = {}) { // a flyer hits the roof: a hollow crunch and its robes settling
    if (!ok()) return; const t = now(), d = out('world', pan);
    noise({ buf: brown, t, a: 0.002, d: 0.3, gain: 0.55, dest: d, filter: 'lowpass', f: 500, f2: 120 });
    tone({ type: 'sine', f: 140, f2: 60, t, a: 0.003, d: 0.35, gain: 0.3, dest: d });
    noise({ t: t + 0.05, a: 0.05, d: 0.4, gain: 0.06, dest: d, filter: 'bandpass', f: 2500, q: 1 });
  }
  // ── unique voices for things that were borrowing someone else's (the user: "a unique sfx for everything") ──
  function kneeLand(k = 0.3) { // a fall taken in the legs: a dull thud, the knees giving, a breath knocked out
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ buf: brown, t, a: 0.002, d: 0.22 + k * 0.2, gain: 0.55 + k * 0.3, dest: d, filter: 'lowpass', f: 380 });
    tone({ type: 'sine', f: 95, f2: 50, t, a: 0.003, d: 0.25, gain: 0.3 + k * 0.2, dest: d });
    noise({ t: t + 0.03, a: 0.01, d: 0.07, gain: 0.08 + k * 0.08, dest: d, filter: 'bandpass', f: 1100, q: 2 }); // the joints
    noise({ t: t + 0.08, a: 0.04, d: 0.25, gain: 0.05 + k * 0.06, dest: d, filter: 'bandpass', f: 700, f2: 400, q: 1.2 }); // the breath out
  }
  function titleCut() { // the menu opens: a blade drawn clean, and the city answering low
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.08, d: 0.25, gain: 0.25, dest: d, filter: 'bandpass', f: 1800, f2: 7000, q: 3, verbAmt: 0.5 });
    ring({ f: 2637, t: t + 0.2, gain: 0.07, d: 1.6, dest: d, verbAmt: 0.8, partials: [1, 2.76, 5.4] });
    tone({ type: 'sine', f: 62, f2: 40, t: t + 0.2, a: 0.01, d: 1.6, gain: 0.35, dest: d });
    noise({ buf: brown, t: t + 0.2, a: 0.01, d: 1.4, gain: 0.3, dest: d, filter: 'lowpass', f: 200, verbAmt: 0.6 });
  }
  function lockOn(on = true) { if (!ok()) return; const t = now(), d = out('sfx', 0); if (on) { tone({ type: 'square', f: 1480, t, a: 0.001, d: 0.03, gain: 0.054, dest: d }); tone({ type: 'square', f: 1975, t: t + 0.045, a: 0.001, d: 0.05, gain: 0.054, dest: d }); } else tone({ type: 'square', f: 1200, f2: 800, t, a: 0.001, d: 0.06, gain: 0.045, dest: d }); }
  function lockSwitch() { if (!ok()) return; const t = now(); noise({ t, a: 0.001, d: 0.04, gain: 0.08, dest: out('sfx', 0), filter: 'bandpass', f: 3500, f2: 5000, q: 5 }); }
  function yank({ pan = 0 } = {}) { // the hook bites flesh and hauls: a whip crack and a heavy drag
    if (!ok()) return; const t = now(), d = out('world', pan);
    crack({ t, gain: 0.45, dest: d, f: 3000, d: 0.012 });
    noise({ buf: brown, t: t + 0.02, a: 0.02, d: 0.35, gain: 0.5, dest: d, filter: 'lowpass', f: 600, f2: 150 });
    tone({ type: 'sawtooth', f: 240, f2: 90, t, a: 0.005, d: 0.3, gain: 0.05, dest: d });
  }
  function finisherBeat(i = 0) { // the finisher's cuts: drier, closer and heavier than a string's, a step down each time
    if (!ok()) return; const t = now(), d = out('sfx', 0), f = ([2400, 1900, 1400][i] || 1600) * crand(0.97, 1.03);
    crack({ t, gain: 0.6, dest: d, f: 3500 - i * 500, d: 0.018 });
    noise({ t, a: 0.002, d: 0.09, gain: 0.8, dest: d, filter: 'bandpass', f, f2: f * 0.4, q: 3 });
    noise({ buf: brown, t: t + 0.01, a: 0.002, d: 0.12, gain: 1.05, dest: d, filter: 'lowpass', f: 380 });
    tone({ type: 'sine', f: 110 - i * 15, f2: 55, t, a: 0.002, d: 0.14, gain: 0.75, dest: d });
  }
  // The finisher's kill: a crack and a shing at contact, the mix hanging on one thin ring through the freeze (the
  // vacuum), then a Fire Force drop-boom with a held sub as time comes back, and a long tail.
  function finisherKill(hold = 0.14) {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.9, dest: d, f: 3000, d: 0.025 });
    noise({ t, a: 0.002, d: 0.22, gain: 0.35, dest: d, filter: 'bandpass', f: 1800, f2: 8000, q: 3 });
    ring({ f: 740, t: t + 0.01, gain: 0.14, d: hold + 0.4, dest: d, verbAmt: 0.6, partials: [1, 2.7, 4.4] });
    duckWorld(0.2, Math.max(0.06, hold), 0.35);
    const r = t + Math.max(0.06, hold);
    chirp({ t: r, f0: 2600, f1: 36, d: 0.55, gain: 0.6, dest: d });
    sub({ t: r, f: 90, f2: 24, d: 1.2, gain: 1.0, dest: d });
    noise({ buf: brown, t: r, a: 0.004, d: 2.2, gain: 0.4, dest: d, filter: 'lowpass', f: 900, f2: 60, fTime: 1.5, verbAmt: 0.5 });
  }
  // ── kills of a person (the user, 2026-10-01: "the SFX for both mercy kill and brutal are not great") ──
  function mercyCut() { // one clean cut that doesn't want to be heard: a soft, close draw, no crack, and the room going quiet
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.004, d: 0.16, gain: 0.22, dest: d, filter: 'bandpass', f: 2600, f2: 1200, q: 2.5 });
    noise({ buf: brown, t: t + 0.01, a: 0.004, d: 0.1, gain: 0.35, dest: d, filter: 'lowpass', f: 260 });
    tone({ type: 'sine', f: 196, f2: 185, t: t + 0.02, a: 0.05, d: 1.4, gain: 0.08, dest: d, verbAmt: 0.6 }); // a low, held note under it
    duckWorld(0.35, 0.3, 0.6);
  }
  function mercyRelease() { // what was driving them leaves: a breath out, a thin tone rising out of hearing, a glass bell far off
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.08, d: 0.6, gain: 0.07, dest: d, filter: 'bandpass', f: 600, f2: 380, q: 1.2 }); // the breath
    tone({ type: 'sine', f: 880, f2: 3520, t: t + 0.05, a: 0.15, d: 1.3, gain: 0.035, dest: d, verbAmt: 0.7 }); // the thread, drawn up
    ring({ f: 1568, t: t + 0.25, gain: 0.045, d: 2.2, dest: d, verbAmt: 0.9, partials: [1, 2.4, 3.9], bright: 0.6 });
  }
  function mercyFall() { // the body laid on the roof: a soft, heavy settle, cloth on stone
    if (!ok()) return; const t = now(), d = out('world', 0);
    noise({ buf: brown, t, a: 0.01, d: 0.28, gain: 0.32, dest: d, filter: 'lowpass', f: 300 });
    noise({ t: t + 0.02, a: 0.03, d: 0.35, gain: 0.04, dest: d, filter: 'bandpass', f: 1400, q: 0.8 });
  }
  function brutalTear() { // one of them comes apart: wet tearing, a bone giving, the pieces hitting the roof
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.003, d: 0.32, gain: 0.55, dest: d, filter: 'bandpass', f: 900, f2: 3200, q: 1.6, fTime: 0.25 }); // the tear, opening
    noise({ buf: brown, t, a: 0.002, d: 0.25, gain: 0.7, dest: d, filter: 'lowpass', f: 700, f2: 160 });
    crack({ t: t + 0.04, gain: 0.55, dest: d, f: 2200, d: 0.02 }); // the bone
    crack({ t: t + 0.09, gain: 0.35, dest: d, f: 1600, d: 0.03 });
    for (let i = 0; i < 4; i++) noise({ buf: brown, t: t + 0.35 + i * crand(0.06, 0.14), a: 0.002, d: 0.12, gain: crand(0.25, 0.45), dest: d, filter: 'lowpass', f: crand(250, 500) }); // the pieces land, wet
    sub({ t, f: 70, f2: 28, d: 0.5, gain: 0.8, dest: d });
    duckWorld(0.3, 0.12, 0.4);
  }
  function wheelGround(L = 1) { // the wheel's last turn bites the roof with nobody under it: stone cut, a heavy stop, the blades ringing down
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.5, dest: d, f: 2600, d: 0.02 });
    noise({ t, a: 0.002, d: 0.22, gain: 0.45, dest: d, filter: 'bandpass', f: 1800, f2: 600, q: 1.8 }); // grit
    noise({ buf: brown, t, a: 0.002, d: 0.3, gain: 0.6 + 0.08 * L, dest: d, filter: 'lowpass', f: 420, f2: 120 });
    sub({ t, f: 95, f2: 40, d: 0.35, gain: 0.55 + 0.06 * L, dest: d });
    ring({ f: 1318, t: t + 0.03, gain: 0.06, d: 1.1, dest: d, verbAmt: 0.5, partials: [1, 2.7, 4.6], bright: 0.8 }); // the steel, settling
  }
  let lastKC = -1;
  function gasBurst(k = 1) { // ODM gas: a sharp pressurised hiss with a thump behind it
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.004, d: 0.12 + 0.12 * k, gain: 0.28 * k, dest: d, filter: 'highpass', f: 2600 });
    noise({ t, a: 0.003, d: 0.08, gain: 0.22 * k, dest: d, filter: 'bandpass', f: 1200, f2: 4000, q: 1.5 });
    sub({ t, f: 110, f2: 60, d: 0.08, gain: 0.25 * k, dest: d });
  }
  function dropBoom(t = now()) { // a Fire Force drop: a falling chirp into a held sub
    if (!ok()) return; const d = out('sfx', 0);
    chirp({ t, f0: 2000, f1: 45, d: 0.4, gain: 0.4, dest: d });
    sub({ t, f: 70, f2: 30, d: 0.6, gain: 0.6, dest: d });
  }
  function killConfirm({ pan = 0 } = {}) { bedAdd(BED_ADD.killConfirm); // every kill: a short shing and a low drop, the world ducking under it
    if (!ok()) return; const t = now(); if (t - lastKC < 0.12) return; lastKC = t; const d = out('sfx', pan);
    if (!deepPlay('killConfirm', { pan })) { noise({ t, a: 0.001, d: 0.06, gain: 0.3, dest: d, filter: 'bandpass', f: 3200, q: 4 }); sub({ t, f: 80, f2: 28, d: 0.4, gain: 0.35, dest: d }); }
    duckWorld(0.5, 0.04, 0.15);
  }
  function lastKill() { // the room's last body: after the hush, a low swell that opens and closes
    bedEnd(2); if (!ok()) return; const t = now() + 0.35, d = out('sfx', 0);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(150, t); f.frequency.exponentialRampToValueAtTime(2500, t + 0.35); f.frequency.exponentialRampToValueAtTime(260, t + 2.8); f.connect(d);
    for (const [hz, c] of [[55, 0], [110, 8], [110, -8], [165, 5]]) tone({ type: 'sawtooth', f: hz * Math.pow(2, c / 1200), t, a: 0.06, d: 2.8, gain: 0.07, dest: f });
    sub({ t, f: 60, f2: 40, d: 1.2, gain: 0.5, dest: d });
  }
  function reviveUp() { // back on your feet: a rising fifth and a breath
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    tone({ type: 'triangle', f: 330, t, a: 0.02, d: 0.5, gain: 0.1, dest: d, verbAmt: 0.5 }); tone({ type: 'triangle', f: 494, t: t + 0.14, a: 0.02, d: 0.8, gain: 0.1, dest: d, verbAmt: 0.6 });
    noise({ t, a: 0.25, d: 0.3, gain: 0.06, dest: d, filter: 'bandpass', f: 1200, f2: 2600, q: 1 });
  }
  function merged() { // two Counters as one: two low bells a fifth apart, and the air between them tearing
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    ring({ f: 196, t, gain: 0.16, d: 2.4, dest: d, verbAmt: 0.8, partials: [1, 2.02, 3.1] }); ring({ f: 294, t: t + 0.06, gain: 0.12, d: 2.4, dest: d, verbAmt: 0.8, partials: [1, 2.02, 3.1] });
    noise({ t, a: 0.1, d: 0.6, gain: 0.15, dest: d, filter: 'bandpass', f: 800, f2: 5000, q: 1.5 });
  }
  function bossFelled() { // a boss goes down: a gong struck once, and a long low fall
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    ring({ f: 110, t, gain: 0.3, d: 4, dest: d, verbAmt: 0.9, partials: [1, 1.48, 2.1, 2.9, 3.6] });
    tone({ type: 'sine', f: 55, f2: 30, t, a: 0.01, d: 2.5, gain: 0.4, dest: d });
  }
  function jackpot() { // the one-hit boss's quick cut, read: a bright bell tree tumbling upward
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    [1046.5, 1318.5, 1568, 2093, 2637, 3136].forEach((f, i) => tone({ type: 'sine', f, t: t + i * 0.045, a: 0.002, d: 0.7, gain: 0.06, dest: d, verbAmt: 0.7 }));
    noise({ buf: brown, t, a: 0.002, d: 0.3, gain: 0.5, dest: d, filter: 'lowpass', f: 300 });
  }
  function sniperShot({ pan = 0 } = {}) { // far off: a thin crack, then the echo coming back off the towers
    if (!ok()) return; const t = now(), d = out('world', pan);
    crack({ t, gain: 0.5, dest: d, f: 5200, d: 0.008 });
    noise({ t, a: 0.001, d: 0.12, gain: 0.25, dest: d, filter: 'highpass', f: 2500 });
    for (let i = 1; i <= 3; i++) noise({ buf: brown, t: t + 0.18 * i, a: 0.01, d: 0.5, gain: 0.25 / i, dest: d, filter: 'lowpass', f: 700 / i, verbAmt: 0.8 });
  }
  function emberFall() { // a roof on fire lets go: a crackling hiss coming down
    if (!ok()) return; const t = now(), d = out('world', 0);
    noise({ t, a: 0.3, d: 0.9, gain: 0.12, dest: d, filter: 'bandpass', f: 1500, f2: 600, q: 0.8 });
    crackle({ t, d: 1.2, n: 16, gain: 0.15, dest: d });
  }
  function coverClang() { // a blow taken for your partner: a brighter, doubled ring
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    ring({ f: 1320, t, gain: 0.08, d: 0.5, dest: d, verbAmt: 0.5, partials: [1, 2.3] }); ring({ f: 1760, t: t + 0.03, gain: 0.06, d: 0.5, dest: d, verbAmt: 0.5, partials: [1, 2.3] });
  }
  function enemyBlock({ pan = 0, n = 0 } = {}) { // their blade meets yours, square: a flat clank, higher each time (they're counting)
    if (!ok()) return; const t = now(), d = out('world', pan), f = 620 * Math.pow(1.12, n);
    noise({ t, a: 0.001, d: 0.05, gain: 1.225, dest: d, filter: 'bandpass', f: 2400, q: 2.5 });
    tone({ type: 'square', f, t, a: 0.001, d: 0.09, gain: 0.175, dest: d });
    tone({ type: 'triangle', f: f * 1.51, t, a: 0.001, d: 0.22, gain: 0.175, dest: d, verbAmt: 0.3 });
    noise({ buf: brown, t, a: 0.002, d: 0.08, gain: 0.875, dest: d, filter: 'lowpass', f: 300 });
  }
  function deflected() { // thrown off: a screech along the blade and a shove
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.002, d: 0.3, gain: 0.3, dest: d, filter: 'bandpass', f: 3200, f2: 1200, q: 4 });
    tone({ type: 'sawtooth', f: 900, f2: 260, t, a: 0.003, d: 0.26, gain: 0.05, dest: d });
    noise({ buf: brown, t: t + 0.02, a: 0.005, d: 0.2, gain: 0.45, dest: d, filter: 'lowpass', f: 220 });
  }
  function guardCounter({ pan = 0 } = {}) { // the counter coming off the guard: a sharp intake of steel
    if (!ok()) return; const t = now(), d = out('world', pan);
    noise({ t, a: 0.12, d: 0.05, gain: 0.18, dest: d, filter: 'highpass', f: 4000, fTime: 0.12 });
    tone({ type: 'sine', f: 180, f2: 420, t, a: 0.1, d: 0.08, gain: 0.08, dest: d });
  }
  function boltAction({ pan = 0 } = {}) { // far off: a rifle's bolt worked, back and home
    if (!ok()) return; const t = now(), d = out('world', pan);
    for (const [dt, f] of [[0, 2600], [0.13, 1900]]) { noise({ t: t + dt, a: 0.001, d: 0.03, gain: 0.16, dest: d, filter: 'bandpass', f, q: 6, verbAmt: 0.6 }); tone({ type: 'square', f: f / 4, t: t + dt, a: 0.001, d: 0.02, gain: 0.03, dest: d }); }
  }
  function pierceTell({ pan = 0 } = {}) { // a parry-only blow is coming: very quiet, very low, a breath drawn in
    if (!ok()) return; const t = now(), d = out('sfx', pan);
    tone({ type: 'sine', f: 58, f2: 44, t, a: 0.25, d: 0.45, gain: 0.027, dest: d });
    noise({ buf: brown, t, a: 0.3, d: 0.35, gain: 0.015, dest: d, filter: 'lowpass', f: 420 });
    tone({ type: 'triangle', f: 1760, f2: 1900, t: t + 0.12, a: 0.2, d: 0.3, gain: 0.008, dest: d, verbAmt: 0.6 });
    noise({ buf: pink, t, a: 0.25, d: 0.25, gain: 0.012, dest: d, filter: 'bandpass', f: 800, q: 2 }); // a breath a phone speaker can play
  }
  function partnerDown() { // your partner fell: two low notes, falling
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    tone({ type: 'triangle', f: 392, t, a: 0.01, d: 0.4, gain: 0.12, dest: d, verbAmt: 0.6 });
    tone({ type: 'triangle', f: 294, t: t + 0.16, a: 0.01, d: 0.7, gain: 0.12, dest: d, verbAmt: 0.6 });
  }
  function inStep() { // both of you answered at once: two bells a fifth apart, together
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    for (const [f, g] of [[1046.5, 0.08], [1568, 0.06], [2093, 0.03]]) tone({ type: 'sine', f, t, a: 0.003, d: 0.9, gain: g, dest: d, verbAmt: 0.7 });
    noise({ t, a: 0.002, d: 0.08, gain: 0.08, dest: d, filter: 'highpass', f: 5000 });
  }
  function mendTick(i = 0, partner = false) { // Weight into health: a small bell, rising as it goes
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    tone({ type: 'sine', f: (partner ? 880 : 660) * Math.pow(2, (i % 5) / 12), t, a: 0.004, d: 0.35, gain: 0.07, dest: d, verbAmt: 0.5 });
    noise({ t, a: 0.01, d: 0.12, gain: 0.05, dest: d, filter: 'bandpass', f: 3000, q: 2 });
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
      crackleT = crand(0.03, 0.2);
      const v = Settings.get('rain') ?? 0.3;
      if (v > 0) noise({ d: crand(0.004, 0.02), gain: crand(0.01, 0.05) * (0.6 + intensity) * v, dest: out('world', crand(-1, 1)), filter: 'highpass', f: crand(1500, 5000) });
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
    if (!ctx || realSfx) return; if (bakeCap) { bakeCap.unsafe = true; return; }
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
  function parry({ pan = 0, weight = 'light', tier = 0, at = null, body = false }) { bedAdd(BED_ADD.parry); // body: met with a hand, an arm, a knee (Clyde, FB-380): the ring and the mass, no shing and no scrape (blades sliding apart)
    if (!ok()) return;
    const t = (at === null ? now() : at) + 0.001, heavy = weight === 'heavy';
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
    if (!body) noise({ t: t + 0.004, a: 0.012, d: 0.16, gain: 0.17 * L, dest: d, filter: 'bandpass', f: 1500, f2: 7200, q: 4.2, fTime: 0.13, verbAmt: 1 });
    // mass, on anything with low end
    tone({ type: 'sine', f: 165, f2: 58, t, a: 0.002, d: 0.15, gain: 0.3 * L, dest: d, fEnd: 0.11 });
    if (heavy) { steelRing(t, f0 * 0.5, 0.4 * L, d, 1.1); sub({ t, f: 120, f2: 34, d: 0.5, gain: 0.8, dest: d }); if (!body) scrape(t + 0.03, 0.42, pan); }
    // welding spatter: the sparks tick as they land
    for (let i = 0, n = heavy ? 14 : 9; i < n; i++) crack({ t: t + crand(0.14, 0.85), gain: crand(0.012, 0.045), dest: out('sfx', clamp(pan + crand(-0.4, 0.4), -1, 1)), f: crand(3500, 9000), d: crand(0.002, 0.006) });
  }
  // A bind: the ring, a thud of bodies bracing, a short drop.
  function parryMedium({ pan = 0, tier = 0, body = false }) {
    if (!ok()) return;
    parry({ pan, weight: 'light', tier, body });
    const t = now(), d = out('sfx', pan * 0.6);
    noise({ buf: brown, t, d: 0.12, gain: 0.9, dest: d, filter: 'lowpass', f: 600 });
    chirp({ t, f0: 1200, f1: 90, d: 0.2, gain: 0.35, dest: d });
    if (!body) scrape(t + 0.02, 0.22, pan);
  }
  // Heavy: the cut to silence, then the clang lands with the whole weight under it.
  function parryHeavy({ pan = 0, tier = 0, body = false }) {
    if (!ok()) return;
    hush(0.045);
    const t = now() + 0.05, d = out('sfx', pan * 0.6);
    parry({ pan, weight: 'heavy', tier, at: t, body });
    steelRing(t, 700 * (0.95 + Math.random() * 0.1), 0.35, d, 1.4); // a lower, longer bell under it
    slam({ t, size: 0.55, dest: d });
  }
  // A bullet off the blade: a bright ping and the zing of it going somewhere else.
  // A bullet taken on the edge (rebuilt 2026-09-25; the first one's sine whistles read as a toy):
  // the steel ring, short and bright; a hard crack; a spit of sparks; a small punch of weight;
  // and the round tearing away, a real supersonic whizz (noise falling in pitch, off to one side).
  function ricochet({ pan = 0 }) {
    if (!ok()) return;
    const t = now(), d = out('sfx', pan * 0.6), side = clamp(pan + (Math.random() < 0.5 ? -0.7 : 0.7), -1, 1);
    crack({ t, gain: 0.9, dest: d, f: 6500, d: 0.008 });
    steelRing(t, 2300 + Math.random() * 400, 0.55, d, 0.35);
    crackle({ t: t + 0.005, d: 0.12, n: 7, gain: 0.22, dest: d });
    sub({ t, f: 170, f2: 60, d: 0.09, gain: 0.45, dest: d });
    noise({ t: t + 0.015, a: 0.004, d: 0.2, gain: 0.5, dest: out('sfx', side), filter: 'bandpass', f: 6000, f2: 1400, q: 2.5, fTime: 0.18 });
  }
  // A fireball cut in two: the shing of the cut, then it bursts behind you.
  function cleave({ pan = 0 }) {
    if (!ok()) return;
    const t = now(), d = out('sfx', pan * 0.6);
    noise({ t, a: 0.003, d: 0.22, gain: 0.45, dest: d, filter: 'bandpass', f: 1800, f2: 8000, q: 3, fTime: 0.18, verbAmt: 0.6 });
    crack({ t, gain: 0.5, dest: d, f: 3000, d: 0.015 });
    explode({ t: t + 0.08, size: 0.25, dest: d });
  }
  // Holding a beam apart: a grinding, flanged roar while it lasts; a tick per contact.
  let bgS = null, bgG, bgD, bgL;
  function beamGrind(v) {
    if (!ctx || !started) return;
    if (!bgS) {
      bgS = ctx.createBufferSource(); bgS.buffer = pink; bgS.loop = true;
      bgD = ctx.createDelay(0.05); bgD.delayTime.value = 1 / 320;
      const fb = ctx.createGain(); fb.gain.value = 0.82;
      bgL = ctx.createOscillator(); bgL.frequency.value = 2.6; const lg = ctx.createGain(); lg.gain.value = 0.0012; bgL.connect(lg); lg.connect(bgD.delayTime);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.8;
      bgG = ctx.createGain(); bgG.gain.value = 0;
      bgS.connect(bgD); bgD.connect(fb); fb.connect(bgD); bgD.connect(bp); bgS.connect(bp); bp.connect(bgG); bgG.connect(sfx);
      bgS.start(); bgL.start();
    }
    bgG.gain.setTargetAtTime(muted || v <= 0 ? 0 : 0.4 * v, now(), v <= 0 ? 0.06 : 0.03);
    if (v > 0 && ok() && Math.random() < 0.3) crack({ t: now(), gain: 0.08 + Math.random() * 0.1, dest: sfx, f: 2500 + Math.random() * 5000, d: 0.006 });
  }
  function beamTick({ pan = 0 }) {
    if (!ok()) return;
    steelRing(now(), 2900 * (0.95 + Math.random() * 0.1), 0.12, out('sfx', pan * 0.6), 0.3);
  }
  // Lightning caught: the thunder crack, the buzz of it crawling through you.
  function zap({ pan = 0 }) {
    if (!ok()) return;
    const t = now(), d = out('sfx', pan * 0.5);
    crack({ t, gain: 0.95, dest: d, f: 2000, d: 0.04 });
    noise({ buf: brown, t, a: 0.002, d: 0.8, gain: 0.8, dest: d, filter: 'lowpass', f: 3500, f2: 90, fTime: 0.7, shaper: softCurve, verbAmt: 0.5 });
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55;
    const am = ctx.createOscillator(); am.frequency.value = 31; const ag = ctx.createGain(); ag.gain.value = 0.5; am.connect(ag);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.4;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    ag.connect(g.gain); o.connect(bp); bp.connect(g); g.connect(d);
    o.start(t); am.start(t); o.stop(t + 1); am.stop(t + 1);
    crackle({ t, d: 0.9, n: 22, gain: 0.25, dest: d });
  }
  // A ground wave cleaved: the drop, the crack, a small slam.
  function cleaveGround({ pan = 0 }) {
    if (!ok()) return;
    const t = now(), d = out('sfx', pan * 0.6);
    chirp({ t, f0: 1800, f1: 50, d: 0.4, gain: 0.5, dest: d });
    crack({ t, gain: 0.6, dest: d, f: 2400, d: 0.02 });
    slam({ t, size: 0.35, dest: d });
  }
  // ── the Counters' sounds ──
  // A chord that sings: soft triangles, slow attack, a little vibrato, into the reverb.
  function starChord({ d = 2, gain = 0.15, freqs = [900, 1300, 1600, 2000, 2800], attack = 0.6, t = now() }) {
    if (!ok()) return;
    const bus = ctx.createGain(); bus.connect(sfx); const wet = ctx.createGain(); wet.gain.value = 0.8; bus.connect(wet); wet.connect(verbSend);
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004);
      const v = ctx.createOscillator(); v.frequency.value = 4 + i * 0.7; const vg = ctx.createGain(); vg.gain.value = f * 0.004; v.connect(vg); vg.connect(o.frequency);
      const g = ctx.createGain(), a = gain / (1 + i * 0.35);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + attack); g.gain.setValueAtTime(a, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(bus); o.start(t); v.start(t); o.stop(t + d + 0.05); v.stop(t + d + 0.05);
    });
    noise({ buf: brown, t, a: attack, d, gain: gain * 1.5, dest: bus, filter: 'lowpass', f: 180 }); // the rumble under it
  }
  // While THE STAR is armed in the gather: a low shimmering hum that follows you.
  let shG = null;
  // The Star's charge, one layer per thing you see: the singing chord (the blade),
  // light rushing into it (pink noise through a band that climbs as it grows), and
  // a heartbeat throb underneath that quickens (the Fate build).
  let shN = null, shF = null, shT = null, shL = null, shO = [];
  function starHum(v) {
    if (!ctx || !started) return;
    if (!shG) {
      shG = ctx.createGain(); shG.gain.value = 0; shG.connect(sfx);
      for (const f of [450, 675, 900]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.25 / (f / 450); o.connect(g); g.connect(shG); o.start(); shO.push([o, f]); }
      const s = ctx.createBufferSource(); s.buffer = pink; s.loop = true;
      shF = ctx.createBiquadFilter(); shF.type = 'bandpass'; shF.frequency.value = 400; shF.Q.value = 2.2;
      shN = ctx.createGain(); shN.gain.value = 0; s.connect(shF); shF.connect(shN); shN.connect(sfx); s.start();
      const o = ctx.createOscillator(); o.frequency.value = 52; const amp = ctx.createGain(); amp.gain.value = 0.5;
      shL = ctx.createOscillator(); shL.frequency.value = 1.2; const lg = ctx.createGain(); lg.gain.value = 0.5; shL.connect(lg); lg.connect(amp.gain);
      shT = ctx.createGain(); shT.gain.value = 0; o.connect(amp); amp.connect(shT); shT.connect(sfx); o.start(); shL.start();
    }
    const t = now(), on = !muted && v > 0, w = Math.min(1, Math.max(0, v));
    shG.gain.setTargetAtTime(on ? 0.12 * w : 0, t, 0.3);
    shN.gain.setTargetAtTime(on ? 0.06 + 0.2 * w : 0, t, 0.2);
    shF.frequency.setTargetAtTime(300 + 2600 * w * w, t, 0.3);
    shT.gain.setTargetAtTime(on ? 0.18 + 0.3 * w : 0, t, 0.2);
    shL.frequency.setTargetAtTime(1.1 + 2.6 * w, t, 0.3);
    for (const [o, f] of shO) o.frequency.setTargetAtTime(f * (1 + 0.12 * w), t, 0.3); // the chord climbs with it
  }
  // THUNDERCLAP AND FLASH (the user's Zenitsu clips, RESEARCH.md): near silence while the thumb pushes
  // the guard, then a clap ~20 dB up; a short lull (they haven't noticed yet); then the roar as the cuts land.
  let thG = null, thB = null, thL = null;
  function thunderHum(v) { // under the gather: a mains buzz, trembling faster as it builds
    if (!ctx || !started) return;
    if (!thG) {
      thG = ctx.createGain(); thG.gain.value = 0; thG.connect(sfx);
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55;
      thB = ctx.createBiquadFilter(); thB.type = 'bandpass'; thB.frequency.value = 700; thB.Q.value = 1.6;
      const am = ctx.createGain(); am.gain.value = 0.5; thL = ctx.createOscillator(); thL.frequency.value = 9; const lg = ctx.createGain(); lg.gain.value = 0.5; thL.connect(lg); lg.connect(am.gain);
      o.connect(thB); thB.connect(am); am.connect(thG); o.start(); thL.start();
    }
    const t = now(), w = clamp(v, 0, 1), on = !muted && v > 0;
    thG.gain.setTargetAtTime(on ? 0.05 + 0.12 * w : 0, t, 0.15); thB.frequency.setTargetAtTime(500 + 1800 * w, t, 0.3); thL.frequency.setTargetAtTime(7 + 25 * w, t, 0.3);
  }
  function thunderclap(i = 0, v = 1) { // one flash: the clap, a sizzle racing off, a sub under it
    if (!ok()) return; const t = now(), d = out('sfx', (i % 2 ? 0.35 : -0.35) * Math.min(1, i));
    crack({ t, gain: 1, dest: d, f: 6000, d: 0.012 });
    crack({ t: t + 0.004, gain: 0.8, dest: d, f: 1500, d: 0.05 });
    noise({ t, a: 0.002, d: 0.3, gain: 0.55 * v, dest: d, filter: 'highpass', f: 2500, shaper: hardCurve });
    sub({ t, f: 110, f2: 32, d: 0.35, gain: 0.8 * v, dest: d });
    crackle({ t: t + 0.02, d: 0.35, n: 12, gain: 0.25, dest: d });
  }
  function thunderRoll(v = 1) { // the cuts land: a long roll that holds, highs dying first
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    explode({ t, size: 0.6 + 0.5 * v, dest: d });
    noise({ buf: brown, t: t + 0.03, a: 0.02, d: 2.2 + v, gain: 0.9, dest: d, filter: 'lowpass', f: 700, f2: 80, verbAmt: 0.4, rate: 0.7, shaper: softCurve });
    tail({ t: t + 0.05, d: 2.5, gain: 0.3, dest: d, f: 1800 });
  }
  // the five cuts of the string, each its own swing (combo pass 1): a falling tear, a rising one, a thrust's
  // hiss and snap, a whirl for the wheel, a heavy drop for the fall
  const CUTS = [{ f0: 3200, f1: 700, d: 0.11, q: 1.6 }, { f0: 800, f1: 3600, d: 0.12, q: 1.6 }, { f0: 6000, f1: 2400, d: 0.07, q: 3 }, { f0: 1600, f1: 900, d: 0.26, q: 1.1 }, { f0: 2600, f1: 280, d: 0.22, q: 1.2 }];
  function cut(i = 0, power = 1) {
    if (!ok()) return; const t = now(), d = out('sfx', 0), V = CUTS[i % CUTS.length];
    noise({ t, a: 0.005, d: V.d, gain: 0.45 + 0.15 * power, dest: d, filter: 'bandpass', f: V.f0, f2: V.f1, q: V.q, fTime: V.d });
    if (i === 2) crack({ t: t + 0.03, gain: 0.35, dest: d, f: 6500, d: 0.008 });
    if (i === 3) flange({ t, d: 0.28, f0: 1800, f1: 600, gain: 0.35, dest: d, fb: 0.8, buf: pink });
    if (i === 4) sub({ t: t + 0.05, f: 95, f2: 40, d: 0.2, gain: 0.35 * power, dest: d });
  }
  function bladeBeam() { // charge level 3: a crescent off the blade, a comb sweep tearing away into the distance
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.8, dest: d, f: 3000, d: 0.02 });
    flange({ t, d: 0.45, f0: 2400, f1: 500, gain: 0.7, dest: d, fb: 0.85, buf: pink });
    sub({ t, f: 140, f2: 45, d: 0.25, gain: 0.6, dest: d });
  }
  function groundSlam(k = 1) { // the blade into the ground: the cut before it, a drop, the crack and the grit
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    hush(0.03);
    chirp({ t: t + 0.03, f0: 1600, f1: 45, d: 0.3 + 0.1 * k, gain: 0.38 + 0.08 * k, dest: d });
    explode({ t: t + 0.03, size: 0.2 + 0.1 * k, dest: d });
    crackle({ t: t + 0.04, d: 0.3, n: 10, gain: 0.25, dest: d });
  }
  function flashTick(i = 0) { // one flash of the flurry: light enough to come thirty times a second
    if (!ok()) return; const t = now(), d = out('sfx', (i % 2 ? 0.4 : -0.4));
    crack({ t, gain: 0.55, dest: d, f: 5000 + (i % 4) * 400, d: 0.008 });
    noise({ t, a: 0.002, d: 0.07, gain: 0.3, dest: d, filter: 'bandpass', f: 4000, f2: 1500, q: 2, fTime: 0.06 });
    if (i % 3 === 0) sub({ t, f: 120, f2: 50, d: 0.08, gain: 0.35, dest: d });
  }
  function sheathClick() { // "chin": the guard meets the mouth of the scabbard
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.6, dest: d, f: 5000, d: 0.006 });
    steelRing(t, 3200, 0.25, d, 0.25);
    tone({ type: 'sine', f: 180, f2: 120, t, a: 0.002, d: 0.06, gain: 0.25, dest: d });
  }
  function starBlast(delay = 0.2, v = 1) { // the far end going up: it arrives late, the way distance does
    if (!ok()) return; const t = now() + delay, d = out('sfx', 0);
    explode({ t, size: 0.6 + 0.5 * v, dest: d });
    noise({ buf: brown, t, a: 0.03, d: 2.2, gain: 0.7, dest: d, filter: 'lowpass', f: 300, f2: 60, verbAmt: 0.5, shaper: softCurve });
    tail({ t: t + 0.05, d: 2.5, gain: 0.3, dest: d, f: 1200 });
  }
  function starSwing(v = 1) { // the blade of light coming down: a comb sweep falling from the sky, then the weight
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    flange({ t, d: 0.24, f0: 2800, f1: 240, gain: 0.8 + 0.3 * v, dest: d, fb: 0.86, buf: pink });
    noise({ t, a: 0.01, d: 0.2, gain: 0.55, dest: d, filter: 'bandpass', f: 3200, f2: 300, q: 0.9 });
    sub({ t: t + 0.06, f: 90, f2: 32, d: 0.3, gain: 0.7, dest: d });
  }
  // FLAME DANCE: the sun flash, a cut per stroke, the roar under the dance, the dragon.
  function kaguraSlash(i) {
    if (!ok()) return; const t = now(), d = out('sfx', (Math.random() - 0.5) * 0.8);
    noise({ t, a: 0.003, d: 0.14, gain: 0.5, dest: d, filter: 'bandpass', f: 900, f2: 5000, q: 1.2, fTime: 0.12 });
    crack({ t, gain: 0.45, dest: d, f: 3000, d: 0.012 });
    flange({ t, d: 0.22, f0: 900 + (i % 4) * 150, f1: 300, gain: 0.35, dest: d, fb: 0.78, buf: pink });
    crackle({ t, d: 0.2, n: 5, gain: 0.18, dest: d });
  }
  // The coil that stays (2026-09-28, from the second look at the user's Fire Force compilation): fire with a pitch that
  // sinks, its highs dying first, overtones a phone speaker can play (the D is felt through its harmonics), a pitched
  // whine gliding down, the crackle thinning out. It sits under the held tableau, so the end never goes silent.
  function dragonCoil(v = 1) {
    if (!ok()) return; const t = now(), d = out('sfx', 0), D = 3.8;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8; lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(160, t + D);
    const ws = ctx.createWaveShaper(); ws.curve = softCurve;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + D);
    for (const [f, det] of [[73.4, -7], [73.4, 7], [110, 0]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + D); o.detune.value = det; o.connect(ws); o.start(t); o.stop(t + D + 0.05); }
    ws.connect(lp); lp.connect(g); g.connect(d);
    const vs = ctx.createGain(); vs.gain.value = 0.3; g.connect(vs); vs.connect(verbSend);
    flange({ t, d: D * 0.8, f0: 440, f1: 220, gain: 0.07 * v, dest: d, buf: pink, fb: 0.8, hp: 120 });
    crackle({ t, d: 3, n: 26, gain: 0.14, dest: d });
  }
  // ── The Flame Dance's new sounds (2026-09-28), built on the sound takeaways (RESEARCH "A second look"): fire with a pitch
  // that moves, its weight in 80-500 Hz with overtones a phone speaker can play, long tails whose highs die first, a bed that
  // never stops. (The originals, kaguraSun, dragon and dragonCrash, went with the original dragon, 2026-10-03: this one was approved.)
  function kaguraSun2() { // the ignition: falling pitched sweeps (the clip's, ~4 kHz down to 200 Hz), the ring, a rising whine
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.5, dest: d, f: 2400, d: 0.03 });
    steelRing(t, 1400, 0.2, d, 1.2);
    for (let i = 0; i < 3; i++) chirp({ t: t + i * 0.07, f0: 4200 - i * 600, f1: 200, d: 0.55, gain: 0.11, dest: d, type: 'sawtooth', verbAmt: 0.35 });
    tone({ type: 'triangle', f: 220, f2: 110, t, a: 0.01, d: 0.7, gain: 0.14, dest: d }); // a body a phone can play
    flange({ t, d: 0.9, f0: 300, f1: 900, gain: 0.07, dest: d, shape: 'swell', buf: pink }); // the flame catching
  }
  function dragon2(k = 1) { // the flight: a roar whose pitch climbs as it runs your path, a whine climbing with it
    if (!ok()) return; const t = now(), d = out('sfx', 0), D = 1.6;
    const ws = ctx.createWaveShaper(); ws.curve = softCurve;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(2600, t + D * 0.7);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.21 * k, t + 0.06); g.gain.setValueAtTime(0.21 * k, t + D * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + D);
    for (const [f, det] of [[110, -10], [110, 10], [165, 0]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + D); o.detune.value = det; o.connect(ws); o.start(t); o.stop(t + D + 0.05); }
    ws.connect(lp); lp.connect(g); g.connect(d);
    noise({ buf: pink, t, a: 0.02, d: D, gain: 0.25 * k, dest: d, filter: 'bandpass', f: 500, f2: 1800, q: 0.7, fTime: D }); // the roar's air
    flange({ t, d: D, f0: 500, f1: 1400, gain: 0.1 * k, dest: d, shape: 'swell', buf: pink, fb: 0.84 });
    tone({ type: 'triangle', f: 200, f2: 90, t, a: 0.005, d: 0.4, gain: 0.25 * k, dest: d }); // the launch, where a phone can play it
    sub({ t, f: 90, f2: 40, d: 0.8, gain: 0.7, dest: d }); // and the depth, for headphones
    crackle({ t, d: 2.2, n: 34, gain: 0.2, dest: d });
  }
  function dragonCrash2(v = 1) { // the crash: the falling "J" with overtones, the blast, then a boom in 60-300 Hz that sinks and darkens for 5 s
    if (!ok()) return; const t = now(), d = out('sfx', 0), D = 5;
    crack({ t, gain: 0.9, dest: d, f: 1800, d: 0.04 });
    chirp({ t, f0: 2400, f1: 55, d: 0.7, gain: 0.5, dest: d, type: 'sawtooth', shaper: hardCurve, verbAmt: 0.3 });
    noise({ t, a: 0.001, d: 0.35, gain: 0.55, dest: d, filter: 'lowpass', f: 8000, f2: 600, fTime: 0.35, shaper: hardCurve });
    const ws = ctx.createWaveShaper(); ws.curve = softCurve;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(90, t + D);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + D);
    for (const [f, det] of [[98, -6], [98, 6], [147, 0]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + D); o.detune.value = det; o.connect(ws); o.start(t); o.stop(t + D + 0.05); }
    ws.connect(lp); lp.connect(g); g.connect(d);
    const vs = ctx.createGain(); vs.gain.value = 0.35; g.connect(vs); vs.connect(verbSend);
    sub({ t, f: 70, f2: 32, d: 1.2, gain: 0.7 * v, dest: d }); // the depth, smaller than before
    noise({ buf: brown, t: t + 0.05, a: 0.02, d: D, gain: 0.7, dest: d, filter: 'lowpass', f: 1600, f2: 70, fTime: D * 0.9, shaper: softCurve, verbAmt: 0.4 });
    crackle({ t: t + 0.05, d: 2.5, n: 50, gain: 0.3, dest: d });
  }
  // The bed under the whole Counter (the clip's sub bed never stops): a low fire on D, its weight in 80-400 Hz so a phone
  // still plays it. A loop set every frame; 0 lets it fade.
  let fbG = null, fbF;
  function flameBed(v) {
    if (!ctx || !started || (!fbG && !(v > 0))) return; // nothing to stop before it has ever played
    if (!fbG) {
      fbF = ctx.createBiquadFilter(); fbF.type = 'lowpass'; fbF.frequency.value = 600; fbF.Q.value = 0.7;
      const ws = ctx.createWaveShaper(); ws.curve = softCurve; fbG = ctx.createGain(); fbG.gain.value = 0;
      for (const [f, det] of [[73.4, -8], [73.4, 8], [110, 3]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(ws); o.start(); }
      const n = ctx.createBufferSource(); n.buffer = brown; n.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 450; const ng = ctx.createGain(); ng.gain.value = 0.6;
      n.connect(nf); nf.connect(ng); ng.connect(ws); n.start();
      ws.connect(fbF); fbF.connect(fbG); fbG.connect(sfx);
    }
    const t = now(), on = !muted && v > 0;
    fbG.gain.setTargetAtTime(on ? 0.09 * v : 0, t, on ? 0.15 : 0.6);
    fbF.frequency.setTargetAtTime(300 + 500 * Math.min(1, v), t, 0.3);
  }
  // THE STAR: the command, the kindling, the pillar, the name's whistle, the beam, the shimmer.
  function starCommand() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.8, dest: d, f: 1800, d: 0.03 });
    sub({ t, f: 90, f2: 30, d: 0.6, gain: 0.8, dest: d });
  }
  function starIgnite() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    steelRing(t, 1800, 0.18, d, 1.6);
    noise({ t, a: 0.6, d: 0.9, gain: 0.3, dest: d, filter: 'bandpass', f: 600, f2: 3000, q: 0.8, fTime: 0.8 }); // rising
  }
  function starPillar() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    chirp({ t, f0: 900, f1: 200, d: 0.5, gain: 0.5, dest: d });
    explode({ t, size: 0.7, dest: d });
    for (let i = 0; i < 5; i++) sub({ t: t + 0.2 + i * 0.2, f: 70, f2: 45, d: 0.18, gain: 0.5, dest: d }); // the throb
  }
  function starWhistle() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    tone({ type: 'sine', f: 6000, f2: 6600, t, a: 0.15, d: 0.55, gain: 0.05, dest: d, verbAmt: 0.5 });
  }
  function starBeam(v = 1) { // the charge sets how long and how loud
    if (!ok()) return; const t = now(), d = out('sfx', 0), dur = 0.9 + v * 0.5;
    flange({ t, d: dur, f0: 200, f1: 1400, gain: 0.55 + 0.35 * v, dest: d, fb: 0.86, shape: 'swell', buf: pink }); // the crossing lattice: one sweep up,
    flange({ t, d: dur, f0: 1400, f1: 200, gain: 0.55 + 0.35 * v, dest: d, fb: 0.86, shape: 'swell', buf: pink }); // one sweep down
    explode({ t, size: 0.8 + 0.6 * v, dest: d });
    slam({ t, size: 0.7 + 0.4 * v, dest: d });
  }
  function starShimmer() {
    starChord({ d: 2.8, gain: 0.2, freqs: [1200, 1700, 2200, 3300], attack: 0.05 });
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
    if (!ok()) return; if (deepPlay('rust', {})) return;
    const t = now(); const d = out('sfx', 0);
    tone({ type: 'triangle', f: 240, f2: 150, t, a: 0.002, d: 0.08, gain: 0.4, dest: d });
    noise({ t, d: 0.03, gain: 0.15, dest: d, filter: 'lowpass', f: 600 });
  }
  function block({ pan = 0, heavy = false }) {
    if (!ok()) return; if (deepPlay('block', { pan, heavy })) return;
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
  const CUT_VOICE = [1, 1.12, 0.9, 1.06, 0.8]; let crackRR = 0;
  function slashHit({ pan = 0, power = 1, stop = 0, cut = 0, chain = 0, punish = false, seq = 0 }) {
    if (!ok()) return;
    const t0 = now() + seq * 0.014, g = (seq ? 0.5 : 1) * Math.pow(10, crand(-1.5, 1.5) / 20), d = out('sfx', pan);
    const semi = Math.min(5, Math.floor(chain / 2)), pitch = CUT_VOICE[cut % 5] * Math.pow(2, (semi + crand(-0.4, 0.4)) / 12); // a voice per cut, rising with the chain
    const cf = [2200, 2600, 3000][crackRR++ % 3] * pitch;
    crack({ t: t0, gain: 0.9 * g, dest: d, f: cf, d: 0.02 }); // contact: the crack...
    for (let i = 0, tt = t0; i < 14; i++, tt += crand(0.003, 0.006)) noise({ t: tt, a: 0.0005, d: 0.0008, gain: 0.16 * g * (1 - i / 16), dest: d, filter: 'bandpass', f: 6000 - i * 280, q: 2 }); // ...and the tear through the body
    if (punish) { crack({ t: t0, gain: 0.4, dest: d, f: 3400, d: 0.006 }); sub({ t: t0, f: 140, f2: 60, d: 0.1, gain: 0.5, dest: d }); }
    const t = t0 + stop * 0.8; // the weight lands as time resumes, not into the frozen frame
    noise({ t, d: 0.09, gain: 0.85 * g, dest: d, filter: 'lowpass', f: 2200 * pitch, f2: 400 });
    noise({ t, d: 0.07, gain: 0.35 * power * g, dest: d, filter: 'bandpass', f: 900, q: 3, shaper: hardCurve });
    sub({ t, f: 120, f2: 36, d: 0.16 + power * 0.08, gain: 0.8 * g, dest: d });
    tone({ type: 'sawtooth', f: 180 * pitch, f2: 60, t, a: 0.001, d: 0.06, gain: 0.12 * power * g, dest: d });
    if (power > 1.5) {
      noise({ buf: brown, t, d: 0.5, gain: 0.7, dest: d, filter: 'lowpass', f: 300, verbAmt: 0.3 });
      ring({ f: 820, t, gain: 0.12, d: 0.6, dest: d, verbAmt: 0.5 });
    }
  }
  function postureBreak({ pan = 0 } = {}) { // the guard gives: a bright tink, cracked ceramic, a thump (under the parry ring)
    if (!ok()) return; const t = now() + 0.02, d = out('sfx', pan);
    ring({ f: 2400, t, gain: 0.08, d: 0.3, dest: d, verbAmt: 0.4, partials: [1, 2.76, 5.4] });
    for (let i = 0; i < 5; i++) noise({ t: t + i * 0.008, a: 0.0005, d: 0.006, gain: 0.14, dest: d, filter: 'bandpass', f: 3500, q: 6 });
    sub({ t, f: 70, f2: 40, d: 0.2, gain: 0.45, dest: d });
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
    if (!ok()) return; bedAdd(BED_ADD.hurt);
    const t = now(); const d = out('sfx', pan);
    if (!deepPlay('hurt', { pan, big })) {
      noise({ buf: brown, t, d: 0.3, gain: 1, dest: d, filter: 'lowpass', f: 700, f2: 120, shaper: softCurve });
      tone({ type: 'sawtooth', f: 90, f2: 40, t, a: 0.002, d: 0.22, gain: 0.25, dest: d });
      noise({ t, d: 0.05, gain: 0.5, dest: d, filter: 'bandpass', f: 1200, q: 2, shaper: hardCurve });
      tone({ type: 'sine', f: 2600, t: t + 0.02, a: 0.01, d: big ? 1.2 : 0.6, gain: 0.04, dest: d }); // ear-ring
    }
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
    bedEnd(0.4); if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    hush(0.12); if (deepPlay('death', {})) return;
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
  function reflect({ pan = 0 }) { // something sent back where it came from: a torn-air fwip, no whistle
    if (!ok()) return;
    const t = now(); const d = out('sfx', pan);
    noise({ t, a: 0.003, d: 0.16, gain: 0.35, dest: d, filter: 'bandpass', f: 3500, f2: 900, q: 1.8, fTime: 0.15 });
    crack({ t, gain: 0.2, dest: d, f: 5000, d: 0.006 });
  }
  function enemyHit({ pan = 0 }) {
    if (!ok()) return;
    const t = now(); const d = out('world', pan);
    noise({ t, d: 0.08, gain: 0.35, dest: d, filter: 'lowpass', f: 1600 });
    sub({ t, f: 100, f2: 45, d: 0.1, gain: 0.4, dest: d });
  }
  function stagger({ pan = 0 }) {
    if (!ok()) return; if (deepPlay('stagger', { pan })) return;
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
    for (let i = 0; i < 10; i++) crack({ t: t + i * crand(0.03, 0.09), gain: crand(0.03, 0.09), dest: d, f: crand(2000, 7000), d: 0.01 });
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
    for (let i = 0; i < (heavy ? 7 : 4); i++) noise({ t: t + i * 0.02, d: 0.05, gain: 0.3, dest: d, filter: 'bandpass', f: crand(800, 3000), q: 3 });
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
  // a footfall on a wet roof: the scuff, a thump that grows with pace, the splash
  function step(pan, heavy = 0) {
    if (!ok()) return; if (deepPlay('step', { pan, heavy })) return; const t = now(), d = out('sfx', pan);
    noise({ t, d: 0.03, gain: 0.22, dest: d, filter: 'lowpass', f: 900 });
    if (heavy > 0) tone({ type: 'sine', f: 130, f2: 50, t, a: 0.002, d: 0.09, gain: 0.12 + heavy * 0.12, dest: d });
    noise({ t: t + 0.005, d: 0.045, gain: 0.05 + heavy * 0.03, dest: d, filter: 'highpass', f: 4200 });
  }
  // the push-off: a thud under the feet and the air rushing up past you
  function jump() {
    if (!ok()) return; if (deepPlay('jump', {})) return; const t = now(), d = out('sfx', 0);
    noise({ buf: brown, t, d: 0.08, gain: 1.1, dest: d, filter: 'lowpass', f: 480 });
    noise({ t, a: 0.002, d: 0.06, gain: 0.25, dest: d, filter: 'highpass', f: 2200 }); // cloth and grit
    tone({ type: 'sine', f: 140, f2: 55, t, a: 0.002, d: 0.1, gain: 0.7, dest: d });
    crack({ t, gain: 0.3, dest: d, f: 3500, d: 0.008 });
  }
  // A landing is two feet and the wet grit under them, with the body's weight in it only after a real
  // drop (the user, 2026-09-26: an explosive sound "on the smallest landing"). The booms belong to the dive.
  function land(hard, v = 0) {
    if (!ok()) return; if (deepPlay('land', { v })) { if (hard && v > 30) slam({ t: now(), size: Math.min(0.5, (v - 30) / 40), dest: out('sfx', 0) }); return; }
    const t = now(), d = out('sfx', 0), k = Math.min(1, Math.max(0, (v - 6) / 18));
    noise({ t, d: 0.035 + k * 0.03, gain: 0.2 + k * 0.16, dest: d, filter: 'lowpass', f: 950 - k * 250 }); // the first foot
    noise({ t: t + 0.045, d: 0.03 + k * 0.02, gain: 0.13 + k * 0.1, dest: d, filter: 'lowpass', f: 1050 - k * 250 }); // the second
    if (k > 0.3) tone({ type: 'sine', f: 120, f2: 55, t, a: 0.002, d: 0.08 + k * 0.05, gain: 0.06 + k * 0.12, dest: d }); // the body's weight
    noise({ t: t + 0.005, d: 0.05, gain: 0.05 + k * 0.04, dest: d, filter: 'highpass', f: 4200 }); // the splash
    if (hard && v > 30) slam({ t, size: Math.min(0.5, (v - 30) / 40), dest: d }); // a long fall
  }
  function dash() {
    if (!ok()) return; const t = now(); const d = out('sfx', 0);
    noise({ t, a: 0.005, d: 0.2, gain: 0.35, dest: d, filter: 'bandpass', f: 500, f2: 3000, q: 0.9 });
    tone({ type: 'sine', f: 200, f2: 700, t, a: 0.005, d: 0.12, gain: 0.1, dest: d });
  }
  // the double jump: a fwump of air kicked down, a little drop under it
  function flip() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    chirp({ t, f0: 640, f1: 100, d: 0.22, gain: 0.45, dest: d });
    noise({ t, a: 0.01, d: 0.28, gain: 0.5, dest: d, filter: 'bandpass', f: 2200, f2: 500, q: 1.2 });
    crack({ t, gain: 0.2, dest: d, f: 3000, d: 0.01 });
  }
  // the player's dash: the air torn open, a short burst of jet, a thump
  // the dash: on the frame you press it, a snap, a flanged tear falling in pitch as the air goes by, a thump
  function dashTear() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.7, dest: d, f: 3200, d: 0.012 });
    flange({ t, d: 0.17, f0: 1400, f1: 380, gain: 1.2, dest: d, fb: 0.78 });
    tone({ type: 'sine', f: 120, f2: 48, t, a: 0.002, d: 0.12, gain: 0.7, dest: d });
  }
  // dropping into a slide: a thud, a burst of scrape, grit
  function slideStart() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ buf: brown, t, d: 0.1, gain: 1.1, dest: d, filter: 'lowpass', f: 500 });
    noise({ t, a: 0.005, d: 0.28, gain: 0.6, dest: d, filter: 'bandpass', f: 2400, f2: 1200, q: 1.2 });
    crackle({ t, d: 0.25, n: 8, gain: 0.3, dest: d });
  }
  // a read dodge: the air torn backwards past you, then a thin high ring
  function dodgeRead() {
    if (!ok()) return; const t = now(); const d = out('sfx', 0);
    noise({ t, a: 0.08, d: 0.06, gain: 0.32, dest: d, filter: 'bandpass', f: 4200, f2: 900, q: 1.2 });
    tone({ type: 'sine', f: 2600, f2: 2400, t: t + 0.02, a: 0.004, d: 0.5, gain: 0.05, dest: d });
    tone({ type: 'sine', f: 3900, f2: 3700, t: t + 0.02, a: 0.004, d: 0.35, gain: 0.03, dest: d });
    tone({ type: 'sine', f: 90, f2: 45, t, a: 0.005, d: 0.25, gain: 0.2, dest: d });
  }
  function wallKick() {
    if (!ok()) return; const t = now(); const d = out('sfx', 0);
    noise({ buf: brown, t, d: 0.12, gain: 1.1, dest: d, filter: 'lowpass', f: 700 });
    crack({ t, gain: 0.6, dest: d, f: 2600, d: 0.02 });
    chirp({ t, f0: 900, f1: 110, d: 0.22, gain: 0.5, dest: d });
    noise({ t: t + 0.01, a: 0.01, d: 0.22, gain: 0.4, dest: d, filter: 'bandpass', f: 800, f2: 2600, q: 1 });
  }
  // the dive's last half-second: a swell rushing up, cut dead at the ground
  function diveSwell(dur, v) {
    if (!ok()) return;
    const t = now(), cut = Math.min(0.15, dur * 0.35);
    swell({ t, d: Math.max(0.08, dur - cut), gain: Math.min(0.55, 0.18 + v * 0.004), dest: out('sfx', 0) });
    // silence for the last beat before the ground: the growl, the wind, everything
    duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(duck.gain.value, t);
    duck.gain.setValueAtTime(1, t + dur - cut); duck.gain.linearRampToValueAtTime(0.0001, t + dur - cut + 0.012);
    duck.gain.setValueAtTime(0.0001, t + dur - 0.004); duck.gain.linearRampToValueAtTime(1, t + dur);
    diveCutAt = t + dur;
  }
  let diveCutAt = -1;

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
    const t = now(); const d = out('sfx', crand(-0.6, 0.6));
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

  // ═════════════════════════════════════════════════════════════════════════
  //  MOVEMENT — wind that rises with a fall, the rush, the grapple, the dive
  // ═════════════════════════════════════════════════════════════════════════
  let windG = null, windF = null, roarG = null;
  // Called every step. The wind rises with speed and keeps rising; a dive adds
  // a low roar and the crackle of burning air (Tanjiro's fall).
  // A held sound's level or pitch, sent only when it moves (CS-183): wind, the slide, the dive drone, the rush hum, the lift and the
  // winch were each given new targets every physics step (120 a second, mostly the same zero), ~2000 automation events a second.
  const glide = (prm, v, t, tc) => { const L = prm._glide; if (L !== undefined && Math.abs(v - L) <= Math.max(1e-4, Math.abs(v) * 0.005)) return; prm._glide = v; prm.setTargetAtTime(v, t, tc); };
  function wind(fallV, diving, hs) {
    if (!ctx || !started) return;
    if (!windG) {
      const a = ctx.createBufferSource(); a.buffer = pink; a.loop = true;
      windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 0.6; windF.frequency.value = 400;
      windG = ctx.createGain(); windG.gain.value = 0; a.connect(windF); windF.connect(windG); windG.connect(sfx); a.start();
      const b = ctx.createBufferSource(); b.buffer = brown; b.loop = true;
      const lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 180;
      roarG = ctx.createGain(); roarG.gain.value = 0; b.connect(lf); lf.connect(roarG); roarG.connect(sfx); b.start();
    }
    const t = now(), k = Math.max(0, Math.max(fallV, hs * 0.35) - 8);
    glide(windG.gain, muted ? 0 : Math.min(0.55, k * 0.008) * (diving ? 1.3 : 1), t, 0.08);
    glide(windF.frequency, Math.min(9000, 350 + k * 28), t, 0.1);
    glide(roarG.gain, muted || !diving ? 0 : Math.min(0.8, Math.max(0, fallV - 22) * 0.012), t, 0.1);
    if (diving && fallV > 26 && ok() && Math.random() < Math.min(0.5, (fallV - 26) * 0.01)) crack({ t, gain: crand(0.02, 0.07), dest: out('sfx', crand(-0.6, 0.6)), f: crand(2000, 6000), d: crand(0.003, 0.01) });
  }
  function rushLaunch(bonus = 0) { // the launching step: a boom under the feet
    if (!ok()) return;
    const t = now(), d = out('sfx', 0), k = 1 + Math.min(6, bonus) * 0.06; strain(bonus / 1.2, { d: 0.7, kind: 'rush' });
    sub({ t, f: 95, f2: 32, d: 0.35, gain: 0.9 * k, dest: d });
    noise({ buf: brown, t, a: 0.004, d: 0.3, gain: 0.7 * k, dest: d, filter: 'lowpass', f: 1400, f2: 120, fTime: 0.25, shaper: softCurve });
    noise({ t, a: 0.01, d: 0.25, gain: 0.3, dest: d, filter: 'bandpass', f: 600, f2: 3200, q: 1.1, verbAmt: 0.3 });
    crack({ t, gain: 0.35, dest: d, f: 2600, d: 0.02 });
  }
  // The coil's hum: a rising, tightening buzz while the charged sprint winds up.
  let humO = null, humF, humG;
  function rushHum(k, bonus = 0) {
    if (!ctx || !started) return;
    if (!humO) {
      humO = ctx.createOscillator(); humO.type = 'sawtooth'; humO.frequency.value = 80;
      humF = ctx.createBiquadFilter(); humF.type = 'bandpass'; humF.Q.value = 3; humF.frequency.value = 400;
      humG = ctx.createGain(); humG.gain.value = 0; humO.connect(humF); humF.connect(humG); humG.connect(sfx); humO.start();
    }
    const t = now();
    glide(humG.gain, muted || k <= 0 ? 0 : 0.02 + k * 0.07, t, k <= 0 ? 0.03 : 0.05);
    glide(humO.frequency, 70 + k * 150 + bonus * 6, t, 0.05);
    glide(humF.frequency, 300 + k * 2400, t, 0.05);
  }
  // Through the barrier: a sonic crack, the air tearing past, a drop underneath.
  function rushBreak(k = 1, bonus = 0) {
    if (!ok()) return;
    hush(0.035);                                      // the cut before the slam
    const t = now() + 0.04, d = out('sfx', 0), g = 0.6 + 0.4 * k;
    jet({ t, d: 0.6 + 0.6 * k, f0: 130 + bonus * 3, glide: 1.4, gain: 0.16 + 0.1 * k, dest: d });
    explode({ t, size: 0.3 + 0.4 * k + bonus * 0.04, dest: d });
    chirp({ t, f0: 3200, f1: 35, d: 0.45 + 0.3 * k, gain: 0.45 + 0.3 * k, dest: d, verbAmt: 0.3 });
    tail({ t: t + 0.02, d: 1.2 + 2 * k, gain: 0.3 + 0.2 * k, dest: d });
    crack({ t, gain: 0.9 * g, dest: d, f: 3200, d: 0.03 });
    crack({ t: t + 0.012, gain: 0.5 * g, dest: d, f: 7000, d: 0.015 });
    sub({ t, f: 70, f2: 24, d: 0.6, gain: 1 * g, dest: d });
    noise({ t, a: 0.003, d: 0.55 + 0.3 * k, gain: 0.55 * g, dest: d, filter: 'bandpass', f: 6000, f2: 300, q: 0.8, fTime: 0.5, verbAmt: 0.45 }); // the tear
    tone({ type: 'triangle', f: 1400 + bonus * 40, f2: 260, t, a: 0.002, d: 0.35, gain: 0.08 * g, dest: d, verbAmt: 0.5 });
  }
  // A tier of Weight poured into the jump: a heavy clunk, a rising bell.
  function jumpTier(tier) {
    if (!ok()) return;
    const t = now(), d = out('sfx', 0);
    const tc = Math.min(5, tier); strain(tier, { d: 0.35, gain: 0.3 }); // past the old ceiling the pitch stops rising and the body strains instead (2026-10-05)
    sub({ t, f: 110 - tc * 8, f2: 45, d: 0.2, gain: 0.5 + tc * 0.06, dest: d });
    tone({ type: 'triangle', f: 392 * Math.pow(2, tc * 3 / 12), t, a: 0.002, d: 0.3, gain: 0.12, dest: d, verbAmt: 0.4 });
    crack({ t, gain: 0.2, dest: d, f: 3000, d: 0.012 });
  }
  // The charged jump leaving the ground: a thump for free, a detonation for Weight.
  function jumpLaunch(c, tier) {
    if (!ok()) return;
    if (tier > 0) hush(0.03);
    const t = now() + (tier > 0 ? 0.035 : 0), d = out('sfx', 0), k = c * 0.5 + Math.min(5, tier) * 0.4; strain(tier, { d: 0.8, t });
    tier = Math.min(tier, 5 + Math.log2(1 + Math.max(0, tier - 5))); // the rest grows slowly past the ceiling; the strain is what grows
    if (tier > 0) { slam({ t, size: Math.min(1.2, tier / 4), dest: d }); jet({ t, d: Math.min(2.5, 0.35 + tier * 0.12), f0: 120, glide: 1.6, gain: 0.12 + tier * 0.04, dest: d }); }
    if (tier >= 3) explode({ t, size: Math.min(6, (tier - 2) * 0.3), dest: d });
    sub({ t, f: 90, f2: 30, d: Math.min(2.5, 0.3 + tier * 0.08), gain: 0.5 + k * 0.4, dest: d });
    noise({ buf: brown, t, a: 0.003, d: Math.min(2.5, 0.25 + tier * 0.06), gain: 0.4 + k * 0.3, dest: d, filter: 'lowpass', f: 1800, f2: 150, fTime: 0.25, shaper: softCurve });
    noise({ t: t + 0.02, a: 0.02, d: Math.min(2.5, 0.35 + tier * 0.1), gain: 0.15 + tier * 0.06, dest: d, filter: 'bandpass', f: 500, f2: 4000, q: 0.9, fTime: 0.35, verbAmt: 0.35 }); // the air rushing past, upward
    if (tier > 0) crack({ t, gain: 0.3 + tier * 0.1, dest: d, f: 2400, d: 0.025 });
  }
  function rushBurn(bonus) { // Weight poured into the step: each one a notch higher
    if (!ok()) return;
    const t = now(), d = out('sfx', 0);
    tone({ type: 'triangle', f: 330 * Math.pow(2, Math.min(6, bonus) / 12 / 1.2), t, a: 0.002, d: 0.12, gain: 0.12, dest: d, verbAmt: 0.3 });
    crack({ t, gain: 0.15, dest: d, f: 4000, d: 0.01 }); strain(bonus / 1.2, { d: 0.3, gain: 0.3, kind: 'rush' });
  }
  function rushLost() { // the Weight's raise runs out: a falling note, a breath of air
    if (!ok()) return;
    const t = now(), d = out('sfx', 0);
    tone({ type: 'triangle', f: 520, f2: 180, t, a: 0.005, d: 0.28, gain: 0.1, dest: d, verbAmt: 0.25 });
    noise({ t, a: 0.01, d: 0.2, gain: 0.08, dest: d, filter: 'bandpass', f: 1800, f2: 500, q: 1.2 });
  }
  // The grapple, pass 2 (the user: "the sfx, the fx, the camera work... nowhere near Pathfinder"):
  // a pneumatic launch and the cable singing out; a bite with a twang of tension; a winch that winds up with
  // your speed for as long as you ride it; a snap and a rush when it lets go; a dry clack when it can't reach.
  function grappleFire(flight = 0.1) {
    if (!ok()) return;
    const t = now(), d = out('sfx', 0.2);
    noise({ buf: brown, t, a: 0.002, d: 0.08, gain: 1.65, dest: d, filter: 'lowpass', f: 700 }); // the pneumatic thump
    noise({ t, a: 0.001, d: 0.05, gain: 0.9, dest: d, filter: 'bandpass', f: 3000, q: 2 });
    tone({ type: 'sawtooth', f: 1900, f2: 700, t, a: 0.004, d: flight + 0.08, gain: 0.105, dest: d }); // the cable paying out
    noise({ t, a: 0.01, d: flight + 0.05, gain: 0.36, dest: d, filter: 'bandpass', f: 5000, f2: 2000, q: 4 });
  }
  function grappleAttach() {
    if (!ok()) return;
    const t = now(), d = out('sfx', 0.2);
    noise({ buf: brown, t, a: 0.001, d: 0.1, gain: 0.5, dest: d, filter: 'lowpass', f: 1200 }); // the bite
    crack({ t, gain: 0.35, dest: d, f: 2600, d: 0.012 });
    tone({ type: 'triangle', f: 196, f2: 262, t: t + 0.01, a: 0.003, d: 0.45, gain: 0.14, dest: d, verbAmt: 0.3 }); // the twang as it goes taut
    tone({ type: 'sine', f: 392, f2: 523, t: t + 0.01, a: 0.003, d: 0.3, gain: 0.05, dest: d });
  }
  let reelO = null, reelG = null, reelF = null;
  function grappleReel(k = 0) { // the winch: a held motor whine that climbs with your speed
    if (!ctx || !started) return;
    if (!reelO && k > 0) {
      reelO = ctx.createOscillator(); reelO.type = 'sawtooth'; reelO.frequency.value = 120;
      reelF = ctx.createBiquadFilter(); reelF.type = 'bandpass'; reelF.Q.value = 5; reelF.frequency.value = 800;
      reelG = ctx.createGain(); reelG.gain.value = 0; reelO.connect(reelF); reelF.connect(reelG); reelG.connect(sfx); reelO.start();
    }
    if (!reelO) return;
    const t = now();
    glide(reelO.frequency, 110 + k * 380, t, 0.05); glide(reelF.frequency, 600 + k * 2600, t, 0.05);
    glide(reelG.gain, k > 0 ? 0.025 + k * 0.05 : 0, t, k > 0 ? 0.04 : 0.06);
    if (k <= 0) { const o = reelO, g = reelG; reelO = null; setTimeout(() => { try { o.stop(); o.disconnect(); g.disconnect(); } catch (e) { /* gone */ } }, 400); }
  }
  // Big air (movement.js bigAir). The G on a hard climb: a sub pressing down and a roar climbing under it.
  let liftO = null, liftG, liftN, liftF, liftNG;
  function lift(k = 0) {
    if (!ctx || !started) return;
    if (!liftO && k > 0.02) {
      liftO = ctx.createOscillator(); liftO.type = 'sine'; liftO.frequency.value = 40;
      liftG = ctx.createGain(); liftG.gain.value = 0; liftO.connect(liftG); liftG.connect(sfx); liftO.start();
      liftN = ctx.createBufferSource(); liftN.buffer = brown; liftN.loop = true;
      liftF = ctx.createBiquadFilter(); liftF.type = 'lowpass'; liftF.frequency.value = 200;
      liftNG = ctx.createGain(); liftNG.gain.value = 0; liftN.connect(liftF); liftF.connect(liftNG); liftNG.connect(sfx); liftN.start();
    }
    if (!liftO) return;
    const t = now();
    glide(liftO.frequency, 36 + k * 26, t, 0.12); glide(liftG.gain, muted ? 0 : k * 0.55, t, 0.08);
    glide(liftF.frequency, 180 + k * 1400, t, 0.1); glide(liftNG.gain, muted ? 0 : k * 0.3, t, 0.08);
    if (k <= 0.02) { const o = liftO, n = liftN, g = liftG, ng = liftNG; liftO = null; setTimeout(() => { try { o.stop(); n.stop(); o.disconnect(); n.disconnect(); g.disconnect(); ng.disconnect(); } catch (e) { /* gone */ } }, 500); }
  }
  function sonicBoom(k = 0.5) { // the barrier: a whip-crack, the body of a boom, a sub under it
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.5 + k * 0.3, dest: d, f: 3200, d: 0.012 });
    noise({ buf: brown, t: t + 0.01, a: 0.003, d: 0.35 + k * 0.3, gain: 0.35 + k * 0.35, dest: d, filter: 'lowpass', f: 900, f2: 120, fTime: 0.3 });
    sub({ t, f: 70, f2: 30, d: 0.4 + k * 0.2, gain: 0.5 + k * 0.4, dest: d });
  }
  function cloudPass(k = 0.5) { // through a deck of cloud: a soft wet whoosh
    if (!ok()) return; const t = now(), d = out('sfx', crand(-0.3, 0.3));
    noise({ t, a: 0.06, d: 0.45, gain: 0.12 + k * 0.14, dest: d, filter: 'bandpass', f: 500, f2: 2600, q: 0.8, verbAmt: 0.3 });
    noise({ t: t + 0.05, a: 0.02, d: 0.25, gain: 0.05 + k * 0.05, dest: d, filter: 'highpass', f: 5000 });
  }
  function apex() { // the top: the roar gone, one high breath of air hanging
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ t, a: 0.15, d: 0.6, gain: 0.05, dest: d, filter: 'bandpass', f: 3200, q: 3, verbAmt: 0.6 });
    tone({ type: 'sine', f: 1760, f2: 1720, t: t + 0.05, a: 0.2, d: 0.7, gain: 0.018, dest: d, verbAmt: 0.6 });
  }
  function grappleMiss() { // nothing to bite: a clink at the end of the line and the ratchet hauling it home
    if (!ok()) return; const t = now(), d = out('sfx', 0.2);
    tone({ type: 'triangle', f: 2400, f2: 2100, t, a: 0.001, d: 0.06, gain: 0.08, dest: d });
    for (let i = 0; i < 6; i++) noise({ t: t + 0.03 + i * 0.028, a: 0.001, d: 0.012, gain: 0.16 - i * 0.015, dest: d, filter: 'bandpass', f: 2600 - i * 120, q: 5 }); // the ratchet
    tone({ type: 'sawtooth', f: 500, f2: 1500, t: t + 0.02, a: 0.01, d: 0.18, gain: 0.04, dest: d }); // the winch, quick
  }
  function grappleStow() { if (!ok()) return; const t = now(), d = out('sfx', 0.2); noise({ t, a: 0.001, d: 0.025, gain: 0.3, dest: d, filter: 'bandpass', f: 1500, q: 3 }); tone({ type: 'sine', f: 330, f2: 250, t, a: 0.002, d: 0.06, gain: 0.08, dest: d }); } // back in the launcher
  function grappleDry() { // out of charges: the launcher coughs, and the hook just drops out and back
    if (!ok()) return; const t = now(), d = out('sfx', 0.2);
    noise({ buf: brown, t, a: 0.002, d: 0.05, gain: 0.12, dest: d, filter: 'lowpass', f: 400 });
    noise({ t, a: 0.001, d: 0.02, gain: 0.12, dest: d, filter: 'bandpass', f: 1200, q: 4 });
    noise({ t: t + 0.05, a: 0.02, d: 0.12, gain: 0.08, dest: d, filter: 'highpass', f: 3000 }); // a hiss of air, nothing behind it
  }
  function grappleRelease(k = 0.3) {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.2 + k * 0.2, dest: d, f: 4200, d: 0.01 }); // the snap
    noise({ t, a: 0.01, d: 0.2 + k * 0.3, gain: 0.1 + k * 0.25, dest: d, filter: 'bandpass', f: 1800, f2: 500, q: 1.2 }); // the rush after
  }
  function grappleFail() { if (!ok()) return; const t = now(), d = out('sfx', 0.2); noise({ t, a: 0.001, d: 0.03, gain: 0.25, dest: d, filter: 'bandpass', f: 2200, q: 6 }); noise({ t: t + 0.07, a: 0.001, d: 0.03, gain: 0.18, dest: d, filter: 'bandpass', f: 1700, q: 6 }); }
  function diveStart() {
    if (!ok()) return;
    const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.7, dest: d, f: 2600, d: 0.015 });
    chirp({ t, f0: 1400, f1: 62, d: 0.2, gain: 0.9, dest: d }); // the fast dive into the growl
  }
  // The landing: every layer grows with the speed at impact, and nothing stops it growing.
  function diveImpact(v) {
    if (!ok()) return;
    const pre = Math.abs(now() - diveCutAt) < 0.12; diveCutAt = -1;  // the cut already happened before the ground
    duck.gain.cancelScheduledValues(now()); duck.gain.setValueAtTime(1, now());
    if (!pre) hush(0.05);
    const t = now() - (pre ? 0.05 : 0), d = out('sfx', 0), s = 0.6 + v / 40, len = 0.5 + Math.log2(1 + v / 20) * 0.35;
    explode({ t: t + 0.05, size: Math.min(1.5, v / 60), dest: d });
    crack({ t: t + 0.05, gain: 0.8, dest: d, f: 2400, d: 0.03 });
    sub({ t: t + 0.05, f: 120, f2: 22, d: len, gain: Math.min(1.4, 0.7 * s), dest: d });
    noise({ buf: brown, t: t + 0.05, a: 0.003, d: len * 1.2, gain: Math.min(1.3, 0.6 * s), dest: d, filter: 'lowpass', f: 2600, f2: 90, fTime: len, shaper: softCurve, verbAmt: 0.4 });
    noise({ t: t + 0.05, a: 0.004, d: 0.35, gain: 0.4, dest: d, filter: 'bandpass', f: 1600, f2: 300, q: 0.9, shaper: hardCurve });
    ring({ f: 140, t: t + 0.06, gain: Math.min(0.5, 0.15 * s), d: len * 1.6, dest: d, verbAmt: 0.8, partials: [1, 1.51, 2.3] });
    chirp({ t: t + 0.05, f0: 3200, f1: 30, d: 0.5 + Math.min(0.6, v * 0.006), gain: Math.min(0.9, 0.4 + v * 0.006), dest: d, verbAmt: 0.3 });
    tail({ t: t + 0.08, d: 1.5 + Math.min(4, v * 0.04), gain: Math.min(0.7, 0.3 + v * 0.005), dest: d });
    crackle({ t: t + 0.05, d: 0.8 + v * 0.01, n: Math.floor(10 + Math.min(40, v * 0.4)), gain: 0.3, dest: d });
    if (v > 45) noise({ buf: brown, t: t + 0.2, a: 0.2, d: 1 + v * 0.01, gain: Math.min(0.6, v * 0.006), dest: out('world', 0), filter: 'lowpass', f: 300, f2: 60, verbAmt: 0.5 }); // the building answers
  }
  function waveBoom(v) {
    if (!ok()) return;
    const t = now(), d = out('sfx', 0);
    const k = Math.min(1, v / 55); // a low-level wave is a heavy whump; the blast is for a charged one
    if (k > 0.6) explode({ t, size: Math.min(0.8, v / 120), dest: d });
    else noise({ buf: brown, t, a: 0.005, d: 0.25 + k * 0.3, gain: 0.12 + k * 0.3, dest: d, filter: 'lowpass', f: 600 });
    noise({ t, a: 0.02, d: 0.4, gain: 0.12 + 0.23 * k, dest: d, filter: 'bandpass', f: 300, f2: 2400, q: 0.8, verbAmt: 0.5 });
    tone({ type: 'sine', f: 70, f2: 40, t, a: 0.01, d: 0.5, gain: Math.min(0.7, 0.1 + v * 0.01), dest: d });
  }

  // The small waves had almost nothing to hear (the user, 2026-10-01: the wave "lacks some sfx at the smaller levels"): a
  // new layer, loudest at level 0 and gone by the big ones (which have their blast): the blade lets go with a ring and a
  // crack, and a skim of grit rolls outward with the ring, falling in pitch as it travels.
  function waveRoll(k = 1, dur = 0.5) {
    if (!ok() || k <= 0) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.35 * k, dest: d, f: 3200, d: 0.015 });
    ring({ f: 988, t, gain: 0.06 * k, d: 0.9, dest: d, verbAmt: 0.5, partials: [1, 2.4, 4.1], bright: 0.7 });
    noise({ t, a: 0.01, d: dur + 0.15, gain: 0.3 * k, dest: d, filter: 'bandpass', f: 3400, f2: 600, q: 1.4, fTime: dur }); // the front, rolling away
    noise({ buf: brown, t, a: 0.004, d: 0.3 + dur * 0.5, gain: 0.35 * k, dest: d, filter: 'lowpass', f: 380, f2: 110 });
    for (let i = 0; i < 5; i++) noise({ buf: brown, t: t + 0.05 + i * dur / 5, a: 0.002, d: 0.07, gain: 0.16 * k * (1 - i / 6), dest: d, filter: 'lowpass', f: 700 - i * 80 }); // stone kicked up along the way
  }

  // ── the heavier kit (2026-10-01, RESEARCH "Punchy sound, not cartoon sound") ─────────────────────────────────────────
  // The user: "Your capabilities are too basic and retro, I want more punchy and power sfx ... still too old timey nintendo
  // cartooney gamey." What reads as cartoon is a clean tone you can hear sliding (sub()'s 120→36 Hz sine, the saw's 180→60):
  // the ear follows the pitch and hears "bwow". What reads as real is a dense, broadband snap, an inharmonic material that
  // rings for a moment (modes), a body with no audible slide, saturation and glue, the space around it, and width.
  // These are new pieces; the old sounds don't use them (Q44 stands until the user says otherwise).
  function bus(pan = 0, { drive = 0, comp = true, width = 0, to = null } = {}) { // one sound's own glue: saturation, then a compressor that lets the snap through
    const inp = ctx.createGain(); let node = inp;
    if (drive) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(drive); ws.oversample = '2x'; node.connect(ws); node = ws; }
    const dc = ctx.createBiquadFilter(); dc.type = 'highpass'; dc.frequency.value = 22; dc.Q.value = 0.6; node.connect(dc); node = dc; // a shaper turns silence into a constant offset (an even curve has no zero point): a DC block, or it hums at -60 dB forever (measured 2026-10-01)
    if (comp) { const c = ctx.createDynamicsCompressor(); c.threshold.value = -18; c.knee.value = 4; c.ratio.value = 5; c.attack.value = 0.006; c.release.value = 0.09; node.connect(c); node = c; } // 6 ms attack: the transient gets through before the squeeze
    node.connect(to || out('sfx', pan)); return inp; // to: another node to land in (strain's level, after the drive)
  }
  // A struck material: a short noise burst rings a bank of narrow resonators at the material's own (inharmonic) modes.
  // Decay per mode sets the material (steel rings long and high, stone is short and dull, flesh barely rings at all).
  const MAT = {
    katana: { f: 1650, r: [1, 2.756, 5.404, 8.933, 13.34], d: [0.5, 0.32, 0.2, 0.12, 0.08], g: [1, 0.7, 0.5, 0.32, 0.2] },
    stone: { f: 340, r: [1, 1.59, 2.14, 2.65, 3.91, 5.2], d: [0.09, 0.07, 0.06, 0.05, 0.035, 0.025], g: [1, 0.8, 0.7, 0.6, 0.4, 0.3] },
    slab: { f: 120, r: [1, 1.71, 2.4, 3.3, 4.6], d: [0.22, 0.15, 0.11, 0.08, 0.05], g: [1, 0.7, 0.5, 0.4, 0.25] },
    body: { f: 180, r: [1, 1.43, 2.1, 2.9], d: [0.05, 0.04, 0.03, 0.02], g: [1, 0.6, 0.4, 0.2] },
  };
  let impBuf = null;
  function modal({ t = now(), mat = 'katana', pitch = 1, gain = 0.3, dest, damp = 1, verbAmt = 0 }) {
    const M = MAT[mat], s = ctx.createBufferSource();
    if (!impBuf || impBuf.sampleRate !== ctx.sampleRate) { impBuf = ctx.createBuffer(1, 96, ctx.sampleRate); const d = impBuf.getChannelData(0); d[0] = 1; for (let i = 1; i < 96; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 14) * 0.6; } // the strike: a spike and a breath of noise (~2 ms)
    s.buffer = impBuf; const eg = ctx.createGain(); eg.gain.value = 1; s.connect(eg);
    M.r.forEach((r, i) => {
      const f = M.f * pitch * r * (1 + crand(-0.012, 0.012)); if (f > 18000) return; const dec = M.d[i] * damp;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = Math.min(900, Math.PI * f * dec / 6.9); // Q from the decay time (-60 dB)
      const g = ctx.createGain(); g.gain.value = gain * M.g[i] * bp.Q.value * ctx.sampleRate / (2 * Math.PI * f) * 6; // a narrow band rings only as loud as its bandwidth lets an impulse in: this makes each mode ring at about `gain`
      eg.connect(bp); bp.connect(g); g.connect(dest);
      if (verbAmt) { const v = ctx.createGain(); v.gain.value = verbAmt * wetK; g.connect(v); v.connect(verbSend); }
    });
    s.start(t); s.stop(t + 0.01);
  }
  // The body of a hit, felt not heard: a sine that drops from a knock to its note in ~12 ms (too fast to hear as a slide),
  // then holds there and dies, driven into saturation so its harmonics carry it on small speakers.
  function thump({ t = now(), f = 55, from = 3.2, drop = 0.012, d = 0.35, gain = 0.8, dest, click = 0.4 }) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * from, t); o.frequency.exponentialRampToValueAtTime(f, t + drop);
    const ws = ctx.createWaveShaper(); ws.curve = distCurve(3);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.002); g.gain.setTargetAtTime(gain * 0.55, t + 0.03, 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const dc = ctx.createBiquadFilter(); dc.type = 'highpass'; dc.frequency.value = 22;
    o.connect(ws); ws.connect(dc); dc.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02);
    if (click) noise({ t, a: 0.0002, d: 0.003, gain: click, dest, filter: 'lowpass', f: 3500 }); // the beater: what tells the ear "now"
  }
  // The snap: three micro-transients stacked in 3 ms (air crack, mid knock, a saturated bite). Dense and broadband; no pitch.
  function snap({ t = now(), gain = 0.8, dest, bright = 1 }) {
    noise({ t, a: 0.0002, d: 0.0025, gain: gain * bright, dest, filter: 'highpass', f: 4500, q: 0.6 });
    noise({ t: t + 0.0007, a: 0.0002, d: 0.006, gain: gain * 0.8, dest, filter: 'bandpass', f: 1900, q: 0.9, shaper: hardCurve });
    noise({ t: t + 0.0015, a: 0.0003, d: 0.012, gain: gain * 0.6, dest, filter: 'lowpass', f: 900 });
  }
  // The crunch: the mids of a hit, saturated, short. This is the part a phone or laptop speaker actually plays.
  function crunch({ t = now(), f = 650, d = 0.06, gain = 0.5, dest, q = 0.8 }) {
    noise({ t, a: 0.0005, d, gain, dest, filter: 'bandpass', f, f2: f * 0.55, q, shaper: hardCurve, fTime: d });
    noise({ buf: brown, t, a: 0.0005, d: d * 1.6, gain: gain * 0.7, dest, filter: 'bandpass', f: f * 0.45, q: 1.2, shaper: softCurve });
  }
  // Grit: many tiny grains through a band, their gaps widening like debris settling under gravity (n grains over d seconds).
  function grit({ t = now(), d = 0.6, n = 30, f = 2500, q = 3, gain = 0.25, dest, settle = true, spread = 0.6 }) {
    for (let i = 0; i < n; i++) {
      const u = i / n, tt = t + (settle ? Math.pow(u, 0.6) : u) * d + crand(-0.01, 0.01) * d;
      const g = gain * (1 - u * 0.85) * crand(0.4, 1), p = out('sfx', crand(-spread, spread));
      noise({ t: Math.max(t, tt), a: 0.0003, d: crand(0.002, 0.012), gain: g, dest: p, filter: 'bandpass', f: f * crand(0.6, 1.6), q });
    }
  }
  // A rush of air that rises (or falls) and is cut dead: wide (a different noise in each ear), never a tone.
  function air({ t = now(), d = 0.12, f0 = 600, f1 = 3000, gain = 0.3, dest, q = 1.4, cut = true }) {
    for (const side of [-0.7, 0.7]) {
      const p = ctx.createStereoPanner(); p.pan.value = side; p.connect(dest);
      const s = ctx.createBufferSource(); s.buffer = pink; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
      bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + d);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + d * (cut ? 0.92 : 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + (cut ? 0.004 : d));
      s.connect(bp); bp.connect(g); g.connect(p); s.start(t, crand(0, 1.5)); s.stop(t + d * 2 + 0.02);
    }
  }
  // The rooftops answering: two short slaps off the buildings, darker each time (a city at night is a hard, open space).
  function slap({ t = now(), src, gain = 0.25, times = [0.083, 0.151], lp = 2200 }) {
    times.forEach((dt, i) => { const dl = ctx.createDelay(0.5); dl.delayTime.value = dt; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp / (i + 1); const g = ctx.createGain(); g.gain.value = gain * wetK / (i + 1); const p = ctx.createStereoPanner(); p.pan.value = i ? 0.6 : -0.6; src.connect(dl); dl.connect(f); f.connect(g); g.connect(p); p.connect(bakeCap ? bakeCap.slap : sfx); });
  }
  // Fire: a roar (noise in the low mids, breathing) with crackle in it.
  function roar({ t = now(), d = 0.7, gain = 0.3, dest, f = 700 }) {
    noise({ buf: pink, t, a: 0.03, d, gain, dest, filter: 'bandpass', f, f2: f * 0.5, q: 0.8, fTime: d, shaper: softCurve });
    crackle({ t: t + 0.02, d: d * 0.9, n: Math.round(d * 40), gain: gain * 0.7, dest });
  }

  // ── charge level 3, every beat its own (CS-155, built from the kit above) ──
  function elimBlink(step = 0) { // displaced air: a tear that rises and is cut dead, the pop of the space closing, a cyan fizz
    if (!ok()) return; const t = now(), B = bus(0, { drive: 1.5 }); // (level 3's four sounds stay as they are in both sets: the user, 2026-10-02)
    air({ t, d: 0.07, f0: 900 + step * 150, f1: 5200, gain: 0.45, dest: B });
    snap({ t: t + 0.07, gain: 0.45, dest: B, bright: 1.2 }); crunch({ t: t + 0.07, f: 1400 + step * 200, d: 0.03, gain: 0.3, dest: B });
    thump({ t: t + 0.07, f: 70 + step * 6, from: 2.4, d: 0.08, gain: 0.1, dest: B, click: 0 });
    grit({ t: t + 0.07, d: 0.09, n: 10, f: 8000, q: 6, gain: 0.08, dest: B, settle: false, spread: 0.9 }); // the hologram's fizz
  }
  function elimCut(step = 0, { pan = 0, n = 1 } = {}) { // steel through someone: the snap, the blade's short ring (a cut, not a clang), the tear, the body
    if (!ok()) return; const t = now(), B = bus(pan * 0.6, { drive: 1.5 }), more = Math.min(3, Math.max(0, n - 1));
    snap({ t, gain: 1, dest: B, bright: 1.2 }); crunch({ t: t + 0.001, f: [700, 560, 820][step % 3], d: 0.07, gain: 0.55, dest: B });
    modal({ t, mat: 'katana', pitch: [1, 0.84, 1.12][step % 3] * crand(0.98, 1.02), gain: 0.12, dest: B, damp: 0.45, verbAmt: 0.15 });
    noise({ t: t + 0.002, a: 0.001, d: 0.11, gain: 0.5, dest: B, filter: 'bandpass', f: 3200, f2: 900, q: 1.2, shaper: softCurve }); // the tear
    modal({ t: t + 0.004, mat: 'body', pitch: crand(0.9, 1.1), gain: 0.5, dest: B });
    thump({ t: t + 0.004, f: [52, 46, 58][step % 3], d: 0.22, gain: 0.38, dest: B, click: 0 });
    for (let i = 0; i < more; i++) { const tt = t + 0.018 + i * crand(0.012, 0.02); snap({ t: tt, gain: 0.45, dest: B, bright: 0.6 }); modal({ t: tt, mat: 'body', pitch: crand(0.8, 1.2), gain: 0.35, dest: B }); } // whoever stood beside them
    if (step === 0) { air({ t: t + 0.01, d: 0.16, f0: 400, f1: 2400, gain: 0.25, dest: B, cut: false }); roar({ t: t + 0.01, d: 0.3, gain: 0.12, dest: B, f: 1100 }); } // the launch: they go up on a gust, the cut white hot
    if (step === 1) air({ t: t + 0.005, d: 0.14, f0: 2600, f1: 380, gain: 0.22, dest: B, cut: false }); // driven down
    if (step === 2) air({ t: t + 0.005, d: 0.14, f0: 500, f1: 3400, gain: 0.2, dest: B, cut: false }); // and back up
    slap({ t, src: B, gain: 0.16 });
  }
  function elimRaise() { // the overhead held: the blade sings faintly, the air pulls in under it (rising, cut dead by the slam)
    if (!ok()) return; const t = now(), B = bus(0, {});
    modal({ t, mat: 'katana', pitch: 1.5, gain: 0.05, dest: B, damp: 1.4, verbAmt: 0.5 });
    air({ t: t + 0.04, d: 0.46, f0: 180, f1: 1400, gain: 0.16, dest: B, q: 0.9 });
    noise({ buf: brown, t: t + 0.04, a: 0.4, d: 0.06, gain: 0.25, dest: B, filter: 'lowpass', f: 160 }); // the pressure building
  }
  // Level 3's chase (2026-10-05, the user: "a bit too quite between hit 2 and 3, could use maybe some kind of a build up sound? Maybe
  // give the character a movement sound too considering how rapid the movements are?"). The build-up runs from the rising cut to the
  // slam (d: seconds until it lands): pressure that swells, air pulled in and rising, the blade's ring climbing, cut dead by the slam.
  function elimBuild({ d = 0.55 } = {}) {
    if (!ok()) return; const t = now(), B = bus(0, {});
    noise({ buf: brown, t, a: d * 0.9, d: 0.05, gain: 0.07, dest: B, filter: 'lowpass', f: 120, f2: 260, fTime: d }); // the pressure building under them (levels: under the slam, -14 LUFS)
    noise({ t, a: d * 0.85, d: 0.04, gain: 0.05, dest: B, filter: 'bandpass', f: 700, f2: 5200, q: 2.2, fTime: d }); // the air sucked in, rising
    air({ t: t + d * 0.3, d: d * 0.7, f0: 300, f1: 4200, gain: 0.12, dest: B, q: 1.1, cut: true });
    for (let i = 0; i < 3; i++) modal({ t: t + d * (0.15 + i * 0.27), mat: 'katana', pitch: 1.2 + i * 0.32, gain: 0.0025 + i * 0.002, dest: B, damp: 1.2, verbAmt: 0.35 }); // the blade singing higher (resonators ring loud: measured, 2026-10-05)
  }
  // The timed press opening (2026-10-05, the user: "the visual cues, to let the player know that they are supposed to input something
  // should be stronger"): a glint off the blade, high and short, so the ear catches the window too; the last one (the press into the
  // overhead, the one you can hold) glints twice, rising.
  function elimCue({ last = false } = {}) {
    if (!ok()) return; const t = now(), B = bus(0, {});
    modal({ t, mat: 'katana', pitch: 2.4, gain: 0.0042, dest: B, damp: 1.6, verbAmt: 0.3 });
    noise({ t, a: 0.001, d: 0.035, gain: 0.085, dest: B, filter: 'highpass', f: 6500 }); // the tick of light on the edge
    if (last) modal({ t: t + 0.07, mat: 'katana', pitch: 3.0, gain: 0.0035, dest: B, damp: 1.6, verbAmt: 0.3 });
  }
  // The body labouring under a charge past its old ceiling (2026-10-05; the user: "Sounds at extreme charges just keep getting higher
  // pitched, I was hoping for more bassy, hefty gnarly sounds, like the body struggling to keep up"; then "it's lacking complexity, make it
  // more deeper and diverse, you know the kinda sound we have for diving down? ... a sound that starts getting as full as that", and
  // "Sprint charge should sound different than jump charge"). Two parts. strainHold: a held bed while the charge climbs past the ceiling,
  // built like the dive's drone (detuned saws through a filter that opens as it grows, a rumble under it), a different body for each
  // move. strain: what each level adds on top, picked at random from that move's own set so no two ticks are the same.
  //   jump  the ground and the knees: a low growl, stone giving, the frame creaking, the heart thumping
  //   rush  the rig under pressure: an engine-like chug, gas hissing harder, metal groaning and pinging
  //   wheel the blades turning faster than they should: a whirr in the air, steel singing low, a vortex
  //   wave  the roof under the buried blade: deeper than the jump, more stone, more rumble
  const STRAIN = {
    jump: { f: 50, wave: 'sawtooth', det: 1.008, lp: [180, 260], q: 1.2, nf: 220, am: 0, hiss: 0 },
    rush: { f: 41, wave: 'square', det: 1.012, lp: [260, 320], q: 2.2, nf: 160, am: [9, 3.5], hiss: [2600, 1.8] },
    wheel: { f: 68, wave: 'sawtooth', det: 1.02, lp: [320, 380], q: 3, nf: 300, am: [18, 6], hiss: [900, 1.2] },
    wave: { f: 38, wave: 'sawtooth', det: 1.005, lp: [140, 200], q: 1, nf: 150, am: 0, hiss: 0 },
  };
  const strainBeds = {};
  function strainHold(kind, lv, from = 5) {
    if (!ctx || !started) return; const C = STRAIN[kind]; if (!C) return;
    let S = strainBeds[kind];
    const s = lv - from + 2, on = !muted && s > 0, k = on ? Math.log2(1 + s) : 0; // from two levels under the ceiling, out of silence: it grows into the charge (the user: "they kinda start abruptly and don't feel like they belong")
    if (!S) { if (!on) return;
      S = strainBeds[kind] = {}; S.F = ctx.createBiquadFilter(); S.F.type = 'lowpass'; S.F.Q.value = C.q; S.F.frequency.value = C.lp[0];
      const ws = ctx.createWaveShaper(); ws.curve = distCurve(3); S.G = ctx.createGain(); S.G.gain.value = 0; S.AM = ctx.createGain(); S.AM.gain.value = 1;
      S.A = ctx.createOscillator(); S.A.type = C.wave; S.A.frequency.value = C.f; S.B = ctx.createOscillator(); S.B.type = C.wave; S.B.frequency.value = C.f * C.det;
      S.C = ctx.createOscillator(); S.C.type = 'sine'; S.C.frequency.value = C.f / 2; const cg = ctx.createGain(); cg.gain.value = 0.8; S.C.connect(cg); cg.connect(S.F); // an octave under: the weight
      S.A.connect(S.F); S.B.connect(S.F); S.F.connect(ws); ws.connect(S.AM); S.AM.connect(S.G); S.G.connect(sfx);
      if (C.am) { S.L = ctx.createOscillator(); S.L.frequency.value = C.am[0]; S.LG = ctx.createGain(); S.LG.gain.value = 0.5; S.L.connect(S.LG); S.LG.connect(S.AM.gain); S.L.start(); } // the chug / the whirr
      const n = ctx.createBufferSource(); n.buffer = brown; n.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = C.nf; S.NF = nf;
      S.N = ctx.createGain(); S.N.gain.value = 0; n.connect(nf); nf.connect(S.N); S.N.connect(sfx); n.start();
      if (C.hiss) { const h = ctx.createBufferSource(); h.buffer = white; h.loop = true; const hf = ctx.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = C.hiss[0]; hf.Q.value = C.hiss[1]; S.HF = hf;
        S.H = ctx.createGain(); S.H.gain.value = 0; h.connect(hf); hf.connect(S.H); if (C.am) S.H.connect(S.AM); else S.H.connect(sfx); h.start(); } // the pressure (rush) / the vortex (wheel)
      S.A.start(); S.B.start(); S.C.start();
    }
    const t = now(), K = Math.min(7, k);
    glide(S.G.gain, on ? Math.min(0.3, 0.05 * K) : 0, t, on ? 0.5 : 0.08);
    glide(S.N.gain, on ? Math.min(0.55, 0.085 * K) : 0, t, on ? 0.5 : 0.08);
    glide(S.F.frequency, C.lp[0] + C.lp[1] * K, t, 0.2); glide(S.NF.frequency, C.nf + 60 * K, t, 0.2); // it fills up as it grows, as the dive does with speed
    const f = C.f - Math.min(C.f * 0.35, 2.2 * K); glide(S.A.frequency, f, t, 0.3); glide(S.B.frequency, f * (C.det + 0.002 * K), t, 0.3); glide(S.C.frequency, f / 2, t, 0.3); // lower and rougher, never higher
    if (S.L) glide(S.L.frequency, C.am[0] + C.am[1] * K, t, 0.2);
    if (S.H) { glide(S.H.gain, on ? Math.min(0.25, 0.04 * K) : 0, t, on ? 0.5 : 0.08); glide(S.HF.frequency, C.hiss[0] * (1 + 0.08 * K), t, 0.2); }
  }
  function strain(lv, { from = 5, d = 0.45, pan = 0, t = now(), gain = 1, kind = 'jump' } = {}) { // gain: ~0.3 for a charge's ticks, 1 for its launch
    const s = lv - from; if (s <= 0 || !ok()) return; const k = Math.log2(1 + s), K = Math.min(7, k);
    const G = ctx.createGain(), B = bus(pan * 0.5, { drive: 2 + Math.min(6, k * 1.5), to: G }); G.gain.value = gain; G.connect(out('sfx', pan * 0.5)); // the level after the drive (before it, the drive put it back)
    const D = d + 0.08 * Math.min(8, k), n = 2 + Math.min(4, Math.floor(k)), ease = Math.min(1, s / 3), g = (x) => Math.min(0.7, x * (1 + 0.25 * K) * ease); // eased in over the first three levels
    // the common ground: a sub that drops and a rumble, so every kind has weight under it
    sub({ t, f: 70 - 3 * K, f2: 28, d: D, gain: g(0.35), dest: B });
    noise({ buf: brown, t, a: 0.03, d: D, gain: g(0.18), dest: B, filter: 'lowpass', f: 160, f2: 55, fTime: D });
    const pickN = (arr) => { const out = arr.slice(); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(crand(0, i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out.slice(0, n); };
    const SET = {
      jump: [() => modal({ t: t + crand(0, 0.04), mat: 'slab', pitch: Math.max(0.35, 0.7 - 0.04 * K) * crand(0.9, 1.1), gain: g(0.3), dest: B, damp: 0.6 }), // the roof taking it
        () => { for (let i = 0; i < 1 + Math.min(4, Math.floor(K)); i++) modal({ t: t + 0.03 + i * crand(0.04, 0.1), mat: 'body', pitch: crand(0.35, 0.6), gain: g(0.18), dest: B }); }, // knees, the frame creaking
        () => crunch({ t: t + crand(0.02, 0.1), f: crand(260, 520), d: 0.09, gain: g(0.3), dest: B }), // stone giving
        () => grit({ t: t + 0.02, d: D, n: Math.min(40, 8 + 5 * K), f: 600, q: 2, gain: g(0.12), dest: B, settle: false }),
        () => { for (let i = 0; i < 2; i++) thump({ t: t + 0.08 + i * Math.max(0.09, 0.2 - 0.015 * K), f: 48, d: 0.14, gain: g(0.3), dest: B, click: 0 }); }, // the heart, faster as it climbs
        () => tone({ type: 'sawtooth', f: 46 - 2 * K, f2: 34, t, a: 0.03, d: D, gain: g(0.12), dest: B, detune: crand(-25, 25) })], // a groan
      rush: [() => modal({ t: t + crand(0, 0.05), mat: 'plate', pitch: Math.max(0.3, 0.55 - 0.03 * K) * crand(0.9, 1.1), gain: g(0.12), dest: B, damp: 0.5 }), // the rig's metal groaning
        () => modal({ t: t + crand(0.02, 0.1), mat: 'cable', pitch: crand(0.4, 0.7), gain: g(0.15), dest: B, damp: 0.7 }), // a strap pulled taut
        () => gas({ t: t + crand(0, 0.06), d: 0.2 + 0.03 * K, gain: g(0.25), dest: B, f: crand(1800, 2800), flutter: 18 + 4 * K }), // a valve venting
        () => { for (let i = 0; i < 3 + Math.min(5, Math.floor(K)); i++) crunch({ t: t + i * Math.max(0.03, 0.07 - 0.005 * K), f: crand(900, 1500), d: 0.025, gain: g(0.12), dest: B, q: 2 }); }, // the canisters rattling
        () => tone({ type: 'square', f: 36 - K, f2: 30, t, a: 0.02, d: D, gain: g(0.08), dest: B }), // the engine of it lugging
        () => noise({ t, a: 0.01, d: D * 0.8, gain: g(0.15), dest: B, filter: 'bandpass', f: 1400, f2: 500, q: 3, fTime: D })], // pressure sagging
      wheel: [() => modal({ t, mat: 'katana', pitch: Math.max(0.3, 0.55 - 0.03 * K), gain: g(0.01), dest: B, damp: 0.5, verbAmt: 0.2 }), // the blades singing low
        () => air({ t, d: D, f0: 900, f1: 250, gain: g(0.25), dest: B, q: 1.6, cut: false }), // the vortex dragging air down
        () => grit({ t: t + 0.02, d: D, n: Math.min(40, 10 + 5 * K), f: 1800, q: 4, gain: g(0.1), dest: B, settle: false }),
        () => { for (let i = 0; i < 4; i++) air({ t: t + i * 0.05, d: 0.06, f0: 400, f1: 1600, gain: g(0.12), dest: B, cut: true }); }, // whips, round and round
        () => tone({ type: 'sawtooth', f: 62 - 2 * K, f2: 44, t, a: 0.02, d: D, gain: g(0.1), dest: B, detune: 30 })],
      wave: [() => modal({ t, mat: 'stone', pitch: Math.max(0.3, 0.6 - 0.04 * K), gain: g(0.35), dest: B }),
        () => modal({ t: t + 0.05, mat: 'slab', pitch: Math.max(0.3, 0.5 - 0.03 * K), gain: g(0.3), dest: B, damp: 0.5 }),
        () => crunch({ t: t + crand(0.02, 0.1), f: crand(200, 420), d: 0.12, gain: g(0.3), dest: B }),
        () => grit({ t: t + 0.02, d: D * 1.3, n: Math.min(50, 12 + 6 * K), f: 500, q: 2, gain: g(0.14), dest: B, settle: true }),
        () => noise({ buf: brown, t, a: 0.08, d: D * 1.4, gain: g(0.25), dest: B, filter: 'lowpass', f: 300, f2: 60, fTime: D })],
    };
    for (const fn of pickN(SET[kind] || SET.jump)) fn();
  }
  // The streak's perks that act (2026-10-05): STATIC's bolt jumping to another, VOID's parry going out through everyone near, HALO
  // taking a hit for the streak.
  function streakStatic(pan = 0) {
    if (!ok()) return; const t = now(), B = bus(pan * 0.7, {});
    crackle({ t, d: 0.09, n: 7, gain: 0.25, dest: B }); noise({ t, a: 0.001, d: 0.05, gain: 0.3, dest: B, filter: 'highpass', f: 4000 });
    tone({ type: 'square', f: 1900, f2: 700, t, a: 0.001, d: 0.05, gain: 0.03, dest: B });
  }
  function streakVoid() {
    if (!ok()) return; const t = now(), B = bus(0, { drive: 1.5 });
    sub({ t, f: 90, f2: 30, d: 0.35, gain: 0.5, dest: B }); air({ t, d: 0.3, f0: 2400, f1: 200, gain: 0.25, dest: B, cut: false }); // a pressure wave going out
    modal({ t: t + 0.01, mat: 'slab', pitch: 0.8, gain: 0.25, dest: B, damp: 0.6 });
  }
  function streakHalo() {
    if (!ok()) return; const t = now(), B = bus(0, {});
    for (const [p, dt] of [[2.0, 0], [2.52, 0.06], [3.0, 0.12]]) modal({ t: t + dt, mat: 'katana', pitch: p, gain: 0.006, dest: B, damp: 2.5, verbAmt: 0.6 }); // a rising chord, struck: kept
    noise({ t, a: 0.04, d: 0.5, gain: 0.08, dest: B, filter: 'bandpass', f: 5000, q: 1.5, verbAmt: 0.5 });
  }
  // Levels 1 and 2 as a pair (CS-218, 2026-10-05). The spray: a flick of the blade and a fan of light scattering off it, glassy and
  // quick. Each tag: a small high ping where it lands (later the farther it flew, higher for each one). Each leg of the chain: a whip
  // of air and the tick of the edge going through, a step higher each time, so a long chain climbs.
  function lightSpray({ n = 0 } = {}) {
    if (!ok()) return; const t = now(), B = bus(0, {});
    air({ t, d: 0.12, f0: 900, f1: 5200, gain: 0.7, dest: B, q: 1.2, cut: true }); // the flick
    noise({ t: t + 0.01, a: 0.004, d: 0.22, gain: 0.3, dest: B, filter: 'bandpass', f: 7000, f2: 3000, q: 1.5, fTime: 0.22 }); // the light scattering
    for (let i = 0; i < 4; i++) modal({ t: t + 0.015 + i * crand(0.012, 0.022), mat: 'katana', pitch: crand(2.2, 3.2), gain: 0.005, dest: B, damp: 2, verbAmt: 0.3 }); // glints off the needles
  }
  function lightTag({ pan = 0, i = 1, d = 6 } = {}) {
    if (!ok()) return; const t = now() + Math.min(0.25, d / 55), B = bus(pan * 0.7, {});
    modal({ t, mat: 'katana', pitch: 2.6 + Math.min(6, i) * 0.12, gain: 0.0025, dest: B, damp: 1.8, verbAmt: 0.35 });
    noise({ t, a: 0.001, d: 0.03, gain: 0.06, dest: B, filter: 'highpass', f: 5500 });
  }
  function chainLeg({ i = 1, pan = 0 } = {}) {
    if (!ok()) return; const t = now(), B = bus(pan * 0.7, {}), k = Math.min(6, i);
    air({ t, d: 0.08, f0: 600 + 150 * k, f1: 3800 + 300 * k, gain: 0.9, dest: B, q: 1.1, cut: true });
    snap({ t: t + 0.01, gain: 0.45, dest: B, bright: 1.1 + 0.1 * k });
    modal({ t: t + 0.01, mat: 'katana', pitch: 1.6 + 0.15 * k, gain: 0.004, dest: B, damp: 1.4, verbAmt: 0.25 });
  }
  // The body moving that fast: a rush of air along each blink (kind 'blink'), and a howl that drops with her in the plunge ('fall').
  function elimRush({ kind = 'blink', pan = 0 } = {}) {
    if (!ok()) return; const t = now(), B = bus(pan * 0.7, {});
    if (kind === 'fall') { air({ t, d: 0.24, f0: 3000, f1: 300, gain: 0.9, dest: B, q: 0.9, cut: false }); gas({ t, d: 0.2, gain: 0.25, dest: B, f: 2400, flutter: 40 }); return; }
    air({ t, d: 0.13, f0: 300, f1: 3000, gain: 0.9, dest: B, q: 1.0, cut: true }); // a whip of air, across
    noise({ buf: pink, t: t + 0.01, a: 0.006, d: 0.1, gain: 0.45, dest: B, filter: 'bandpass', f: 1600, q: 0.8 }); // and the cloth, snapping after her
  }
  function elimSlam(n = 1, hold = 0.06) { // the roof breaks under the blade and burns: snap, stone, a body you feel, slabs thrown, fire, the buildings answering
    if (!ok()) return; const t = now(), B = bus(0, { drive: 2 }), r = t + Math.max(0.03, hold * 0.8);
    snap({ t, gain: 1, dest: B, bright: 1.2 }); crunch({ t, f: 520, d: 0.12, gain: 0.7, dest: B }); crunch({ t: r, f: 900, d: 0.08, gain: 0.4, dest: B });
    modal({ t, mat: 'katana', pitch: 0.7, gain: 0.1, dest: B, damp: 0.6, verbAmt: 0.3 });
    modal({ t: t + 0.002, mat: 'stone', pitch: crand(0.95, 1.05), gain: 0.7, dest: B });
    modal({ t: t + 0.004, mat: 'slab', pitch: 1, gain: 0.6, dest: B, verbAmt: 0.25 });
    thump({ t, f: 40, from: 4, drop: 0.016, d: 0.9, gain: 0.55, dest: B, click: 0 });
    noise({ buf: brown, t: r, a: 0.004, d: 1.2, gain: 0.3, dest: B, filter: 'lowpass', f: 1400, f2: 70, fTime: 1.1, verbAmt: 0.35 }); // the rumble after
    grit({ t: r + 0.04, d: 0.9, n: 34, f: 1800, q: 2.5, gain: 0.45, dest: B }); // slabs and chips raining back down
    roar({ t: r, d: 0.75, gain: 0.35, dest: B, f: 750 }); // the cut burning
    for (let i = 0; i < Math.min(4, n - 1); i++) modal({ t: t + 0.01 + i * 0.013, mat: 'body', pitch: crand(0.7, 1.1), gain: 0.4, dest: B }); // everyone it took
    slap({ t, src: B, gain: 0.3, times: [0.09, 0.17, 0.29] });
    duckWorld(0.25, Math.max(0.06, hold), 0.4);
  }

  // ── the kit, second pass (2026-10-02, CS-161; the user: "let's revamp them with the new system, and I want u to continue to improve
  // the sfx system ... give me a toggle to switch back and forth") ─────────────────────────────────────────────────────────────
  MAT.cable = { f: 210, r: [1, 2.01, 3.03, 4.07, 5.14, 6.25], d: [0.32, 0.24, 0.17, 0.12, 0.08, 0.05], g: [1, 0.6, 0.45, 0.3, 0.2, 0.12] }; // a taut, slightly stiff wire
  MAT.plate = { f: 520, r: [1, 1.48, 2.33, 2.97, 3.61, 4.87], d: [0.18, 0.14, 0.1, 0.08, 0.06, 0.04], g: [1, 0.8, 0.6, 0.5, 0.35, 0.25] }; // the rig's metal: gas canisters, buckles
  // The rooftops as a space: a stereo impulse with the first reflections off nearby walls (19-130 ms, alternating sides, darker each
  // bounce) and a short, dark diffuse tail. Built once per audio context; the new sounds send to it instead of the old generic hall.
  let roofV = null;
  let roofBuf = null;
  function roof() {
    if (bakeCap) return bakeCap.roof;
    if (roofV && roofV.ctx === ctx) return roofV.inp;
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.3);
    const taps = [[0.019, 0.55, 0], [0.031, 0.5, 1], [0.047, 0.38, 0], [0.071, 0.32, 1], [0.097, 0.24, 0], [0.13, 0.18, 1], [0.171, 0.12, 0]];
    let buf = roofBuf && roofBuf.sampleRate === sr ? roofBuf : null; // the rooftops' response, made once (a buffer works in any context)
    if (!buf) { buf = roofBuf = ctx.createBuffer(2, len, sr); for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) { const t = i / sr, k = 0.08 + 0.85 * Math.min(1, t / 0.9); lp += ((Math.random() * 2 - 1) - lp) * (1 - k); d[i] = lp * 0.22 * Math.exp(-t / 0.32) * Math.min(1, t / 0.03); } // the tail: its highs die first
      for (const [t, a, side] of taps) { const i0 = Math.floor((t + (ch !== side ? 0.0035 : 0)) * sr); for (let j = 0; j < 40 && i0 + j < len; j++) d[i0 + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / 9) * (ch === side ? 1 : 0.55); }
    } }
    const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = buf;
    const inp = ctx.createGain(); inp.gain.value = 1; const outG = ctx.createGain(); outG.gain.value = 0.9;
    inp.connect(conv); conv.connect(outG); outG.connect(master);
    roofV = { ctx, inp }; return inp;
  }
  function bus2(pan = 0, { drive = 1.5, space = 0.14, comp = true, world: w = false } = {}) { // bus(), plus the rooftops (and the world bus for others' sounds)
    const inp = ctx.createGain(); let node = inp;
    if (drive) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(drive); ws.oversample = '2x'; node.connect(ws); node = ws; }
    const dc = ctx.createBiquadFilter(); dc.type = 'highpass'; dc.frequency.value = 22; dc.Q.value = 0.6; node.connect(dc); node = dc;
    if (comp) { const c = ctx.createDynamicsCompressor(); c.threshold.value = -18; c.knee.value = 4; c.ratio.value = 5; c.attack.value = 0.006; c.release.value = 0.09; node.connect(c); node = c; }
    const tg = ctx.createGain(); tg.gain.value = Math.pow(10, trimDb / 20); node.connect(tg); node = tg; // the action's level (TRIM)
    node.connect(out(w ? 'world' : 'sfx', pan));
    if (space) { const sg = ctx.createGain(); sg.gain.value = space * wetK; node.connect(sg); sg.connect(roof()); }
    return inp;
  }
  const vary = (x, k = 0.06) => x * (1 + (Math.random() * 2 - 1) * k); // every sound a little different every time
  // A blade cutting air: a narrow band sweeping up then down (the pass), with the edge's whistle (a comb) riding it.
  function swish({ t = now(), d = 0.14, f0 = 500, f1 = 2600, gain = 0.3, dest, q = 2.4, edge = 0.5 }) {
    const s = ctx.createBufferSource(); s.buffer = pink; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + d * 0.55); bp.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + d);
    const g = ctx.createGain(), G = gain * 4.5; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(G, t + d * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d); // ×4.5: a narrow band of noise is quiet for its gain (measured: -26 dB at 0.22)
    s.connect(bp); bp.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.02);
    if (edge) flange({ t: t + d * 0.25, d: d * 0.6, f0: f1 * 1.4, f1: f1 * 0.9, gain: gain * edge * 0.5, dest, fb: 0.7, hp: 1200 });
  }
  function cloth({ t = now(), gain = 0.2, dest, n = 2 }) { // fabric snapping taut: a couple of short bands, a few ms apart
    for (let i = 0; i < n; i++) noise({ t: t + i * crand(0.006, 0.012), a: 0.001, d: crand(0.02, 0.04), gain: gain * (1 - i * 0.3), dest, filter: 'bandpass', f: crand(1100, 2600), q: 1.3 });
  }
  function gas({ t = now(), d = 0.25, gain = 0.3, dest, f = 3800, flutter = 28 }) { // pressurised gas from the rig: an instant hiss that sags, with a flutter in it
    const s = ctx.createBufferSource(); s.buffer = white; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(f, t); hp.frequency.exponentialRampToValueAtTime(f * 0.45, t + d);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const am = ctx.createGain(); am.gain.value = 0.75; const lfo = ctx.createOscillator(); lfo.frequency.value = vary(flutter, 0.2); const lg = ctx.createGain(); lg.gain.value = 0.25; lfo.connect(lg); lg.connect(am.gain);
    s.connect(hp); hp.connect(am); am.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.02); lfo.start(t); lfo.stop(t + d + 0.02);
  }
  function scuff({ t = now(), gain = 0.3, dest, wet = 0 }) { // a foot on stone: grit and a dull knock
    noise({ t, a: 0.002, d: 0.05, gain: gain * 0.7, dest, filter: 'bandpass', f: crand(1800, 3200), q: 1.1 });
    modal({ t, mat: 'stone', pitch: crand(1.1, 1.5), gain: gain * 0.35, dest, damp: 0.6 });
    if (wet) noise({ t: t + 0.004, a: 0.001, d: 0.07, gain: wet * gain, dest, filter: 'highpass', f: 5000 }); // rain on the roof: a splash
  }
  // ── Every action its own sound (CS-161, 2026-10-02) ────────────────────────────────────────────────────────────────────────
  // The user: "noticing reused sfx and fx again, everything must be unique and impactful", then "let's revamp them with the new
  // system ... give me a toggle to switch back and forth between the two". Each entry is [classic, new]: classic is exactly what
  // that action played before (often a sound shared with other actions); new is its own recipe on the kit above. A call site asks
  // for its ACTION (Sound.say('blink')), and Settings → Audio → "Classic sounds" picks which one plays.
  // (2026-10-12, FB-614 to FB-623: the user, after playing the deep kit: "I want all the old sounds back ... at least they feel and sound
  // matching to the visual on screen"; "classic sounds is a try option... why is it in settings!?". The choice is pause → Try options →
  // "Sounds": classic (the default), new, the deep kit. A pick there wins; untouched, the old setting decides (the dev tools set it))
  const soundSet = () => (typeof Variant !== 'undefined' && Variant.defs.sounds && Variant.v.sounds ? Variant.get('sounds') : Settings.get('classicSfx') ? 'classic' : 'new');
  const classicOn = () => soundSet() === 'classic';
  const deepOn = () => soundSet() === 'deep';
  // Architecture has its own contact, material and falling-weight voices (CS-192). These also play in Classic.
  // Short middles carry on a phone; cached takes keep a whole facade from building hundreds of live synth chains.
  function townGlass(o) {
    const t=now(),B=bus2(o.pan||0,{world:true,drive:1.2,space:.16});
    snap({t,gain:.7,bright:1.6,dest:B});crunch({t:t+.006,f:3200,d:.035,gain:.4,dest:B});
    for(let i=0;i<7;i++)modal({t:t+.018+i*.033,mat:'katana',pitch:crand(1.4,2.7),gain:.008*(1-i*.09),damp:.08,dest:B});
    grit({t:t+.025,d:.65,n:22,f:6200,q:4,gain:.18,dest:B});
  }
  function townMetal(o) {
    const t=now(),B=bus2(o.pan||0,{world:true,drive:2,space:.18});
    snap({t,gain:.7,dest:B});crunch({t,f:840,d:.12,gain:.6,dest:B});
    modal({t,mat:'plate',pitch:.63,gain:.07,damp:.65,dest:B});
    modal({t:t+.065,mat:'plate',pitch:1.19,gain:.032,damp:.45,dest:B});
    thump({t,f:82,d:.22,gain:.35,dest:B});grit({t:t+.09,d:.55,n:12,f:2100,gain:.1,dest:B});
  }
  function townStone(o) {
    const t=now(),B=bus2(o.pan||0,{world:true,drive:2.4,space:.2});
    snap({t,gain:.85,bright:.7,dest:B});crunch({t,f:570,d:.085,gain:.7,dest:B});
    modal({t,mat:'stone',pitch:.9,gain:.23,dest:B});thump({t,f:68,d:.28,gain:.4,dest:B});
    for(let i=0;i<5;i++)modal({t:t+.06+i*.045,mat:'stone',pitch:crand(1.1,2),gain:.08*(1-i*.14),dest:B});
    grit({t:t+.035,d:.8,n:24,f:1600,q:2,gain:.22,dest:B});
  }
  function townCollapse(o) {
    const t=now(),B=bus2(o.pan||0,{world:true,drive:2.5,space:.23});
    crunch({t,f:440,d:.2,gain:.35,dest:B});
    for(let i=0;i<5;i++){const ti=t+i*.16;modal({t:ti,mat:'stone',pitch:crand(.8,1.3),gain:.16/(1+i*.2),dest:B});thump({t:ti,f:85+i*4,d:.27,gain:.12,dest:B,click:.1});crunch({t:ti+.012,f:680+i*150,d:.07,gain:.24,dest:B});}
    grit({t:t+.08,d:1.15,n:32,f:1500,q:2,gain:.17,dest:B});
  }
  function townPressure(o) {
    const t=now(),B=bus2(o.pan||0,{world:true,drive:2,space:.2});
    snap({t,gain:1,dest:B});thump({t,f:62,d:.4,gain:.5,dest:B});
    crunch({t,f:740,d:.12,gain:.5,dest:B});noise({t:t+.025,a:.006,d:.55,gain:.22,dest:B,filter:'bandpass',f:2400,f2:650,fTime:.5});
    modal({t:t+.04,mat:'plate',pitch:.7,gain:.055,dest:B,damp:.6});
  }
  // ── Clyde, the heavy (CS-222, GDD 3.7d, 2026-10-07): every action its own (rule 9), made of the kit above ──
  // His shotguns (the user, 2026-10-07: "its a shotgun ladder"), each its own voice: the double barrel, both barrels at once (two cracks
  // a hair apart, a deeper body, the street throwing it back longer); the drum, short and punchy so a stream of them stays a rhythm and
  // not a smear; the howitzer, a cough of a shell and the shell's own burst (the 'blast')
  function shotDouble() { const t = now(), B = bus2(0, { drive: 4.5, space: 0.32 }); snap({ t, gain: 1, dest: B }); snap({ t: t + 0.006, gain: 0.8, dest: B, bright: 0.8 }); crunch({ t, f: 260, d: 0.15, gain: 0.9, dest: B }); thump({ t, f: 40, from: 4.2, d: 0.5, gain: 0.85, dest: B }); sub({ f: 90, f2: 34, t, d: 0.35, gain: 0.35, dest: B }); grit({ t: t + 0.02, d: 0.16, n: 12, f: 2800, q: 4, gain: 0.13, dest: B, settle: false, spread: 0.8 }); slap({ t, src: B, gain: 0.55, times: [0.09, 0.21, 0.42] }); }
  function shotDrum() { const t = now(), B = bus2(0, { drive: 3.5, space: 0.18 }); snap({ t, gain: 0.85, dest: B }); crunch({ t, f: 340, d: 0.07, gain: 0.7, dest: B }); thump({ t, f: 52, from: 3.5, d: 0.2, gain: 0.55, dest: B }); slap({ t, src: B, gain: 0.25, times: [0.07, 0.15] }); }
  function shotHowitzer() { const t = now(), B = bus2(0, { drive: 4, space: 0.3 }); thump({ t, f: 36, from: 4.5, d: 0.5, gain: 0.9, dest: B }); crunch({ t, f: 200, d: 0.14, gain: 0.7, dest: B }); air({ t: t + 0.01, d: 0.14, f0: 300, f1: 1100, gain: 0.2, dest: B }); snap({ t, gain: 0.8, dest: B, bright: 0.7 }); slap({ t, src: B, gain: 0.45, times: [0.1, 0.24] }); }
  // the blasts that move him: one fired behind him (the boost: the bang, and the rush of air past him), one under him (the jump: the
  // bang, the roof's dust thrown off it, the air falling away below); the meathook (a heavy launcher's thunk, the line's whine, the bite)
  function blastBoost() { const t = now(), B = bus2(0, { drive: 3, space: 0.22 }); thump({ t, f: 44, from: 3.8, d: 0.34, gain: 0.7, dest: B }); air({ t: t + 0.01, d: 0.2, f0: 220, f1: 1300, gain: 0.26, dest: B, cut: false }); grit({ t: t + 0.03, d: 0.2, n: 10, f: 2400, q: 3, gain: 0.1, dest: B }); }
  function blastJump() { const t = now(), B = bus2(0, { drive: 3, space: 0.25 }); thump({ t, f: 40, from: 4, d: 0.4, gain: 0.75, dest: B }); air({ t: t + 0.02, d: 0.26, f0: 900, f1: 260, gain: 0.22, dest: B, cut: false }); grit({ t: t + 0.03, d: 0.3, n: 14, f: 2000, q: 2.5, gain: 0.12, dest: B }); }
  function meathookSnd(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.5, { drive: 3, space: 0.2 }); thump({ t, f: 58, d: 0.18, gain: 0.45, dest: B }); modal({ t, mat: 'body', pitch: 0.8, gain: 0.4, dest: B }); snap({ t: t + 0.01, gain: 0.3, dest: B }); modal({ t: t + 0.03, mat: 'katana', pitch: 0.6, gain: 0.07, dest: B, damp: 0.5 }); air({ t: t + 0.03, d: 0.25, f0: 500, f1: 1800, gain: 0.12, dest: B, cut: false }); } // the bite: into the body, the chain snapping taut
  function hookFire() { const t = now(), B = bus2(0, { drive: 2.5, space: 0.15 }); thump({ t, f: 80, d: 0.12, gain: 0.45, dest: B, click: 0.6 }); snap({ t, gain: 0.35, dest: B }); for (let i = 0; i < 9; i++) modal({ t: t + 0.02 + i * 0.022, mat: 'plate', pitch: 1.9 + (i % 3) * 0.15, gain: 0.025, dest: B, damp: 0.25 }); air({ t: t + 0.01, d: 0.22, f0: 1400, f1: 500, gain: 0.12, dest: B, cut: false }); } // the launcher under the barrel, then the chain paying out
  function hookDry() { const t = now(), B = bus2(0, { drive: 0.5, space: 0.04 }); snap({ t, gain: 0.1, dest: B, bright: 0.8 }); for (let i = 0; i < 4; i++) modal({ t: t + i * 0.03, mat: 'plate', pitch: 1.4 + i * 0.1, gain: 0.02, dest: B, damp: 0.3 }); } // nothing to bite: the chain rattling in its housing
  function shellLoad(o = {}) { const t = now(), n = Math.min(10, o.n || 1), B = bus2(0, { drive: 1.2, space: 0.05 }); noise({ t, a: 0.001, d: 0.035, gain: 0.16, dest: B, filter: 'bandpass', f: 2200 + n * 180, q: 2.5 }); modal({ t: t + 0.012, mat: 'plate', pitch: 1.5 + n * 0.08, gain: 0.04, dest: B, damp: 0.35 }); snap({ t: t + 0.03, gain: 0.22, dest: B, bright: 1.2 + n * 0.04 }); if (o.gold) modal({ t: t + 0.03, mat: 'plate', pitch: 2.6 + n * 0.05, gain: 0.025, dest: B, damp: 0.12 }); } // a shell pushed home, a little higher with each (bought with Weight: it rings)
  function shellBack(o = {}) { const t = now(), n = Math.min(6, o.n || 1), B = bus2(0, { drive: 1, space: 0.08 }); for (let i = 0; i < n; i++) { const ti = t + i * 0.05; noise({ t: ti, a: 0.001, d: 0.03, gain: 0.14, dest: B, filter: 'bandpass', f: 2600, q: 3 }); snap({ t: ti + 0.015, gain: 0.2, dest: B, bright: 1.4 }); } modal({ t: t + n * 0.05, mat: 'plate', pitch: 2.2, gain: 0.035, dest: B, damp: 0.4 }); } // a kill's shells slid back, a click each
  // a leap landing at speed (2026-10-07): a heavy foot on the roof, the grit under it cracking, the speed in the slap
  function leapLand(o = {}) { const t = now(), k = o.k ?? 1, B = bus2(0, { drive: 2.5, world: true }); thump({ t, f: 58, from: 2.4, d: 0.18, gain: 0.5 + 0.3 * k, dest: B }); crunch({ t, f: 700, d: 0.05, gain: 0.25 + 0.2 * k, dest: B }); noise({ t, a: 0.001, d: 0.06, gain: 0.12 * k, dest: B, filter: 'bandpass', f: 2400, q: 1.2 }); }
  // the meathook's point blank open (2026-10-07, the user: "I like the special kill on meat hook if it's timed correctly, it needs to be conveyed
  // better"): arriving, a bright two-step strike on steel, rising, so the ear knows NOW before the eye does
  function pbCue() { const t = now(), B = bus2(0, { drive: 0.8, space: 0.12 }); snap({ t, gain: 0.25, dest: B, bright: 1.6 }); modal({ t, mat: 'plate', pitch: 2.6, gain: 0.05, dest: B, damp: 0.25 }); modal({ t: t + 0.05, mat: 'plate', pitch: 3.5, gain: 0.06, dest: B, damp: 0.3 }); }
  // the point blank landed: the gun spun round his hand (a whirr of air, two turns of it) and caught, the pump racked: clack-clack
  function spinCock(o = {}) { const t = now() + (o.delay ?? 0.2), B = bus2(0, { drive: 1.4, space: 0.1 }); for (let i = 0; i < 2; i++) noise({ t: t + i * 0.08, a: 0.02, d: 0.07, gain: 0.07, dest: B, filter: 'bandpass', f: 900 + i * 400, q: 1.5 }); const c = t + 0.2; snap({ t: c, gain: 0.35, dest: B, bright: 1 }); thump({ t: c, f: 120, d: 0.06, gain: 0.25, dest: B }); noise({ t: c + 0.06, a: 0.002, d: 0.05, gain: 0.18, dest: B, filter: 'bandpass', f: 1700, q: 2 }); snap({ t: c + 0.12, gain: 0.45, dest: B, bright: 1.2 }); modal({ t: c + 0.12, mat: 'plate', pitch: 1.6, gain: 0.03, dest: B, damp: 0.25 }); }
  // out of a fast slide: the thrusters kick him up, the air torn upward
  function slideLaunch() { const t = now(), B = bus2(0, { drive: 3, space: 0.25 }); thump({ t, f: 44, from: 3.4, d: 0.3, gain: 0.7, dest: B }); roar({ t, d: 0.36, gain: 0.3, dest: B, f: 230 }); air({ t: t + 0.02, d: 0.2, f0: 300, f1: 1700, gain: 0.22, dest: B, cut: false }); }
  // his shoulder into someone at speed: the crack, a body's thud with the speed in it, the city throwing it back
  function ramHit(o = {}) { const t = now(), k = o.k ?? 0.7, B = bus2((o.pan || 0) * 0.6, { drive: 3.5, space: 0.25 }); snap({ t, gain: 0.9, dest: B }); crunch({ t, f: 280, d: 0.12, gain: 0.8, dest: B }); thump({ t, f: 46, from: 3.6, d: 0.38 + 0.15 * k, gain: 0.85, dest: B }); modal({ t, mat: 'body', pitch: 0.65, gain: 0.5, dest: B }); grit({ t: t + 0.015, d: 0.2, n: 10, f: 1800, q: 3, gain: 0.1, dest: B }); slap({ t, src: B, gain: 0.3, times: [0.07, 0.17] }); }
  // the boot landing: a heel driven through a chest, heavier than the gun-fu's kick
  function bootHit(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 3 }); snap({ t, gain: 0.7, dest: B }); thump({ t, f: 55, from: 3.2, d: 0.3, gain: 0.7, dest: B }); modal({ t, mat: 'body', pitch: 0.7, gain: 0.6, dest: B }); crunch({ t, f: 420, d: 0.07, gain: 0.45, dest: B }); slap({ t, src: B, gain: 0.25, times: [0.08, 0.18] }); }
  // a thrown body meeting another: two dull thuds a breath apart, cloth
  function bodyHit(o = {}) { const t = now(), k = o.k ?? 0.6, B = bus2((o.pan || 0) * 0.6, { drive: 2.5, world: true }); thump({ t, f: 60, d: 0.22, gain: 0.5 + 0.2 * k, dest: B }); modal({ t, mat: 'body', pitch: 0.8, gain: 0.45, dest: B }); thump({ t: t + 0.045, f: 66, d: 0.16, gain: 0.3, dest: B, click: 0.2 }); modal({ t: t + 0.045, mat: 'body', pitch: 0.95, gain: 0.3, dest: B }); cloth({ t, gain: 0.14, dest: B }); }
  // a body landing on the roof: the thud, the slap of it, grit settling
  function bodyLand(o = {}) { const t = now(), k = o.k ?? 0.5, B = bus2((o.pan || 0) * 0.6, { drive: 2.5, world: true }); thump({ t, f: 52, d: 0.3, gain: 0.45 + 0.25 * k, dest: B }); crunch({ t, f: 500, d: 0.05, gain: 0.3, dest: B }); scuff({ t: t + 0.01, gain: 0.25, dest: B }); grit({ t: t + 0.02, d: 0.35 + 0.3 * k, n: 12, f: 2200, q: 2.5, gain: 0.09, dest: B }); }
  // a body splatted into a wall: the crack of it, the wall's stone ringing short, the thud, chips falling
  function bodySplat(o = {}) { const t = now(), k = o.k ?? 0.5, B = bus2((o.pan || 0) * 0.6, { drive: 3.5, space: 0.28, world: true }); snap({ t, gain: 1, dest: B }); crunch({ t, f: 240, d: 0.16, gain: 0.85, dest: B }); thump({ t, f: 42, from: 4, d: 0.45 + 0.2 * k, gain: 0.85, dest: B }); modal({ t, mat: 'stone', pitch: 0.8, gain: 0.3, dest: B }); modal({ t, mat: 'body', pitch: 0.6, gain: 0.45, dest: B }); grit({ t: t + 0.04, d: 0.5 + 0.4 * k, n: 18, f: 1700, q: 2.2, gain: 0.14, dest: B }); slap({ t, src: B, gain: 0.35, times: [0.08, 0.19, 0.34] }); }
  // sliding into someone: the knock, the air as they go up
  function slideHit(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2.5 }); snap({ t, gain: 0.6, dest: B }); thump({ t, f: 62, d: 0.2, gain: 0.5, dest: B }); modal({ t, mat: 'body', pitch: 0.85, gain: 0.4, dest: B }); air({ t: t + 0.02, d: 0.16, f0: 350, f1: 1500, gain: 0.16, dest: B, cut: false }); }
  // props: lifted (the scrape off the roof, his grip), thrown (a heavy whoosh), kicked (the knock and the skid), landing on someone
  function propLift() { const t = now(), B = bus2(0, { drive: 2 }); scuff({ t, gain: 0.3, dest: B }); thump({ t: t + 0.02, f: 72, d: 0.14, gain: 0.3, dest: B, click: 0.2 }); cloth({ t: t + 0.05, gain: 0.2, dest: B }); }
  function propThrow() { const t = now(), B = bus2(0, { drive: 2.5, space: 0.2 }); air({ t, d: 0.22, f0: 200, f1: 900, gain: 0.3, dest: B, cut: false }); cloth({ t, gain: 0.22, dest: B }); thump({ t, f: 64, d: 0.14, gain: 0.3, dest: B, click: 0.1 }); }
  function propKick(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.5, { drive: 2.5 }); thump({ t, f: 75, d: 0.16, gain: 0.5, dest: B }); crunch({ t, f: 600, d: 0.05, gain: 0.45, dest: B }); grit({ t: t + 0.02, d: 0.4, n: 14, f: 2600, q: 2.5, gain: 0.1, dest: B, settle: false }); }
  function propHit(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 3 }); snap({ t, gain: 0.7, dest: B }); thump({ t, f: 58, d: 0.24, gain: 0.6, dest: B }); modal({ t, mat: 'body', pitch: 0.75, gain: 0.45, dest: B }); crunch({ t, f: 520, d: 0.07, gain: 0.4, dest: B }); }
  // his parries by limb (CS-222, FB-374/375/380): under the shared ring (Sound.parry's body), what met the blow; never steel on steel.
  // the knife-hand: a whip-crack of skin and the air it cut, a little higher each in a flurry (four, round again); a bullet's, smaller
  function pChop(o = {}) { const t = now(), n = (o.n || 0) % 4, B = bus2((o.pan || 0) * 0.6, { drive: 2.5, space: 0.03 }); snap({ t, gain: 1.6, dest: B, bright: 1.6 + 0.15 * n }); noise({ t, a: 0.0003, d: 0.03, gain: 0.9, dest: B, filter: 'highpass', f: 2800 + 350 * n, q: 0.7 }); crunch({ t, f: 1500 + 150 * n, d: 0.035, gain: 0.55, dest: B }); modal({ t, mat: 'body', pitch: 1.6 + 0.12 * n, gain: 0.18, dest: B }); air({ t, d: 0.05, f0: 2000, f1: 6000, gain: 0.14, dest: B }); }
  function pFlick(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2, space: 0.03 }); snap({ t, gain: 1.2, dest: B, bright: 2 }); noise({ t, a: 0.0003, d: 0.02, gain: 0.7, dest: B, filter: 'highpass', f: 4200, q: 0.7 }); crunch({ t, f: 2200, d: 0.02, gain: 0.35, dest: B }); air({ t, d: 0.04, f0: 3000, f1: 8000, gain: 0.12, dest: B }); }
  // the forearm: a hard knock on bone and wraps, the blade thrown off it
  function pForearm(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2.5, space: 0.1 }); snap({ t, gain: 1.1, dest: B }); thump({ t, f: 72, d: 0.16, gain: 0.4, dest: B }); modal({ t, mat: 'body', pitch: 1.05, gain: 0.4, dest: B }); crunch({ t, f: 900, d: 0.05, gain: 0.6, dest: B }); cloth({ t: t + 0.01, gain: 0.2, dest: B }); }
  // the whole arm against the brute: the shoulder taking it, his weight under it; the thud of two big bodies
  function pArm(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 3, space: 0.2 }); snap({ t, gain: 1.1, dest: B }); thump({ t, f: 46, from: 3.6, d: 0.42, gain: 0.7, dest: B }); modal({ t, mat: 'body', pitch: 0.65, gain: 0.5, dest: B }); crunch({ t, f: 520, d: 0.1, gain: 0.7, dest: B }); crunch({ t: t + 0.004, f: 1100, d: 0.04, gain: 0.35, dest: B }); cloth({ t: t + 0.01, gain: 0.3, dest: B, n: 3 }); }
  // the knee: a bone-hard knock, short; the elbow: sharper, a crack on top
  function pKnee(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 3, space: 0.15 }); snap({ t, gain: 1.2, dest: B }); thump({ t, f: 58, d: 0.26, gain: 0.55, dest: B }); modal({ t, mat: 'body', pitch: 0.8, gain: 0.45, dest: B }); crunch({ t, f: 760, d: 0.07, gain: 0.65, dest: B }); }
  function pElbow(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 3, space: 0.15 }); snap({ t, gain: 1.4, dest: B, bright: 1.3 }); crunch({ t, f: 1100, d: 0.05, gain: 0.7, dest: B }); thump({ t, f: 64, d: 0.22, gain: 0.45, dest: B }); modal({ t, mat: 'body', pitch: 1.1, gain: 0.38, dest: B }); }
  // the sole: a boot's knock and grit off the roof as it sweeps; the stamp: the heel driven down, the roof under it
  function pKick(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2.5, space: 0.12 }); scuff({ t, gain: 0.45, dest: B }); snap({ t, gain: 1, dest: B }); thump({ t, f: 76, d: 0.16, gain: 0.4, dest: B }); crunch({ t, f: 800, d: 0.05, gain: 0.5, dest: B }); modal({ t, mat: 'body', pitch: 0.9, gain: 0.3, dest: B }); grit({ t: t + 0.02, d: 0.25, n: 10, f: 2600, q: 2.5, gain: 0.12, dest: B }); }
  function pStamp(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 3, space: 0.2, world: true }); snap({ t, gain: 0.9, dest: B }); thump({ t, f: 50, from: 3.4, d: 0.34, gain: 0.6, dest: B }); crunch({ t, f: 620, d: 0.09, gain: 0.65, dest: B }); scuff({ t, gain: 0.5, dest: B }); grit({ t: t + 0.02, d: 0.4, n: 16, f: 2200, q: 2.5, gain: 0.14, dest: B }); }
  // a shell slapped off: the smack of an open hand, the thing whipped away, it going off out there
  function pSlap(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2, space: 0.15 }); snap({ t, gain: 1, dest: B, bright: 1.8 }); noise({ t, a: 0.0003, d: 0.03, gain: 0.5, dest: B, filter: 'bandpass', f: 3000, q: 0.8 }); modal({ t, mat: 'body', pitch: 1.3, gain: 0.3, dest: B }); air({ t: t + 0.01, d: 0.09, f0: 900, f1: 4200, gain: 0.14, dest: B }); explode({ t: t + 0.1, size: 0.22, dest: B }); }
  // a beam on his palm (and a bolt caught on it): a dull knock into the hand, the hiss of it splitting
  function pPalm(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2, space: 0.12 }); thump({ t, f: 88, d: 0.14, gain: 0.4, dest: B }); snap({ t, gain: 0.9, dest: B }); crunch({ t, f: 1200, d: 0.03, gain: 0.35, dest: B }); noise({ t: t + 0.005, a: 0.01, d: 0.3, gain: 0.3, dest: B, filter: 'bandpass', f: 2600, f2: 1400, q: 1.6, fTime: 0.3 }); }
  // the shove that ends the strain: the limb driven through it, the air it moves
  function pShove(o = {}) { const t = now(), B = bus2(0, { drive: 2.5, space: 0.18 }); air({ t, d: 0.12, f0: 300, f1: 1500, gain: 0.2, dest: B }); thump({ t: t + 0.02, f: o.limb === 'arm' ? 48 : 60, d: 0.24, gain: 0.5, dest: B }); modal({ t: t + 0.02, mat: 'body', pitch: 0.8, gain: 0.35, dest: B }); cloth({ t, gain: 0.18, dest: B }); }
  // his flourishes (CS-222, FB-402): the neck cracked (a dry knuckle-pop: two or three tiny cracks a few ms apart, a dull knock in the
  // neck under them, close and dry); the flip-cock (the gun's air as it goes over, the catch in his palm, the action slammed by it); the
  // gun landing on his shoulder (cloth and a soft knock); the shoulders rolled (cloth, a pop); the barrel tapped on his palm; the gun
  // looked over (a latch, a slide on its rail)
  function neckCrack() { const t = now(), B = bus2(0, { drive: 1.5, space: 0.02 }); for (let i = 0; i < 3; i++) { const ti = t + i * crand(0.006, 0.014); noise({ t: ti, a: 0.0002, d: 0.003, gain: crand(0.3, 0.5), dest: B, filter: 'bandpass', f: crand(2600, 4200), q: 1.2 }); } modal({ t, mat: 'body', pitch: 1.9, gain: 0.25, dest: B, damp: 0.5 }); thump({ t, f: 140, from: 1.6, d: 0.05, gain: 0.12, dest: B, click: 0 }); }
  function flipCock() { const t = now(), B = bus2(0, { drive: 1.5, space: 0.1 }); air({ t, d: 0.22, f0: 500, f1: 1500, gain: 0.12, dest: B, cut: false }); air({ t: t + 0.2, d: 0.16, f0: 1400, f1: 600, gain: 0.08, dest: B, cut: false }); thump({ t: t + 0.42, f: 110, d: 0.07, gain: 0.3, dest: B, click: 0.2 }); cloth({ t: t + 0.42, gain: 0.12, dest: B }); for (let i = 0; i < 2; i++) { snap({ t: t + 0.5 + i * 0.07, gain: 0.45, dest: B, bright: 1.1 }); modal({ t: t + 0.5 + i * 0.07, mat: 'plate', pitch: 1.5 + i * 0.25, gain: 0.05, dest: B, damp: 0.3 }); } }
  function gunShoulder() { const t = now(), B = bus2(0, { drive: 1.2, space: 0.08 }); air({ t, d: 0.14, f0: 400, f1: 1100, gain: 0.08, dest: B, cut: false }); thump({ t: t + 0.12, f: 90, d: 0.1, gain: 0.3, dest: B, click: 0.1 }); cloth({ t: t + 0.12, gain: 0.2, dest: B }); modal({ t: t + 0.12, mat: 'plate', pitch: 1.2, gain: 0.02, dest: B, damp: 0.3 }); }
  function shoulderRoll() { const t = now(), B = bus2(0, { drive: 1, space: 0.05 }); cloth({ t, gain: 0.16, dest: B, n: 3 }); cloth({ t: t + 0.35, gain: 0.14, dest: B, n: 3 }); noise({ t: t + 0.4, a: 0.0002, d: 0.003, gain: 0.25, dest: B, filter: 'bandpass', f: 3000, q: 1.2 }); modal({ t: t + 0.4, mat: 'body', pitch: 1.7, gain: 0.15, dest: B, damp: 0.5 }); }
  function gunTap() { const t = now(), B = bus2(0, { drive: 1.2, space: 0.05 }); thump({ t, f: 120, d: 0.05, gain: 0.2, dest: B, click: 0.15 }); modal({ t, mat: 'plate', pitch: 1.4, gain: 0.03, dest: B, damp: 0.35 }); modal({ t, mat: 'body', pitch: 1.4, gain: 0.15, dest: B }); }
  function gunCheck() { const t = now(), B = bus2(0, { drive: 1.2, space: 0.06 }); snap({ t, gain: 0.3, dest: B, bright: 1.3 }); modal({ t, mat: 'plate', pitch: 2.2, gain: 0.04, dest: B, damp: 0.3 }); noise({ t: t + 0.05, a: 0.01, d: 0.12, gain: 0.08, dest: B, filter: 'bandpass', f: 2600, f2: 3600, q: 3, fTime: 0.12 }); snap({ t: t + 0.18, gain: 0.25, dest: B, bright: 1.1 }); }
  // the hit marker's tick (Modern Warfare's): a dry click with a short tone in it; brighter on a head; a heavier knock and a ring on a kill
  function hitTick() { const t = now(), B = bus2(0, { drive: 0, space: 0 }); noise({ t, a: 0.0002, d: 0.004, gain: 0.35, dest: B, filter: 'highpass', f: 5000 }); tone({ type: 'triangle', f: 2600, f2: 2350, t, d: 0.035, gain: 0.12, dest: B }); }
  function headTick() { const t = now(), B = bus2(0, { drive: 0, space: 0 }); noise({ t, a: 0.0002, d: 0.004, gain: 0.4, dest: B, filter: 'highpass', f: 5500 }); ring({ f: 3200, t, gain: 0.08, d: 0.14, dest: B, verbAmt: 0, partials: [1, 2.7] }); }
  function killTick() { const t = now(), B = bus2(0, { drive: 1, space: 0 }); thump({ t, f: 90, d: 0.08, gain: 0.25, dest: B, click: 0.4 }); tone({ type: 'triangle', f: 1900, f2: 1750, t, d: 0.06, gain: 0.12, dest: B }); ring({ f: 2400, t: t + 0.01, gain: 0.07, d: 0.22, dest: B, verbAmt: 0, partials: [1, 2.32] }); }
  // CS-234: short contact grains, never a permanent hiss. Each material has a different rubbing band and knocking body.
  const RUBBLE_VOICE = { wood: [780, 0.85, 'body', 1.4], clay: [2400, 1.6, 'stone', 2.1], metal: [1700, 4.5, 'plate', 1.25], tile: [3600, 2.3, 'stone', 2.8], stone: [1250, 0.9, 'slab', 1.7] };
  function rubbleGrain(o, material, rolling) {
    const v = RUBBLE_VOICE[material], t = now(), B = bus2(o.pan || 0, { world: true, drive: 0, comp: false, space: 0.025 });
    if (rolling) {
      // Uneven contacts grow farther apart as the piece rocks down; no pitched sweep or repeating loop.
      for (let i = 0; i < 3; i++) {
        const ti = t + i * 0.025 + i * i * 0.008, g = 0.14 * (1 - i * 0.27);
        noise({ t: ti, a: 0.001, d: 0.012, gain: g, dest: B, filter: 'bandpass', f: vary(v[0], 0.16), q: v[1] });
        modal({ t: ti, mat: v[2], pitch: vary(v[3], 0.08), gain: material === 'metal' ? g * 0.035 : g * 0.13, dest: B, damp: 0.22 });
      }
    } else {
      noise({ buf: pink, t, a: 0.012, d: 0.11, gain: 0.38, dest: B, filter: 'bandpass', f: v[0], f2: v[0] * 0.65, q: v[1], fTime: 0.1 });
      grit({ t: t + 0.008, d: 0.1, n: 4, f: v[0] * 1.35, q: v[1], gain: 0.06, dest: B });
      if (material === 'metal') modal({ t: t + 0.015, mat: 'plate', pitch: v[3] * 0.8, gain: 0.003, dest: B, damp: 0.35 });
    }
  }
  const SFX = {
    scrape_wood: [(o) => rubbleGrain(o, 'wood', false), (o) => rubbleGrain(o, 'wood', false)],
    scrape_clay: [(o) => rubbleGrain(o, 'clay', false), (o) => rubbleGrain(o, 'clay', false)],
    scrape_metal: [(o) => rubbleGrain(o, 'metal', false), (o) => rubbleGrain(o, 'metal', false)],
    scrape_tile: [(o) => rubbleGrain(o, 'tile', false), (o) => rubbleGrain(o, 'tile', false)],
    scrape_stone: [(o) => rubbleGrain(o, 'stone', false), (o) => rubbleGrain(o, 'stone', false)],
    roll_wood: [(o) => rubbleGrain(o, 'wood', true), (o) => rubbleGrain(o, 'wood', true)],
    roll_clay: [(o) => rubbleGrain(o, 'clay', true), (o) => rubbleGrain(o, 'clay', true)],
    roll_metal: [(o) => rubbleGrain(o, 'metal', true), (o) => rubbleGrain(o, 'metal', true)],
    roll_tile: [(o) => rubbleGrain(o, 'tile', true), (o) => rubbleGrain(o, 'tile', true)],
    roll_stone: [(o) => rubbleGrain(o, 'stone', true), (o) => rubbleGrain(o, 'stone', true)],
    town_glass: [townGlass,townGlass], town_metal: [townMetal,townMetal], town_stone: [townStone,townStone], town_collapse: [townCollapse,townCollapse], town_pressure: [townPressure,townPressure],
    // movement and the rig
    dash: [() => dashTear(), () => { const t = now(), B = bus2(0); air({ t, d: 0.09, f0: 250, f1: vary(2400), gain: 0.34, dest: B }); scuff({ t, gain: 0.25, dest: B, wet: 0.3 }); cloth({ t: t + 0.01, gain: 0.14, dest: B }); thump({ t, f: 90, d: 0.06, gain: 0.14, dest: B, click: 0 }); }],
    airDash: [() => gasBurst(0.5), () => { const t = now(), B = bus2(0); gas({ t, d: 0.22, gain: 0.34, dest: B, f: 4200 }); modal({ t, mat: 'plate', pitch: 1.6, gain: 0.02, dest: B }); air({ t, d: 0.1, f0: 400, f1: 1800, gain: 0.18, dest: B, cut: false }); }],
    blink: [() => dashTear(), () => { const t = now(), B = bus2(0, { space: 0.2 }); air({ t, d: 0.06, f0: 5200, f1: 700, gain: 0.45, dest: B }); snap({ t: t + 0.06, gain: 0.4, dest: B, bright: 1.4 }); thump({ t: t + 0.06, f: 85, from: 2, d: 0.07, gain: 0.15, dest: B, click: 0 }); grit({ t: t + 0.05, d: 0.12, n: 10, f: 9000, q: 8, gain: 0.05, dest: B, settle: false, spread: 0.9 }); }], // gone (the air falls away), and there (a pop)
    follow: [() => dashTear(), () => { const t = now(), B = bus2(0); air({ t, d: 0.2, f0: 300, f1: 3600, gain: 0.3, dest: B, cut: false }); gas({ t, d: 0.14, gain: 0.18, dest: B, f: 3000 }); cloth({ t, gain: 0.14, dest: B }); }], // up after them
    finisherStep: [() => dashTear(), () => { const t = now(), B = bus2(0, { drive: 0, space: 0.08 }); swish({ t, d: 0.22, f0: 300, f1: 900, gain: 0.14, dest: B, edge: 0.2 }); modal({ t: t + 0.05, mat: 'katana', pitch: 1.9, gain: 0.012, dest: B, damp: 1.2, verbAmt: 0.3 }); scuff({ t, gain: 0.15, dest: B }); }], // close, quiet: steel whispering
    enemyDash: [() => dashTear(), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true }); air({ t, d: 0.1, f0: 200, f1: 1400, gain: 0.22, dest: B }); scuff({ t, gain: 0.2, dest: B }); }],
    wheelLaunch: [(o) => { gasBurst(1.2 + 0.2 * (o.L || 0)); dashTear(); }, (o) => { const t = now(), L = o.L || 0, B = bus2(0, { drive: 2 }); gas({ t, d: 0.35 + 0.05 * L, gain: 0.4, dest: B, f: 3200 }); flange({ t, d: 0.45, f0: 220, f1: 520 + 60 * L, gain: 0.2, dest: B, shape: 'swell', buf: pink }); snap({ t, gain: 0.35, dest: B }); thump({ t, f: 70, d: 0.12, gain: 0.2, dest: B, click: 0 }); }],
    wheelCharge: [() => gasBurst(0.5), () => { const t = now(), B = bus2(0); gas({ t, d: 0.16, gain: 0.25, dest: B, f: 5000, flutter: 40 }); modal({ t, mat: 'plate', pitch: 2, gain: 0.02, dest: B }); }],
    grappleArc: [() => { flip(); gasBurst(0.7); }, () => { const t = now(), B = bus2(0); modal({ t, mat: 'cable', pitch: vary(1), gain: 0.084, dest: B }); gas({ t, d: 0.2, gain: 0.28, dest: B }); air({ t, d: 0.16, f0: 350, f1: 2000, gain: 0.2, dest: B, cut: false }); cloth({ t, gain: 0.15, dest: B }); }],
    grappleHop: [() => flip(), () => { const t = now(), B = bus2(0); modal({ t, mat: 'cable', pitch: 1.25, gain: 0.07, dest: B, damp: 0.6 }); air({ t, d: 0.12, f0: 500, f1: 2600, gain: 0.22, dest: B, cut: false }); cloth({ t, gain: 0.15, dest: B }); }],
    grappleLand: [() => flip(), () => { const t = now(), B = bus2(0); scuff({ t, gain: 0.35, dest: B, wet: 0.3 }); thump({ t, f: 80, d: 0.08, gain: 0.2, dest: B, click: 0 }); cloth({ t, gain: 0.15, dest: B }); }],
    wheelKick: [() => { kneeLand(0.8); gasBurst(0.9); }, () => { const t = now(), B = bus2(0, { drive: 2.5 }); snap({ t, gain: 0.7, dest: B }); modal({ t, mat: 'body', pitch: 0.8, gain: 0.5, dest: B }); thump({ t, f: 60, d: 0.2, gain: 0.45, dest: B }); gas({ t: t + 0.01, d: 0.2, gain: 0.25, dest: B }); air({ t, d: 0.12, f0: 600, f1: 200, gain: 0.2, dest: B, cut: false }); }],
    spinCut: [() => { gasBurst(1); cut(3, 1.6); }, () => { const t = now(), B = bus2(0); gas({ t, d: 0.3, gain: 0.3, dest: B }); flange({ t, d: 0.4, f0: 600, f1: 900, gain: 0.18, dest: B, shape: 'swell' }); swish({ t, d: 0.2, f0: 800, f1: 3800, gain: 0.35, dest: B, edge: 0.8 }); modal({ t, mat: 'katana', pitch: 1.2, gain: 0.016, dest: B }); }],
    // Vee's speed hits (CS-224, a prototype): the slash-through, its late cuts landing together (FLASH)
    throughCut: [(o) => { gasBurst(0.8 + 0.2 * (o.tier || 1)); cut(2, 1.6 + 0.3 * (o.tier || 1)); }, (o) => { const t = now(), k = o.tier || 1, B = bus2(0, { drive: 1 + k }); air({ t, d: 0.09, f0: 300, f1: 5200, gain: 0.3 + 0.08 * k, dest: B, cut: false }); swish({ t: t + 0.02, d: 0.22, f0: 420, f1: 2600 + 500 * k, gain: 0.42, dest: B, edge: 0.9 }); modal({ t: t + 0.03, mat: 'katana', pitch: 1.05 - 0.08 * k, gain: 0.02, dest: B, verbAmt: 0.25 }); thump({ t, f: 70 - 8 * k, d: 0.12 + 0.03 * k, gain: 0.18 + 0.06 * k, dest: B, click: 0 }); gas({ t, d: 0.18, gain: 0.22, dest: B, f: 3600 }); }], // the draw, ridden at full tilt: a tear, the blade, the weight under it
    flashCut: [(o) => { cut(4, 1.6 + 0.1 * Math.min(o.n || 1, 4)); dashTear(); }, (o) => { const t = now(), n = Math.min(o.n || 1, 6), B = bus2(0, { drive: 2.5, space: 0.25 }); for (let i = 0; i < n; i++) snap({ t: t + i * 0.012, gain: 0.45, dest: B, bright: 1.3 }); swish({ t, d: 0.3, f0: 4200, f1: 300, gain: 0.4, dest: B, edge: 1 }); modal({ t: t + 0.01, mat: 'katana', pitch: 0.85, gain: 0.03, dest: B, verbAmt: 0.4 }); thump({ t, f: 62, d: 0.22, gain: 0.16, dest: B }); grit({ t, d: 0.3, n: 10 + 4 * n, f: 7000, q: 6, gain: 0.07, dest: B, spread: 0.8 }); }], // every cut at once, a beat late
    catchSnap: [() => gasBurst(0.8), () => { const t = now(), B = bus2(0, { drive: 2 }); thump({ t, f: 65, d: 0.14, gain: 0.4, dest: B }); snap({ t, gain: 0.5, dest: B }); modal({ t, mat: 'cable', pitch: 0.8, gain: 0.084, dest: B }); air({ t, d: 0.1, f0: 2000, f1: 400, gain: 0.18, dest: B }); }], // the rope snaps taut, the body arrives
    podHiss: [() => gasBurst(1.2), () => { const t = now(), B = bus2(0, { space: 0.3 }); gas({ t, d: 1.4, gain: 0.2, dest: B, f: 2600, flutter: 18 }); modal({ t, mat: 'plate', pitch: 0.7, gain: 0.048, dest: B, verbAmt: 0.3 }); }],
    // jumps, walls and steps
    doubleJump: [() => flip(), () => { const t = now(), B = bus2(0); noise({ buf: brown, t, a: 0.002, d: 0.06, gain: 0.3, dest: B, filter: 'lowpass', f: 500 }); air({ t, d: 0.12, f0: 500, f1: 2000, gain: 0.2, dest: B, cut: false }); cloth({ t, gain: 0.18, dest: B }); }], // the air pushed down under you
    wallKickOff: [() => wallKick(), () => { const t = now(), B = bus2(0); scuff({ t, gain: 0.45, dest: B, wet: 0.2 }); snap({ t, gain: 0.3, dest: B, bright: 0.6 }); air({ t, d: 0.12, f0: 400, f1: 2200, gain: 0.18, dest: B, cut: false }); }],
    vault: [() => wallKick(), () => { const t = now(), B = bus2(0); noise({ t, a: 0.001, d: 0.03, gain: 0.3, dest: B, filter: 'bandpass', f: 900, q: 1.5 }); scuff({ t: t + 0.04, gain: 0.3, dest: B }); cloth({ t, gain: 0.2, dest: B, n: 3 }); }], // a hand slapped on the ledge, the feet over
    climb: [() => wallKick(), () => { const t = now(), B = bus2(0); noise({ t, a: 0.001, d: 0.03, gain: 0.26, dest: B, filter: 'bandpass', f: 800, q: 1.5 }); scuff({ t: t + 0.03, gain: 0.25, dest: B }); cloth({ t, gain: 0.16, dest: B }); }],
    wallCatch: [() => wallKick(), () => { const t = now(), B = bus2(0); scuff({ t, gain: 0.35, dest: B, wet: 0.2 }); thump({ t, f: 95, d: 0.07, gain: 0.15, dest: B, click: 0 }); cloth({ t, gain: 0.14, dest: B }); }],
    wallKick: [() => { wallKick(); flip(); }, () => { const t = now(), B = bus2(0); snap({ t, gain: 0.45, dest: B }); scuff({ t, gain: 0.45, dest: B }); air({ t, d: 0.15, f0: 300, f1: 3000, gain: 0.25, dest: B, cut: false }); cloth({ t, gain: 0.15, dest: B }); }],
    slideJump: [() => flip(), () => { const t = now(), B = bus2(0); scuff({ t, gain: 0.3, dest: B, wet: 0.4 }); air({ t, d: 0.14, f0: 400, f1: 2500, gain: 0.22, dest: B, cut: false }); cloth({ t, gain: 0.15, dest: B }); }],
    wheelSpring: [() => flip(), () => { const t = now(), B = bus2(0); gas({ t, d: 0.18, gain: 0.25, dest: B, f: 4400 }); air({ t, d: 0.14, f0: 500, f1: 2400, gain: 0.2, dest: B, cut: false }); }],
    enemyStep: [() => { wallKick(); flip(); }, () => { const t = now(), B = bus2(0, { drive: 2 }); modal({ t, mat: 'body', pitch: 1.2, gain: 0.4, dest: B }); thump({ t, f: 75, d: 0.1, gain: 0.3, dest: B }); snap({ t, gain: 0.3, dest: B }); air({ t, d: 0.14, f0: 400, f1: 2600, gain: 0.22, dest: B, cut: false }); }], // a foot on someone
    // swings (the blade through air), each move its own
    swing: [(o) => cut(o.c || 0, o.p || 1), (o) => { const c = (o.c || 0) % 5, p = o.p || 1, t = now(), B = bus2(0, { drive: 0, space: 0.1 }); swish({ t, d: [0.12, 0.12, 0.09, 0.2, 0.18][c] * (0.9 + 0.1 * p), f0: [700, 500, 1400, 400, 900][c], f1: vary([2600, 3200, 4200, 1800, 2400][c], 0.04), gain: 0.22 * Math.min(1.6, p), dest: B, edge: [0.5, 0.6, 0.9, 0.3, 0.4][c] }); cloth({ t, gain: 0.08 * p, dest: B }); }],
    wheelWhir: [() => cut(3, 1.3), () => { const t = now(), B = bus2(0, { drive: 0, space: 0.05 }); swish({ t, d: 0.06, f0: 900, f1: vary(2400, 0.1), gain: 0.15, dest: B, edge: 0.3 }); }],
    wheelAir: [() => cut(3, 1.2), () => { const t = now(), B = bus2(0); swish({ t, d: 0.07, f0: 1200, f1: 3000, gain: 0.14, dest: B, edge: 0.4 }); grit({ t, d: 0.06, n: 5, f: 2500, gain: 0.08, dest: B, settle: false }); }], // cutting air and stone
    plummetStart: [() => cut(4, 1.4), () => { const t = now(), B = bus2(0); air({ t, d: 0.25, f0: 1200, f1: 300, gain: 0.3, dest: B, cut: false }); swish({ t, d: 0.14, f0: 2200, f1: 600, gain: 0.2, dest: B, edge: 0.5 }); }],
    dragDown: [() => cut(4, 1.6), () => { const t = now(), B = bus2(0); air({ t, d: 0.3, f0: 2000, f1: 250, gain: 0.32, dest: B, cut: false }); cloth({ t, gain: 0.2, dest: B, n: 3 }); gas({ t, d: 0.2, gain: 0.18, dest: B }); }],
    finisherSwing: [() => cut(1, 1.2), () => { const t = now(), B = bus2(0, { space: 0.2 }); swish({ t, d: 0.26, f0: 250, f1: 1400, gain: 0.25, dest: B, edge: 0.6 }); }], // slow and heavy
    kaguraSwing: [() => swing({ power: 1.6 }), () => { const t = now(), B = bus2(0); swish({ t, d: 0.2, f0: 300, f1: 1800, gain: 0.3, dest: B, edge: 0.3 }); roar({ t, d: 0.22, gain: 0.12, dest: B, f: 1000 }); }], // a burning blade's whoosh
    dragonDive: [() => swing({ power: 2 }), () => { const t = now(), B = bus2(0, { space: 0.25 }); air({ t, d: 0.35, f0: 2600, f1: 300, gain: 0.35, dest: B, cut: false }); roar({ t, d: 0.5, gain: 0.25, dest: B, f: 500 }); }],
    chiburi: [() => swing({ power: 0.5 }), () => { const t = now(), B = bus2(0, { drive: 0, space: 0.12 }); swish({ t, d: 0.1, f0: 900, f1: 2800, gain: 0.16, dest: B, edge: 0.7 }); grit({ t: t + 0.05, d: 0.2, n: 8, f: 3200, q: 2, gain: 0.05, dest: B, settle: false, spread: 0.4 }); }], // the blade flicked clean: a sharp whip and the drops leaving it
    thunderCharge: [() => thunder({ near: false }), () => { const t = now(), B = bus2(0, { space: 0.6 }); noise({ buf: brown, t, a: 0.2, d: 2.2, gain: 0.35, dest: B, filter: 'lowpass', f: 380, f2: 60, fTime: 2 }); crackle({ t, d: 0.6, n: 26, gain: 0.22, dest: B }); grit({ t, d: 0.5, n: 16, f: 7000, q: 8, gain: 0.07, dest: B, settle: false }); }], // the sky answering the charge, the blade crackling
    swordFlick: [() => swing({ power: 1.2 }), () => { const t = now(), B = bus2(0); swish({ t, d: 0.12, f0: 700, f1: 3400, gain: 0.28, dest: B, edge: 0.9 }); modal({ t: t + 0.05, mat: 'katana', pitch: 1.3, gain: 0.016, dest: B }); grit({ t, d: 0.25, n: 6, f: 2500, gain: 0.06, dest: B }); }], // out of the ground, flicked clean
    catchSwing: [() => swing({ power: 0.4 }), () => { const t = now(), B = bus2(0, { drive: 0 }); swish({ t, d: 0.1, f0: 600, f1: 2200, gain: 0.18, dest: B, edge: 0.4 }); }],
    parryRound: [() => swing({ power: 1.4 }), () => { const t = now(), B = bus2(0, { drive: 0 }); swish({ t, d: 0.11, f0: 400, f1: 3000, gain: 0.3, dest: B, edge: 1 }); }], // the blade came round behind
    strainShove: [() => swing({ power: 1.5 }), () => { const t = now(), B = bus2(0); swish({ t, d: 0.18, f0: 300, f1: 1500, gain: 0.3, dest: B, edge: 0.3 }); scuff({ t, gain: 0.4, dest: B }); thump({ t, f: 70, d: 0.1, gain: 0.2, dest: B, click: 0 }); }],
    // hits
    hit: [(o) => slashHit(o), (o) => { const { pan = 0, power = 1, stop = 0, cut: c = 0, chain = 0, punish = false, seq = 0 } = o, t0 = now() + seq * 0.014, g = (seq ? 0.55 : 1) * vary(1, 0.15), B = bus2(pan * 0.6, { drive: 1.5, space: 0.1 });
      const pitch = CUT_VOICE[c % 5] * Math.pow(2, (Math.min(5, Math.floor(chain / 2)) + crand(-0.4, 0.4)) / 12); // a voice per cut, rising with the chain (as before)
      snap({ t: t0, gain: 0.9 * g, dest: B, bright: 1.1 }); crunch({ t: t0 + 0.001, f: [650, 560, 760, 520, 880][c % 5] * pitch, d: 0.06, gain: 0.45 * g, dest: B });
      modal({ t: t0, mat: 'katana', pitch: pitch * 1.1, gain: 0.024, dest: B, damp: 0.35 }); noise({ t: t0 + 0.002, a: 0.001, d: 0.09, gain: 0.4 * g, dest: B, filter: 'bandpass', f: 3000 * pitch, f2: 900, q: 1.2, shaper: softCurve });
      if (punish) { snap({ t: t0 + 0.004, gain: 0.4, dest: B, bright: 1.5 }); crunch({ t: t0, f: 420, d: 0.05, gain: 0.35, dest: B }); }
      const t = t0 + stop * 0.8; modal({ t, mat: 'body', pitch: vary(1), gain: 0.42 * g, dest: B }); thump({ t, f: 55, d: 0.16 + power * 0.06, gain: Math.min(0.6, 0.3 * power) * g, dest: B, click: 0 });
      if (power > 1.5) { grit({ t: t + 0.02, d: 0.3, n: 14, f: 1600, gain: 0.14, dest: B }); slap({ t, src: B, gain: 0.12 }); } }],
    wheelHit: [(o) => slashHit(o), (o) => { const t = now(), last = (o.power || 1) >= 2, B = bus2((o.pan || 0) * 0.6, { space: 0.06 }); snap({ t, gain: last ? 0.9 : 0.5, dest: B, bright: 1.4 }); modal({ t, mat: 'katana', pitch: 1.35 + ((o.chain || 0) % 5) * 0.05, gain: 0.02, dest: B, damp: 0.25 }); crunch({ t, f: 1100, d: 0.03, gain: 0.25, dest: B }); if (last) { thump({ t, f: 50, d: 0.3, gain: 0.5, dest: B }); modal({ t, mat: 'body', gain: 0.45, dest: B }); grit({ t: t + 0.02, d: 0.3, n: 12, gain: 0.15, dest: B }); } }],
    beamHit: [() => slashHit({ power: 1.8 }), (o) => { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2, space: 0.2 }); snap({ t, gain: 1, dest: B }); modal({ t, mat: 'katana', pitch: 0.9, gain: 0.04, dest: B, damp: 0.7, verbAmt: 0.3 }); thump({ t, f: 48, d: 0.3, gain: 0.5, dest: B }); air({ t, d: 0.15, f0: 3000, f1: 500, gain: 0.2, dest: B, cut: false }); }],
    kaguraHit: [(o) => slashHit({ power: o.power || 1.6 }), (o) => { const t = now(), B = bus2(0, { drive: 2 }); snap({ t, gain: 0.8, dest: B }); roar({ t, d: 0.25, gain: 0.2, dest: B, f: 900 }); thump({ t, f: 52, d: 0.22, gain: (o.power || 1.6) > 1.8 ? 0.5 : 0.35, dest: B }); crunch({ t, f: 640, d: 0.05, gain: 0.35, dest: B }); }], // a cut that burns
    dragonBurn: [() => slashHit({ power: 2 }), () => { const t = now(), B = bus2(0, { drive: 2, space: 0.2 }); roar({ t, d: 0.4, gain: 0.3, dest: B, f: 600 }); thump({ t, f: 44, d: 0.3, gain: 0.4, dest: B }); snap({ t, gain: 0.6, dest: B }); }],
    // things breaking (CS-121): each material its own; a chip when it holds, the break when it goes
    chip_wood: [(o) => debrisBreak({ pan: o.pan || 0 }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true }); snap({ t, gain: 0.5, dest: B }); noise({ t, a: 0.001, d: 0.06, gain: 0.3, dest: B, filter: 'bandpass', f: 1400, q: 2 }); thump({ t, f: 140, d: 0.06, gain: 0.15, dest: B, click: 0 }); }],
    chip_clay: [(o) => debrisBreak({ pan: o.pan || 0 }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true }); snap({ t, gain: 0.45, dest: B, bright: 1.4 }); modal({ t, mat: 'stone', pitch: 2.2, gain: 0.25, dest: B, damp: 0.5 }); }],
    chip_metal: [(o) => debrisBreak({ pan: o.pan || 0 }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, space: 0.25 }); snap({ t, gain: 0.5, dest: B }); modal({ t, mat: 'plate', pitch: vary(1.2), gain: 0.05, dest: B, damp: 0.9, verbAmt: 0.2 }); }],
    chip_tile: [(o) => debrisBreak({ pan: o.pan || 0 }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true }); snap({ t, gain: 0.45, dest: B, bright: 1.3 }); modal({ t, mat: 'stone', pitch: 2.6, gain: 0.22, dest: B, damp: 0.4 }); grit({ t, d: 0.15, n: 5, f: 3000, gain: 0.08, dest: B }); }],
    chip_stone: [(o) => debrisBreak({ pan: o.pan || 0 }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true }); snap({ t, gain: 0.55, dest: B }); modal({ t, mat: 'stone', pitch: 1.3, gain: 0.3, dest: B }); grit({ t, d: 0.25, n: 8, f: 2200, gain: 0.1, dest: B }); }],
    break_wood: [(o) => debrisBreak({ pan: o.pan || 0, heavy: !!o.big }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, drive: 2, space: 0.2 }); snap({ t, gain: 0.8, dest: B }); for (let i = 0; i < 5; i++) noise({ t: t + i * crand(0.008, 0.02), a: 0.001, d: crand(0.04, 0.09), gain: 0.35, dest: B, filter: 'bandpass', f: crand(900, 2200), q: 2.5 }); thump({ t, f: 110, d: 0.12, gain: 0.3, dest: B }); grit({ t: t + 0.08, d: 0.6, n: 12, f: 1300, q: 2, gain: 0.15, dest: B }); }], // splintering: boards cracking one after another, then clattering down
    break_clay: [(o) => debrisBreak({ pan: o.pan || 0, heavy: !!o.big }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, drive: 1.5, space: 0.2 }); snap({ t, gain: 0.8, dest: B, bright: 1.5 }); modal({ t, mat: 'stone', pitch: 2.4, gain: 0.35, dest: B, damp: 0.6 }); grit({ t: t + 0.03, d: 0.5, n: 22, f: 3200, q: 3, gain: 0.2, dest: B }); noise({ buf: brown, t: t + 0.02, a: 0.01, d: 0.3, gain: 0.25, dest: B, filter: 'lowpass', f: 500 }); }], // a pot: a bright crack, shards skittering, the soil slumping out
    break_metal: [(o) => debrisBreak({ pan: o.pan || 0, heavy: !!o.big }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, drive: 2, space: 0.35 }); snap({ t, gain: 0.8, dest: B }); modal({ t, mat: 'plate', pitch: vary(0.9), gain: 0.12, dest: B, damp: 1.6, verbAmt: 0.3 }); modal({ t: t + 0.12, mat: 'plate', pitch: vary(1.3), gain: 0.06, dest: B, damp: 1 }); crunch({ t, f: 700, d: 0.08, gain: 0.35, dest: B }); }], // a vent folding: the clang, and the ring off the sheet as it lands
    break_tile: [(o) => debrisBreak({ pan: o.pan || 0, heavy: !!o.big }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, space: 0.2 }); for (let i = 0; i < 6; i++) { const ti = t + i * crand(0.03, 0.07); snap({ t: ti, gain: 0.35, dest: B, bright: 1.4 }); modal({ t: ti, mat: 'stone', pitch: crand(2.2, 3), gain: 0.18, dest: B, damp: 0.5 }); } }], // tiles sliding off one by one, each its own clack
    break_stone: [(o) => debrisBreak({ pan: o.pan || 0, heavy: true }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, drive: 2.5, space: 0.3 }); snap({ t, gain: 1, dest: B }); modal({ t, mat: 'slab', gain: 0.45, dest: B }); thump({ t, f: 55, d: 0.35, gain: 0.45, dest: B }); grit({ t: t + 0.05, d: 0.8, n: 26, f: 1800, gain: 0.22, dest: B }); }], // a pillar: the crack, the slab, rubble pouring
    wallBreak: [(o) => debrisBreak({ pan: o.pan || 0, heavy: true }), (o) => { const t = now(), n = Math.min(12, o.n || 1), B = bus2(o.pan || 0, { world: true, drive: 3, space: 0.3 }); snap({ t, gain: 1, dest: B }); crunch({ t, f: 320, d: 0.14, gain: 0.7, dest: B }); modal({ t, mat: 'slab', pitch: vary(0.85), gain: 0.55, dest: B }); thump({ t, f: 42, from: 4, d: 0.5 + n * 0.04, gain: 0.6, dest: B }); grit({ t: t + 0.04, d: 0.6 + n * 0.08, n: 16 + n * 3, f: 1500, q: 2, gain: 0.25, dest: B }); }], // masonry blown out: a crack, the slabs, rubble pouring
    collapse: [(o) => rumble ? rumble({}) : debrisBreak({ heavy: true }), (o) => { const t = now(), n = Math.min(40, o.n || 4), B = bus2(o.pan || 0, { world: true, drive: 2.5, space: 0.35 }); for (let i = 0; i < Math.min(8, 2 + n / 4); i++) { const ti = t + 0.15 + i * crand(0.05, 0.12); modal({ t: ti, mat: 'slab', pitch: crand(0.6, 1), gain: 0.4, dest: B }); thump({ t: ti, f: crand(36, 52), d: 0.3, gain: 0.35, dest: B, click: 0 }); } noise({ buf: brown, t: t + 0.1, a: 0.08, d: 1.2 + n * 0.03, gain: 0.4, dest: B, filter: 'lowpass', f: 700, f2: 90, fTime: 1.2 }); grit({ t: t + 0.2, d: 1.2, n: 30, f: 1300, gain: 0.25, dest: B }); }], // what's above comes down: a groan, then block after block landing, rubble rolling
    // Clyde's gun (CS-005): a heavy custom pistol and what it becomes. Shots are a supersonic crack, the bark of the round, the
    // buildings answering (a city's slap), the action cycling and the brass landing; never a "pew".
    pistolShot: [() => gunshot({}), (o) => { const t = now(), B = bus2(o.pan || 0, { drive: 3, space: 0.25 }); snap({ t, gain: 1, dest: B, bright: 1.6 }); noise({ t, a: 0.0003, d: 0.02, gain: 0.7, dest: B, filter: 'highpass', f: 3500 }); crunch({ t, f: vary(520), d: 0.06, gain: 0.6, dest: B }); thump({ t, f: 58, d: 0.18, gain: 0.5, dest: B }); modal({ t: t + 0.035, mat: 'plate', pitch: vary(2.5), gain: 0.015, dest: B, damp: 0.25 }); modal({ t: t + crand(0.4, 0.55), mat: 'plate', pitch: crand(3.6, 4.4), gain: 0.008, dest: B, damp: 0.4 }); slap({ t, src: B, gain: 0.4, times: [0.07, 0.16, 0.31] }); }],
    breakerShot: [() => gunshot({}), (o) => { const t = now(), B = bus2(o.pan || 0, { drive: 4, space: 0.3 }); snap({ t, gain: 1, dest: B, bright: 1.8 }); noise({ t, a: 0.0003, d: 0.03, gain: 0.8, dest: B, filter: 'highpass', f: 3000 }); crunch({ t, f: 380, d: 0.1, gain: 0.75, dest: B }); thump({ t, f: 46, from: 4, d: 0.35, gain: 0.65, dest: B }); air({ t, d: 0.22, f0: 2400, f1: 300, gain: 0.25, dest: B, cut: false }); slap({ t, src: B, gain: 0.5, times: [0.08, 0.18, 0.36] }); }], // the breaker: deeper, and the air torn behind it
    breakerCharge: [() => chargeTick(1), () => { const t = now(), B = bus2(0, { drive: 0, space: 0.1 }); air({ t, d: 0.4, f0: 300, f1: 3200, gain: 0.12, dest: B, q: 5, cut: false }); modal({ t: t + 0.35, mat: 'plate', pitch: 2.2, gain: 0.02, dest: B, damp: 0.3 }); }],
    shotHit: [(o) => slashHit({ pan: o.pan || 0, power: o.power || 1 }), (o) => { const t = now(), B = bus2(o.pan || 0, { drive: 2 }); snap({ t, gain: 0.5, dest: B }); modal({ t, mat: 'body', pitch: vary(1.1), gain: 0.4, dest: B }); noise({ t, a: 0.0005, d: 0.04, gain: 0.3, dest: B, filter: 'bandpass', f: 900, q: 1.5 }); }],
    shotWall: [(o) => debrisBreak({ pan: o.pan || 0 }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true }); snap({ t, gain: 0.35, dest: B, bright: 1.5 }); modal({ t, mat: 'stone', pitch: vary(1.6), gain: 0.2, dest: B, damp: 0.5 }); grit({ t, d: 0.12, n: 4, f: 2600, gain: 0.07, dest: B, settle: false }); }],
    ricochet: [(o) => block({ pan: o.pan || 0 }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true }); snap({ t, gain: 0.5, dest: B, bright: 1.6 }); modal({ t, mat: 'katana', pitch: 1.4, gain: 0.03, dest: B, damp: 0.5 }); flange({ t: t + 0.01, d: 0.22, f0: 3400, f1: 2300, gain: 0.08, dest: B, fb: 0.6, hp: 1500 }); }], // a round turned off a guard
    dryFire: [() => sheathClick(), () => { const t = now(), B = bus2(0, { drive: 0, space: 0.05 }); modal({ t, mat: 'plate', pitch: 3, gain: 0.03, dest: B, damp: 0.2 }); snap({ t, gain: 0.15, dest: B, bright: 1.4 }); }],
    reloadOut: [() => sheathClick(), () => { const t = now(), B = bus2(0, { drive: 0, space: 0.05 }); modal({ t, mat: 'plate', pitch: 2, gain: 0.03, dest: B, damp: 0.3 }); noise({ t: t + 0.02, a: 0.002, d: 0.05, gain: 0.12, dest: B, filter: 'bandpass', f: 2500, q: 2 }); modal({ t: t + 0.35, mat: 'plate', pitch: 1.3, gain: 0.02, dest: B, damp: 0.6 }); }], // the release, the magazine sliding out, landing on the roof
    reloadIn: [() => sheathClick(), () => { const t = now(), B = bus2(0, { drive: 1.5, space: 0.05 }); thump({ t, f: 140, d: 0.05, gain: 0.2, dest: B, click: 0 }); modal({ t, mat: 'plate', pitch: 1.4, gain: 0.04, dest: B, damp: 0.3 }); noise({ t: t + 0.12, a: 0.002, d: 0.08, gain: 0.14, dest: B, filter: 'bandpass', f: 3000, f2: 1500, q: 2 }); snap({ t: t + 0.2, gain: 0.3, dest: B }); modal({ t: t + 0.2, mat: 'plate', pitch: 2.2, gain: 0.04, dest: B, damp: 0.3 }); }], // seated, then the slide racked
    reloadPerfect: [() => sheathClick(), () => { const t = now(), B = bus2(0, { drive: 1.5, space: 0.15 }); thump({ t, f: 120, d: 0.06, gain: 0.25, dest: B, click: 0 }); snap({ t: t + 0.04, gain: 0.45, dest: B, bright: 1.5 }); modal({ t: t + 0.04, mat: 'plate', pitch: 2.4, gain: 0.05, dest: B, damp: 0.3 }); modal({ t: t + 0.05, mat: 'katana', pitch: 2, gain: 0.04, dest: B, damp: 1.2, verbAmt: 0.2 }); }], // fast, and it rings: a breaker chambered
    reloadJam: [() => rust(), () => { const t = now(), B = bus2(0, { drive: 2, space: 0.05 }); noise({ t, a: 0.01, d: 0.22, gain: 0.2, dest: B, filter: 'bandpass', f: 900, q: 0.8, shaper: hardCurve }); modal({ t: t + 0.05, mat: 'plate', pitch: 0.8, gain: 0.04, dest: B, damp: 0.5 }); }], // metal grinding on metal
    gunWhip: [() => swing({ power: 1.4 }), () => { const t = now(), B = bus2(0, { drive: 0, space: 0.08 }); swish({ t, d: 0.14, f0: 300, f1: 1600, gain: 0.22, dest: B, edge: 0.2 }); cloth({ t, gain: 0.15, dest: B }); }],
    whipHit: [(o) => slashHit({ pan: o.pan || 0, power: 1.5 }), (o) => { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2.5 }); snap({ t, gain: 0.8, dest: B }); crunch({ t, f: 420, d: 0.06, gain: 0.5, dest: B }); modal({ t, mat: 'body', pitch: 0.9, gain: 0.5, dest: B }); modal({ t, mat: 'plate', pitch: 1.8, gain: 0.03, dest: B, damp: 0.4 }); thump({ t, f: 60, d: 0.15, gain: 0.3, dest: B, click: 0 }); }], // steel on bone
    // (Clyde, the heavy: one voice in both sets, his own)
    shot_double: [shotDouble, shotDouble], shot_drum: [shotDrum, shotDrum], shot_howitzer: [shotHowitzer, shotHowitzer], blastBoost: [blastBoost, blastBoost], blastJump: [blastJump, blastJump], meathook: [meathookSnd, meathookSnd], hookFire: [hookFire, hookFire], hookDry: [hookDry, hookDry], shellLoad: [shellLoad, shellLoad], shellBack: [shellBack, shellBack], pbCue: [pbCue, pbCue], leapLand: [leapLand, leapLand], spinCock: [spinCock, spinCock], slideLaunch: [slideLaunch, slideLaunch], ramHit: [ramHit, ramHit], bootHit: [bootHit, bootHit], bodyHit: [bodyHit, bodyHit], bodyLand: [bodyLand, bodyLand], bodySplat: [bodySplat, bodySplat], slideHit: [slideHit, slideHit], pChop: [pChop, pChop], pFlick: [pFlick, pFlick], pForearm: [pForearm, pForearm], pArm: [pArm, pArm], pKnee: [pKnee, pKnee], pElbow: [pElbow, pElbow], pKick: [pKick, pKick], pStamp: [pStamp, pStamp], pSlap: [pSlap, pSlap], pPalm: [pPalm, pPalm], pShove: [pShove, pShove], neckCrack: [neckCrack, neckCrack], flipCock: [flipCock, flipCock], gunShoulder: [gunShoulder, gunShoulder], shoulderRoll: [shoulderRoll, shoulderRoll], gunTap: [gunTap, gunTap], gunCheck: [gunCheck, gunCheck],
    propLift: [propLift, propLift], propThrow: [propThrow, propThrow], propKick: [propKick, propKick], propHit: [propHit, propHit], hitTick: [hitTick, hitTick], headTick: [headTick, headTick], killTick: [killTick, killTick],
    gunKick: [() => swing({ power: 1 }), () => { const t = now(), B = bus2(0, { drive: 0, space: 0.08 }); air({ t, d: 0.1, f0: 400, f1: 1500, gain: 0.22, dest: B }); cloth({ t, gain: 0.18, dest: B }); }],
    kickHit: [(o) => slashHit({ pan: o.pan || 0, power: 1.8 }), (o) => { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 2.5 }); snap({ t, gain: 0.5, dest: B }); thump({ t, f: 70, d: 0.2, gain: 0.45, dest: B }); modal({ t, mat: 'body', pitch: 0.75, gain: 0.55, dest: B }); }],
    transform: [() => sheathClick(), (o) => { const t = now(), k = o.k || 0, B = bus2(0, { drive: 2, space: 0.2 }); for (let i = 0; i < 4 + k * 2; i++) modal({ t: t + i * crand(0.025, 0.045), mat: 'plate', pitch: 1.2 + i * 0.12 + k * 0.1, gain: 0.03, dest: B, damp: 0.3 }); if (k) { gas({ t: t + 0.05, d: 0.3, gain: 0.25, dest: B, f: 3500 }); snap({ t: t + 0.2, gain: 0.7, dest: B }); thump({ t: t + 0.2, f: 60 - k * 5, d: 0.3, gain: 0.5, dest: B }); } }], // it unfolds: plates sliding, locking, the pressure; folding back is quieter
    shot_shotgun: [() => gunshot({}), () => { const t = now(), B = bus2(0, { drive: 4, space: 0.3 }); snap({ t, gain: 1, dest: B }); crunch({ t, f: 300, d: 0.12, gain: 0.8, dest: B }); thump({ t, f: 45, from: 4, d: 0.4, gain: 0.7, dest: B }); grit({ t: t + 0.02, d: 0.12, n: 9, f: 3000, q: 4, gain: 0.12, dest: B, settle: false, spread: 0.8 }); slap({ t, src: B, gain: 0.5, times: [0.08, 0.19, 0.38] }); }],
    shotgunPump: [() => sheathClick(), () => { const t = now() + 0.18, B = bus2(0, { drive: 1, space: 0.05 }); noise({ t, a: 0.002, d: 0.06, gain: 0.18, dest: B, filter: 'bandpass', f: 1800, q: 2 }); modal({ t, mat: 'plate', pitch: 1.2, gain: 0.04, dest: B, damp: 0.3 }); snap({ t: t + 0.12, gain: 0.3, dest: B }); modal({ t: t + 0.12, mat: 'plate', pitch: 1.6, gain: 0.05, dest: B, damp: 0.3 }); }],
    shot_sniper: [() => gunshot({}), () => { const t = now(), B = bus2(0, { drive: 4, space: 0.45 }); snap({ t, gain: 1, dest: B, bright: 2 }); noise({ t, a: 0.0003, d: 0.03, gain: 0.9, dest: B, filter: 'highpass', f: 2500 }); crunch({ t, f: 600, d: 0.08, gain: 0.6, dest: B }); thump({ t, f: 40, from: 5, d: 0.6, gain: 0.7, dest: B }); air({ t, d: 0.3, f0: 3000, f1: 800, gain: 0.2, dest: B, cut: false }); slap({ t, src: B, gain: 0.7, times: [0.15, 0.4, 0.8], lp: 1600 }); }], // the crack, and the whole city answering, far
    sniperBolt: [() => sheathClick(), () => { const t = now() + 0.4, B = bus2(0, { drive: 0, space: 0.05 }); for (const [dt, p] of [[0, 1.5], [0.09, 1.1], [0.2, 1.3], [0.29, 1.8]]) { modal({ t: t + dt, mat: 'plate', pitch: p, gain: 0.04, dest: B, damp: 0.3 }); noise({ t: t + dt, a: 0.002, d: 0.04, gain: 0.08, dest: B, filter: 'bandpass', f: 2600, q: 2 }); } }], // up, back, forward, down
    shot_akimbo: [() => gunshot({}), () => { const t = now(), B = bus2(crand(-0.3, 0.3), { drive: 2.5, space: 0.12 }); snap({ t, gain: 0.7, dest: B, bright: 1.4 }); crunch({ t, f: vary(900, 0.1), d: 0.025, gain: 0.35, dest: B }); thump({ t, f: 80, d: 0.05, gain: 0.2, dest: B, click: 0 }); }],
    cannonCharge: [() => beamCharge ? beamCharge({}) : chargeTick(3), () => { const t = now(), B = bus2(0, { drive: 1.5, space: 0.2 }); flange({ t, d: 1.3, f0: 80, f1: 640, gain: 0.25, dest: B, shape: 'swell', buf: pink }); air({ t, d: 1.3, f0: 150, f1: 2400, gain: 0.15, dest: B, q: 3, cut: false }); grit({ t: t + 0.4, d: 0.9, n: 22, f: 7000, q: 8, gain: 0.06, dest: B, settle: false }); }], // power gathering in the coils
    cannonFire: [(o) => explosion({ far: false }), (o) => { const t = now(), k = o.k || 0.6, B = bus2(0, { drive: 4, space: 0.45 }); snap({ t, gain: 1, dest: B, bright: 2 }); thump({ t, f: 32, from: 6, d: 1 + k * 0.5, gain: 0.8, dest: B }); roar({ t, d: 1 + k * 0.4, gain: 0.4, dest: B, f: 900 }); noise({ t, a: 0.001, d: 0.45, gain: 0.3, dest: B, filter: 'highpass', f: 5000 }); crackle({ t, d: 0.8, n: 30, gain: 0.3, dest: B }); slap({ t, src: B, gain: 0.6, times: [0.12, 0.3, 0.6] }); }],
    // Clyde's ladder and Counters (CS-178, 2026-10-03): the gun folding back a form, the Sun Gun's quick beam, the Spree (an electric
    // burst, a dash, a spin of rounds all round, a pillar of light) and the Dome (onto it, and down)
    gunFold: [() => sheathClick(), () => { const t = now(), B = bus2(0, { drive: 1.5, space: 0.12 }); for (let i = 0; i < 4; i++) modal({ t: t + i * 0.035, mat: 'plate', pitch: 1.5 - i * 0.18, gain: 0.03, dest: B, damp: 0.35 }); thump({ t: t + 0.12, f: 90, d: 0.12, gain: 0.25, dest: B, click: 0 }); gas({ t, d: 0.18, gain: 0.12, dest: B, f: 2200 }); }], // plates sliding back, down a step
    sunShot: [() => gunshot({}), () => { const t = now(), B = bus2(0, { drive: 3, space: 0.25 }); snap({ t, gain: 0.9, dest: B, bright: 2 }); noise({ t, a: 0.001, d: 0.25, gain: 0.3, dest: B, filter: 'highpass', f: 4500 }); thump({ t, f: 50, from: 4, d: 0.3, gain: 0.5, dest: B }); roar({ t, d: 0.35, gain: 0.2, dest: B, f: 1200 }); }], // a click's quick beam: the crack, the sizzle, a short roar
    spreeIn: [() => thunder({ near: true }), () => { const t = now(), B = bus2(0, { drive: 3, space: 0.35 }); snap({ t, gain: 0.9, dest: B, bright: 2 }); crackle({ t, d: 0.5, n: 26, gain: 0.3, dest: B }); noise({ t, a: 0.0005, d: 0.06, gain: 0.6, dest: B, filter: 'highpass', f: 3000 }); flange({ t: t + 0.02, d: 0.6, f0: 300, f1: 2400, gain: 0.18, dest: B, shape: 'swell' }); thump({ t, f: 45, from: 4, d: 0.5, gain: 0.5, dest: B }); }], // he goes electric
    spreeDash: [() => swing({ power: 1.4 }), () => { const t = now(), B = bus2(0, { drive: 2, space: 0.15 }); air({ t, d: 0.22, f0: 500, f1: 4200, gain: 0.35, dest: B }); crackle({ t, d: 0.2, n: 10, gain: 0.18, dest: B }); snap({ t: t + 0.01, gain: 0.35, dest: B, bright: 1.6 }); }],
    spreeSpin: [() => gunshot({}), () => { const t = now(), Bs = [-0.65, 0, 0.65].map((p) => bus2(p, { drive: 2.5, space: 0.1 })); for (let i = 0; i < 18; i++) { const ti = t + i * 0.033, B = Bs[i % 3]; snap({ t: ti, gain: 0.45, dest: B, bright: 1.5 }); crunch({ t: ti, f: vary(900, 0.15), d: 0.02, gain: 0.25, dest: B }); } flange({ t, d: 0.62, f0: 400, f1: 900, gain: 0.12, dest: Bs[1], shape: 'swell' }); crackle({ t, d: 0.6, n: 14, gain: 0.12, dest: Bs[1] }); }], // the rounds going all the way round him, left, middle, right (three chains, not eighteen)
    spreePillar: [() => thunder({ near: true }), () => { const t = now(), B = bus2(0, { drive: 3, space: 0.5 }); snap({ t, gain: 1, dest: B, bright: 2.2 }); thump({ t, f: 34, from: 5, d: 1.2, gain: 0.7, dest: B }); crackle({ t, d: 0.7, n: 30, gain: 0.3, dest: B }); flange({ t, d: 1.4, f0: 200, f1: 3200, gain: 0.2, dest: B, shape: 'swell', buf: pink }); air({ t: t + 0.05, d: 1.1, f0: 300, f1: 5000, gain: 0.2, dest: B, cut: false }); }],
    domeRise: [() => swing({ power: 1.6 }), () => { const t = now(), B = bus2(0, { drive: 2, space: 0.4 }); thump({ t, f: 60, d: 0.3, gain: 0.45, dest: B }); air({ t, d: 0.35, f0: 300, f1: 2600, gain: 0.3, dest: B }); modal({ t: t + 0.1, mat: 'katana', pitch: 0.7, gain: 0.03, dest: B, damp: 2, verbAmt: 0.4 }); flange({ t: t + 0.05, d: 0.9, f0: 500, f1: 1400, gain: 0.14, dest: B, shape: 'swell' }); }], // up, and the dome of light rings out
    domeEnd: [() => groundSlam(1), () => { const t = now(), B = bus2(0, { drive: 2, space: 0.35 }); flange({ t, d: 0.5, f0: 1600, f1: 300, gain: 0.16, dest: B }); snap({ t: t + 0.4, gain: 0.6, dest: B }); thump({ t: t + 0.4, f: 50, d: 0.4, gain: 0.5, dest: B }); }], // it folds into the middle
    // bodies landing
    slamAttack: [(o) => groundSlam(o.k || 1), (o) => { const t = now(), k = o.k || 1, B = bus2(0, { drive: 2.5, space: 0.2 }); snap({ t, gain: 0.9, dest: B }); modal({ t, mat: 'stone', gain: 0.6, dest: B }); thump({ t, f: 48, d: 0.4 + 0.1 * k, gain: 0.55, dest: B }); grit({ t: t + 0.03, d: 0.5, n: 20, f: 1900, gain: 0.22, dest: B }); }], // the blade into the roof
    plummetLand: [(o) => groundSlam(o.k || 1.3), () => { const t = now(), B = bus2(0, { drive: 3, space: 0.25 }); air({ t: t - 0.0, d: 0.04, f0: 400, f1: 1600, gain: 0.25, dest: B }); snap({ t, gain: 1, dest: B, bright: 1.3 }); modal({ t, mat: 'stone', pitch: 0.9, gain: 0.55, dest: B }); thump({ t, f: 44, from: 4, d: 0.5, gain: 0.6, dest: B }); grit({ t: t + 0.08, d: 0.7, n: 22, f: 2200, gain: 0.2, dest: B }); }], // straight down: one hard spike, the debris going up and raining back
    dragLand: [(o) => groundSlam(o.k || 2), () => { const t = now(), B = bus2(0, { drive: 3, space: 0.3 }); snap({ t, gain: 1, dest: B }); modal({ t, mat: 'body', pitch: 0.7, gain: 0.55, dest: B }); modal({ t: t + 0.006, mat: 'slab', gain: 0.55, dest: B }); thump({ t, f: 40, from: 4, d: 0.7, gain: 0.65, dest: B }); noise({ buf: brown, t: t + 0.02, a: 0.01, d: 0.9, gain: 0.35, dest: B, filter: 'lowpass', f: 900, f2: 120, fTime: 0.8 }); grit({ t: t + 0.04, d: 0.8, n: 26, f: 1500, gain: 0.25, dest: B }); }], // a body driven into the roof: flesh, then stone, then the roll of rubble
    kneeHurt: [(o) => kneeLand(o.k), (o) => { const t = now(), k = o.k == null ? 0.3 : o.k, B = bus2(0, { drive: 2 }); thump({ t, f: 60, d: 0.25, gain: 0.2 + 0.5 * k, dest: B }); scuff({ t, gain: 0.35, dest: B, wet: 0.3 }); modal({ t, mat: 'body', pitch: 0.7, gain: 0.3, dest: B }); crunch({ t, f: 400, d: 0.05, gain: 0.25 * k, dest: B }); noise({ t: t + 0.06, a: 0.02, d: 0.18, gain: 0.08 * k, dest: B, filter: 'bandpass', f: 700, q: 1 }); }], // and the breath knocked out
    wheelLand: [(o) => kneeLand(o.k), (o) => { const t = now(), B = bus2(0, { drive: 2, space: 0.18 }); snap({ t, gain: 0.7, dest: B }); modal({ t, mat: 'stone', gain: 0.5, dest: B }); thump({ t, f: 50, d: 0.25, gain: 0.45, dest: B }); grit({ t: t + 0.02, d: 0.4, n: 18, f: 2000, gain: 0.2, dest: B }); }],
    catchLand: [() => kneeLand(0.6), () => { const t = now(), B = bus2(0, { drive: 2 }); thump({ t, f: 70, d: 0.15, gain: 0.35, dest: B }); modal({ t, mat: 'body', gain: 0.4, dest: B }); scuff({ t, gain: 0.3, dest: B }); }],
    // the blade going home: a slide, then the click (steel on the collar); each Counter's end its own
    sheath: [() => sheathClick(), (o) => { const t = now(), v = o.v || 'finisher', B = bus2(0, { drive: 0, space: v === 'boss' ? 0.4 : 0.15 }), slide = { release: 0.18, thunder: 0.32, boss: 0.25, finisher: 0.12 }[v] || 0.15;
      noise({ t, a: slide * 0.6, d: slide * 0.4, gain: 0.07, dest: B, filter: 'bandpass', f: 4200, f2: 2200, q: 2 }); const c = t + slide;
      snap({ t: c, gain: 0.3, dest: B, bright: 1.6 }); modal({ t: c, mat: 'katana', pitch: 2.2, gain: 0.032, dest: B, damp: 0.25 }); modal({ t: c, mat: 'plate', pitch: 2.6, gain: 0.02, dest: B, damp: 0.3 });
      if (v === 'thunder') grit({ t, d: slide, n: 14, f: 7000, q: 8, gain: 0.05, dest: B, settle: false }); // the charge crackling off the scabbard
      if (v === 'release' || v === 'boss') thump({ t: c, f: 62, d: 0.2, gain: 0.25, dest: B, click: 0 }); }],
    // explosions and thunder
    blast: [(o) => explosion({ pan: o.pan || 0, far: false }), (o) => { const t = now(), B = bus2(o.pan || 0, { drive: 3, space: 0.3 }); snap({ t, gain: 1, dest: B }); crunch({ t, f: 380, d: 0.1, gain: 0.6, dest: B }); modal({ t, mat: 'slab', gain: 0.5, dest: B }); thump({ t, f: 40, from: 4, d: 0.8, gain: 0.6, dest: B }); roar({ t, d: 0.6, gain: 0.3, dest: B, f: 500 }); grit({ t: t + 0.05, d: 0.9, n: 30, f: 1600, gain: 0.25, dest: B }); slap({ t, src: B, gain: 0.25, times: [0.09, 0.19, 0.33] }); }],
    blastFar: [(o) => explosion({ pan: o.pan || 0, far: true }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, space: 0.5 }); thump({ t, f: 40, from: 2, d: 1, gain: 0.4, dest: B, click: 0 }); noise({ buf: brown, t, a: 0.01, d: 1.4, gain: 0.35, dest: B, filter: 'lowpass', f: 300, f2: 60, fTime: 1.2 }); slap({ t, src: B, gain: 0.3, times: [0.21, 0.46, 0.8], lp: 900 }); }], // far off: no snap, only the low end and the city answering
    waveDrop: [(o) => explosion({ pan: o.pan || 0, far: false }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, drive: 2, space: 0.3 }); thump({ t, f: 42, d: 0.6, gain: 0.5, dest: B }); crunch({ t, f: 300, d: 0.08, gain: 0.4, dest: B }); modal({ t, mat: 'stone', pitch: 0.8, gain: 0.4, dest: B }); grit({ t: t + 0.03, d: 0.5, n: 16, gain: 0.18, dest: B }); }], // someone arrives hard
    godLanding: [() => explosion({ far: false }), () => { const t = now(), B = bus2(0, { drive: 3, space: 0.35 }); snap({ t, gain: 1, dest: B, bright: 1.4 }); thump({ t, f: 34, from: 5, d: 1.3, gain: 0.7, dest: B }); roar({ t, d: 1.1, gain: 0.35, dest: B, f: 450 }); grit({ t: t + 0.05, d: 1.2, n: 40, f: 1500, gain: 0.25, dest: B }); slap({ t, src: B, gain: 0.3, times: [0.1, 0.22, 0.4] }); }],
    lightning: [(o) => thunder({ pan: o.pan || 0, near: true }), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, drive: 3, space: 0.45 }); snap({ t, gain: 1, dest: B, bright: 2 }); noise({ t, a: 0.0005, d: 0.05, gain: 0.9, dest: B, filter: 'highpass', f: 3000 }); crackle({ t, d: 0.25, n: 24, gain: 0.3, dest: B }); thump({ t: t + 0.01, f: 38, d: 0.9, gain: 0.55, dest: B }); noise({ buf: brown, t: t + 0.03, a: 0.02, d: 2.4, gain: 0.45, dest: B, filter: 'lowpass', f: 700, f2: 60, fTime: 2 }); }], // the crack, the air tearing, then the roll
    thunderFar: [() => thunder({ near: false }), () => { const t = now(), B = bus2(0, { world: true, space: 0.6 }); noise({ buf: brown, t, a: 0.3, d: 2.8, gain: 0.45, dest: B, filter: 'lowpass', f: 320, f2: 50, fTime: 2.5 }); thump({ t: t + 0.25, f: 36, from: 1.5, d: 1.2, gain: 0.3, dest: B, click: 0 }); }],
    thunderGod: [() => thunder({ near: true }), () => { const t = now(), B = bus2(0, { drive: 3, space: 0.5 }); snap({ t, gain: 1, dest: B, bright: 2.2 }); noise({ t, a: 0.0005, d: 0.08, gain: 1, dest: B, filter: 'highpass', f: 2500 }); crackle({ t, d: 0.5, n: 40, gain: 0.35, dest: B }); thump({ t, f: 32, from: 5, d: 1.5, gain: 0.75, dest: B }); noise({ buf: brown, t: t + 0.03, a: 0.02, d: 3, gain: 0.5, dest: B, filter: 'lowpass', f: 900, f2: 50, fTime: 2.6 }); }],
    // charge levels: steel waking up, not a chime (the old ones were tuned bells: the most "Nintendo" of all)
    iaiLevel: [(o) => chargeTick(o.L), (o) => { const t = now(), L = o.L || 1, B = bus2(0, { drive: 1.5, space: 0.25 }); modal({ t, mat: 'katana', pitch: 0.9 * Math.pow(1.26, L), gain: 0.036, dest: B, damp: 0.8, verbAmt: 0.25 }); snap({ t, gain: 0.25, dest: B, bright: 1.3 }); thump({ t, f: 80 - L * 8, d: 0.12, gain: 0.25 + L * 0.06, dest: B, click: 0 }); if (L >= 3) grit({ t, d: 0.3, n: 14, f: 6000, q: 6, gain: 0.06, dest: B, settle: false }); }],
    rushLevel: [(o) => chargeTick(o.L), (o) => { const t = now(), L = o.L || 1, B = bus2(0); gas({ t, d: 0.18 + 0.08 * L, gain: 0.22 + 0.06 * L, dest: B, f: 3000 + 900 * L }); modal({ t, mat: 'plate', pitch: 1.4 + 0.3 * L, gain: 0.024, dest: B }); thump({ t, f: 70, d: 0.1, gain: 0.2, dest: B, click: 0 }); }], // the rig's pressure topping out
    jumpCharged: [() => chargeTick(1), () => { const t = now(), B = bus2(0); thump({ t, f: 65, d: 0.14, gain: 0.3, dest: B, click: 0 }); cloth({ t, gain: 0.2, dest: B, n: 3 }); scuff({ t, gain: 0.2, dest: B }); }], // the legs loaded
    wheelLevel: [(o) => chargeTick(o.L), (o) => { const t = now(), L = o.L || 1, B = bus2(0); flange({ t, d: 0.18, f0: 300 + 120 * L, f1: 500 + 160 * L, gain: 0.18, dest: B, shape: 'swell' }); modal({ t, mat: 'katana', pitch: 1.1 + 0.15 * L, gain: 0.02, dest: B, damp: 0.5 }); }], // the spin winding up a notch
    jumpTier: [(o) => jumpTier(o.tier), (o) => { const t = now(), n = o.tier || 1, B = bus2(0, { drive: 2 }); thump({ t, f: 95 - n * 9, d: 0.18, gain: 0.35 + n * 0.06, dest: B }); modal({ t, mat: 'stone', pitch: 1.3 - n * 0.08, gain: 0.25, dest: B }); grit({ t, d: 0.15, n: 4 + n * 2, gain: 0.1, dest: B, settle: false }); }], // the roof giving a little more under you
    gatherTier: [(o) => jumpTier(o.tier), (o) => { const t = now(), n = o.tier || 2, B = bus2(0, { space: 0.35 }); thump({ t, f: 60, d: 0.3, gain: 0.35, dest: B, click: 0 }); modal({ t, mat: 'katana', pitch: 0.6 + n * 0.05, gain: 0.032, dest: B, damp: 1.5, verbAmt: 0.4 }); air({ t, d: 0.4, f0: 200, f1: 900, gain: 0.12, dest: B, cut: false }); }], // the Counter's weight settling in
    // the tells: an enemy's blade catching the light, the sky about to strike
    glintEnemy: [(o) => glint(o), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, drive: 0, comp: false, space: 0.3 }); if (o.heavy) { modal({ t, mat: 'katana', pitch: 0.75, gain: 0.048, dest: B, damp: 1.4, verbAmt: 0.4 }); thump({ t, f: 110, from: 1.2, d: 0.35, gain: 0.15, dest: B, click: 0 }); } else { modal({ t, mat: 'katana', pitch: 2.6, gain: 0.04, dest: B, damp: 0.7, verbAmt: 0.3 }); snap({ t, gain: 0.12, dest: B, bright: 2 }); } }], // a ring off real steel, low and long for a heavy one
    glintSky: [(o) => glint(o), (o) => { const t = now(), B = bus2(o.pan || 0, { world: true, drive: 0, comp: false, space: 0.5 }); grit({ t, d: 0.35, n: 18, f: 7500, q: 9, gain: 0.07, dest: B, settle: false, spread: 0.9 }); modal({ t: t + 0.05, mat: 'plate', pitch: 3, gain: 0.024, dest: B, damp: 2, verbAmt: 0.5 }); }], // static gathering up there
    // charge releases
    release: [(o) => iaiRelease(o.L), (o) => { const t = now(), L = o.L || 1, B = bus2(0, { drive: 2, space: 0.2 }); snap({ t, gain: 1, dest: B, bright: 1.3 }); swish({ t, d: 0.18 + 0.04 * L, f0: 3600, f1: 700, gain: 0.35, dest: B, edge: 0.7 }); modal({ t, mat: 'katana', pitch: 1.05 - 0.08 * L, gain: 0.032, dest: B, damp: 0.6 + 0.3 * L, verbAmt: 0.3 }); thump({ t, f: 60 - L * 5, d: 0.25 + L * 0.1, gain: 0.45 + 0.1 * L, dest: B }); }],
    killLine: [(o) => delayedCut(o.n || 1), (o) => { const t = now(), n = Math.min(5, o.n || 1), B = bus2(0, { drive: 2, space: 0.2 }); for (let i = 0; i < n; i++) { const ti = t + i * 0.035; snap({ t: ti, gain: 0.6, dest: B, bright: 1.3 }); noise({ t: ti, a: 0.001, d: 0.16, gain: 0.4, dest: B, filter: 'bandpass', f: 2600, f2: 500, q: 1.3, shaper: softCurve }); modal({ t: ti + 0.004, mat: 'body', pitch: crand(0.8, 1.1), gain: 0.35, dest: B }); } thump({ t, f: 46, d: 0.5, gain: 0.5, dest: B }); }], // the cut arriving after the fact, on each of them
  };
  // Each new sound's level, matched to what it replaces: the classic version's level + 3 dB (punchier, the mix kept): the mean of the peak and the loudest-400-ms differences (peaks alone undercount a long tail; the 400 ms alone undercounts a short swish).
  // Measured offline through the whole chain, 2026-10-02 (dev/lab/report.mjs); without it the rebuilt sounds ran 10-15 dB hot and a
  // vault was as loud as an explosion. Re-measure and update when a recipe changes (CHANGELOG 2026-10-02).
  // (2026-10-03, Clyde's ladder and Counters, measured offline against a sound of their kind: gunFold = transform; sunShot = the sniper's
  // shot; spreeIn = lightning − 3 dB; spreeDash = dash + 4; spreeSpin = one twin-gun round + 2; spreePillar = lightning + 1.7; domeRise =
  // Vee's wheel launch + 4; domeEnd = the slam)
  // (2026-10-07, his flourishes, beside the pump (-11.5 dB peak) and the spin-cock (-10.3): the neck's pop and the tap -13 to -14, the
  // flip-cock -11, the shoulder and the look-over -12 to -13, the shoulder roll -15)
  // (2026-10-07, Clyde's parries by limb, layered under the ring, which sits at -6.8 dB peak without its shing: by peak (the rooftops'
  // tail rules their LUFS): the chop -11.5, a bullet's flick -14.5, the forearm and the kick -9 to -10, the knee, the elbow and the stamp -7,
  // the brute's arm and the slap -6 to -5 (the slap's burst out there in it), the shove that ends a strain -9)
  // CS-234, 2026-10-14: scrape/roll grains measured against the existing chips (-29.3 to -31.2 LUFS); target about -34.5 LUFS, below a collision.
  const TRIM = { scrape_wood: 6.1, scrape_clay: 5.5, scrape_metal: 9.3, scrape_tile: 6.1, scrape_stone: 4.5, roll_wood: 3.6, roll_clay: -1.6, roll_metal: 8.3, roll_tile: -2.1, roll_stone: 0.2, neckCrack: 1.5, flipCock: -12.5, gunShoulder: -13, shoulderRoll: -17, gunTap: 1, gunCheck: -9, pChop: 9, pFlick: 8, pForearm: -1, pArm: -2, pKnee: 0, pElbow: 1.5, pKick: 0, pStamp: -1.5, pSlap: -3, pPalm: 0.5, pShove: -3, leapLand: -8, pbCue: -6, spinCock: -11.5, throughCut: -15, flashCut: -12, shot_double: -3, shot_drum: -6, shot_howitzer: -4, blastBoost: -6, blastJump: -6, meathook: -7, hookFire: -13, hookDry: -10, shellBack: -7, slideLaunch: -7, ramHit: -6, bootHit: -5, bodyHit: -6, bodyLand: -7, bodySplat: -8, slideHit: -6, propLift: -9, propThrow: -8, propKick: -6, propHit: -6, hitTick: 6, headTick: 6, killTick: -3, town_glass: -9, town_metal: -13, town_stone: -18, town_collapse: -8, town_pressure: -10, gunFold: -10.3, sunShot: 1.9, spreeIn: -3.7, spreeDash: -7.4, spreeSpin: -10.4, spreePillar: -2, domeRise: -11.5, domeEnd: -0.2, pistolShot: -5, breakerShot: -4.7, shot_shotgun: -2.5, shot_sniper: -4.6, shot_akimbo: -5, cannonFire: -2.7, reloadOut: -16, reloadIn: -15, reloadPerfect: -9.5, reloadJam: -14, dryFire: 9.5, breakerCharge: -14, shotgunPump: -15.4, sniperBolt: -15.3, transform: -6.7, cannonCharge: -8.7, shotHit: -1.2, shotWall: -7.7, ricochet: -5.7, whipHit: -2.6, kickHit: -1, gunWhip: -2.3, gunKick: 3.5, wallBreak: -6, collapse: -4, chip_wood: -9, chip_clay: -11, chip_metal: -12, chip_tile: -8, chip_stone: -13, break_wood: -8, break_clay: -9, break_metal: -13, break_tile: -13, break_stone: -10, slamAttack: 3, plummetLand: 3, dragLand: 2, dash: -10.0, airDash: -19.5, blink: -15.2, follow: -9.7, finisherStep: -8.3, enemyDash: -2.3, wheelLaunch: -11.0, wheelCharge: -17.5, grappleArc: -9.5, grappleHop: -5.7, grappleLand: -8.8, wheelKick: -10.9, spinCut: -16.5, catchSnap: -20.6, podHiss: -18.9, doubleJump: -1.4, wallKickOff: -4.8, vault: -9.7, climb: -7.2, wallCatch: -7.5, wallKick: -3.5, slideJump: -4.8, wheelSpring: -5.8, enemyStep: -7.3, swing: -22.2, wheelWhir: 7.9, wheelAir: -5.6, plummetStart: -0.4, dragDown: 0.8, finisherSwing: -24, kaguraSwing: -18.8, dragonDive: -19.8, chiburi: -8.1, thunderCharge: -8.6, swordFlick: -22.1, catchSwing: -9.7, parryRound: -10.8, strainShove: -21.4, hit: -4.3, wheelHit: 12, beamHit: -7.7, kaguraHit: -7.1, dragonBurn: -8.4, kneeHurt: -12.4, wheelLand: -13.7, catchLand: -11.3, sheath: -14.2, blast: -6.4, blastFar: -3.1, waveDrop: -5.9, godLanding: -6.7, lightning: -6.9, thunderFar: -10.1, thunderGod: -5.4, iaiLevel: -17.8, rushLevel: -12.6, jumpCharged: -14.8, wheelLevel: -12.5, jumpTier: -12.9, gatherTier: -17.4, glintEnemy: -11.1, glintSky: -12.6, release: -5.0, killLine: -12.9 };
  let trimDb = 0;
  // wetK: how much of the space the new sounds get (the user, 2026-10-02: "they have too much reverb/echo"): Settings → Audio → "Echo"
  // scales the rooftop send, the slaps and the hall sends of every new sound (default 30% of the first pass). The old sounds and
  // level 3's (approved as they are) play at 1.
  // Clyde's gun had no sounds before the new set, so it keeps its own in both (the classic stand-in was a distant enemy's shot)
  const OWN = new Set(['scrape_wood','scrape_clay','scrape_metal','scrape_tile','scrape_stone','roll_wood','roll_clay','roll_metal','roll_tile','roll_stone','neckCrack', 'flipCock', 'gunShoulder', 'shoulderRoll', 'gunTap', 'gunCheck', 'pChop', 'pFlick', 'pForearm', 'pArm', 'pKnee', 'pElbow', 'pKick', 'pStamp', 'pSlap', 'pPalm', 'pShove', 'leapLand', 'pbCue', 'spinCock', 'shot_double', 'shot_drum', 'shot_howitzer', 'blastBoost', 'blastJump', 'meathook', 'hookFire', 'hookDry', 'shellLoad', 'shellBack', 'slideLaunch', 'ramHit', 'bootHit', 'bodyHit', 'bodyLand', 'bodySplat', 'slideHit', 'propLift', 'propThrow', 'propKick', 'propHit', 'hitTick', 'headTick', 'killTick', 'town_glass','town_metal','town_stone','town_collapse','town_pressure','pistolShot', 'breakerShot', 'breakerCharge', 'shotHit', 'shotWall', 'ricochet', 'dryFire', 'reloadOut', 'reloadIn', 'reloadPerfect', 'reloadJam', 'gunWhip', 'whipHit', 'gunKick', 'kickHit', 'transform', 'shot_shotgun', 'shotgunPump', 'shot_sniper', 'sniperBolt', 'shot_akimbo', 'cannonCharge', 'cannonFire', 'gunFold', 'sunShot', 'spreeIn', 'spreeDash', 'spreeSpin', 'spreePillar', 'domeRise', 'domeEnd']);
  // ── sounds asked for many times a second, baked (CS-183) ───────────────────────────────────────────────────────────────
  // The user, 2026-10-02: "akimbo machine gun is the perfect example, as soon as too many audios play, the game lags and then the
  // audio goes mute". Measured (dev/scenarios/akimbo-audio.js, on an M4): every round of Twin Storm made three sounds (the shot,
  // its impact, the enemy's hit), each building its own chain (the new set's glue is a 2x-oversampled shaper and a compressor of
  // its own): ~920 nodes a second and 35% of the audio thread with eight enemies in front (Vee's busiest fight: 4.5%), and each
  // shotgun blast started eighteen in the same instant. When the audio thread can't keep up, the browser plays silence.
  // So a sound that's asked for often is rendered once, offline, in four takes (the same synthesis through the same chain, so it
  // sounds the same; each take its own roll of the dice), then played as a buffer: a source, a gain and a panner (and its send
  // to the room), ~5 nodes instead of ~25-40. Its first call plays live while the takes render. Two of one action in the same
  // instant play once, a little louder; past eight of one at once, the oldest fades out.
  const q10 = (x) => Math.round(x * 10) / 10;
  const big = (o, set) => (set === 'c' ? { big: !!o.big } : {}); // (only the old prop breaks get bigger)
  const HOT = { scrape_wood: 0, scrape_clay: 0, scrape_metal: 0, scrape_tile: 0, scrape_stone: 0, roll_wood: 0, roll_clay: 0, roll_metal: 0, roll_tile: 0, roll_stone: 0, town_glass: 0, town_metal: 0, town_stone: 0, town_collapse: 0, town_pressure: 0, // the action → what its sound depends on besides the pan (applied live), in the set that's playing; 0 = nothing
    pistolShot: 0, breakerShot: 0, shot_akimbo: 0, shot_shotgun: 0, shot_double: 0, shot_drum: 0, shot_howitzer: 0, blastBoost: 0, shot_sniper: 0, shotgunPump: 0, sniperBolt: 0, dryFire: 0,
    shotHit: 0, shotWall: 0, ricochet: 0, gunWhip: 0, whipHit: 0, gunKick: 0, kickHit: 0, // (the gun's own: always the new set, which ignores the power)
    enemyStep: 0, enemyDash: 0, glintEnemy: (o) => ({ heavy: !!o.heavy }),
    chip_wood: 0, chip_clay: 0, chip_metal: 0, chip_tile: 0, chip_stone: 0, break_stone: 0, break_wood: big, break_clay: big, break_metal: big, break_tile: big,
  };
  // How many of one sound may start together before the rest fold into it (louder): a burst of nine pellets is three voices, but two
  // enemies cut in the same instant, or on the next frame of a 120 Hz screen, are both heard (2026-10-03, the user: "it also doesnt
  // have as many sounds as it used to I feel like": every repeat inside 12 ms had played once). An enemy's tell is never folded:
  // each one is a read.
  const TAKES = 6, SPAN = 1.5, MAXV = 8, SAME = 0.025, BURST = { glintEnemy: 99, enemyBlock: 4, shotHit: 3, ricochet: 2, shotWall: 2 }, BURST0 = 3;
  const baked = new Map(), voices = new Map(), lastAt = new Map(); let bakeCap = null, bakeQ = [], bakeBusy = false, bakes = 0, bakeMs = 0;
  // The takes of one sound, rendered offline into five stereo captures: dry to sfx, dry to world, the room's send, the old verb's
  // send, and the slap off the buildings (it goes to sfx, but it's echo: it follows the Echo setting). Each take is made at its own
  // moment of the render (the render pauses there), so its chain is as fresh as a live one: built ahead and left waiting, a
  // compressor starts a take 1 dB louder than live (measured 2026-10-02), and the slap baked at full echo was 2 dB over.
  const PARTS = 5;
  let bakeSeed = 20261002; const bakeRnd = () => { bakeSeed = (bakeSeed * 48271) % 2147483647; return bakeSeed / 2147483647; };
  function bakeOne(key, make) {
    const sr = ctx.sampleRate, L = Math.round(SPAN * sr), off = new OfflineAudioContext(PARTS * 2, L * TAKES, sr), mg = off.createChannelMerger(PARTS * 2); mg.connect(off.destination);
    const capt = (i) => { const g = off.createGain(), sp = off.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; g.connect(sp); sp.connect(mg, 0, i * 2); sp.connect(mg, 1, i * 2 + 1); return g; };
    const C = { sfx: capt(0), world: capt(1), roof: capt(2), verb: capt(3), slap: capt(4), unsafe: false, threw: false }, B = baked.get(key), t0 = performance.now();
    const take = () => { // one take, now, on the offline graph, rolling its own dice (a bake runs whenever the render pauses: it
      // mustn't draw from the game's random numbers, or the headless check's repeat runs would differ by how fast the machine is)
      const live = { ctx, sfx, world, verbSend, force, trimDb, wetK }, st = window.setTimeout, mr = Math.random;
      ctx = off; sfx = C.sfx; world = C.world; verbSend = C.verb; force = true; bakeCap = C; wetK = 1; Math.random = bakeRnd; window.setTimeout = () => { C.unsafe = true; return 0; }; // a sound that schedules more later can't be baked
      try { make(); } catch (e) { C.threw = true; } finally { ({ ctx, sfx, world, verbSend, force, trimDb, wetK } = live); bakeCap = null; window.setTimeout = st; Math.random = mr; }
    };
    take();
    for (let k = 1; k < TAKES; k++) off.suspend((k * L) / sr).then(() => { take(); off.resume(); });
    return off.startRendering().then((buf) => {
      if (C.threw || C.unsafe) { B.state = 'live'; return; }
      const list = [];
      for (let k = 0; k < TAKES; k++) {
        const parts = []; let dur = 0;
        for (let p = 0; p < PARTS; p++) {
          const a = buf.getChannelData(p * 2).subarray(k * L, (k + 1) * L), b = buf.getChannelData(p * 2 + 1).subarray(k * L, (k + 1) * L);
          let last = -1, peak = 0; for (let i = 0; i < L; i++) { const v = Math.max(Math.abs(a[i]), Math.abs(b[i])); if (!(v < 50)) { B.state = 'live'; return; } if (v > peak) peak = v; if (v > 3e-5) last = i; }
          if (peak < 1e-4) continue; // nothing went this way
          if (last > L - sr * 0.05) { B.state = 'live'; return; } // still ringing at the end of its stretch: too long to bake
          const n = last + Math.round(sr * 0.01), ab = ctx.createBuffer(2, n, sr); ab.copyToChannel(a.slice(0, n), 0); ab.copyToChannel(b.slice(0, n), 1);
          parts.push({ p, buf: ab }); dur = Math.max(dur, n / sr);
        }
        // a send that's only the dry sound turned down (the new set's room, an old sound's single verb) keeps a level, not a copy
        const dry = parts.filter((q) => q.p < 2);
        if (dry.length === 1) for (const w of parts) {
          if (w.p !== 2 && w.p !== 3) continue; let xy = 0, xx = 0, yy = 0; const d0 = dry[0].buf, n = Math.min(d0.length, w.buf.length);
          for (let c = 0; c < 2; c++) { const x = d0.getChannelData(c), y = w.buf.getChannelData(c); for (let i = 0; i < n; i++) { xy += x[i] * y[i]; xx += x[i] * x[i]; yy += y[i] * y[i]; } }
          const k = xy / (xx || 1), res = yy - 2 * k * xy + k * k * xx; // what's left of the send after taking k times the dry away
          if (yy > 0 && res / yy < 1e-4 && w.buf.length <= d0.length + 8) { w.k = k; w.buf = null; }
        }
        if (parts.length) list.push({ parts, dur });
      }
      if (!list.length) { B.state = 'live'; return; }
      B.takes = list; B.state = 'ready'; bakes++; bakeMs += performance.now() - t0;
    }).catch(() => { B.state = 'live'; });
  }
  let bakeWait = [];
  function pumpBakes() { // one at a time, so a burst of new sounds never renders all at once
    if (bakeBusy || !ctx || ctx instanceof OfflineAudioContext) return;
    if (!bakeQ.length) { const w = bakeWait; bakeWait = []; for (const f of w) f(); return; }
    const [key, make] = bakeQ.shift(); bakeBusy = true;
    bakeOne(key, make).then(() => { bakeBusy = false; pumpBakes(); });
  }
  // A take played: its dry parts through a panner to their bus, its sends to the room (scaled by the Echo setting, as live)
  function playTake(name, B, pan, wet) {
    const t = now(), n = B.takes.length; let k = Math.floor(Math.random() * n); if (n > 1 && k === B.last) k = (k + 1) % n; B.last = k;
    const T = B.takes[k], j = ctx instanceof OfflineAudioContext ? 1 : Math.pow(10, (Math.random() * 2 - 1) * 0.06), v = { end: t + T.dur + 0.02, gs: [], ss: [], g0: 1 }; // j: ±1.2 dB in play, so no two in a row land the same (offline renders, the checks and the Lab, play takes exactly) // played at its own rate: any other speed is resampled, and the browser's resampling dulls the top (a glint lost 0.6 dB)
    let src0 = null;
    for (const { p, buf, k } of T.parts) {
      const g = ctx.createGain(); g.gain.value = (p >= 2 ? wet * (buf ? 1 : k) : 1) * j; let s = null;
      if (buf) { s = ctx.createBufferSource(); s.buffer = buf; s.connect(g); s.start(t); v.ss.push(s); if (p < 2) src0 = s; }
      else if (src0) src0.connect(g); // the send fed from the dry take
      g.connect(p === 0 ? out('sfx', pan) : p === 1 ? out('world', pan) : p === 2 ? roof() : p === 3 ? verbSend : sfx); v.gs.push(g);
    }
    let vs = voices.get(name); if (!vs) voices.set(name, (vs = []));
    for (let i = vs.length - 1; i >= 0; i--) if (vs[i].end < t) vs.splice(i, 1);
    if (vs.length >= MAXV) { const o = vs.shift(); for (const g of o.gs) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.006); } for (const s of o.ss) s.stop(t + 0.05); } // the oldest fades
    vs.push(v); return v;
  }
  // how a hot sound is made live: a registry action (its set, its level trim, the room at the Echo setting) or a plain call
  function liveOf(name, set) {
    if (set === 'f') return HOT_FN_SRC[name];
    const e = SFX[name]; if (set === 'c') return (p) => e[0](p);
    return (p) => { trimDb = TRIM[name] || 0; wetK = bakeCap ? 1 : Settings.get('sfxSpace'); try { e[1](p); } finally { trimDb = 0; wetK = 1; } };
  }
  function entry(name, set, prm) {
    const key = name + '|' + set + '|' + JSON.stringify(prm); let B = baked.get(key);
    if (!B) { baked.set(key, (B = { state: 'queued', takes: null, last: -1 })); const live = liveOf(name, set); bakeQ.push([key, () => live(Object.assign({}, prm, { pan: 0 }))]); pumpBakes(); }
    return B;
  }
  // Every hot sound comes through here: the same instant twice plays once, louder; baked if it's ready, live (and baking) if not.
  let hotCtx = null;
  function hot(name, set, o, norm) {
    if (hotCtx !== ctx) { lastAt.clear(); voices.clear(); hotCtx = ctx; } // times are per context (the offline renders have their own clock)
    const t = now(); let L = lastAt.get(name);
    if (!L || t - L.t >= SAME) lastAt.set(name, (L = { t, n: 0, v: null })); // a new moment for this sound
    if (L.n >= (BURST[name] ?? BURST0)) { if (L.v && L.v.g0 < 1.6) { L.v.g0 *= 1.15; for (const g of L.v.gs) g.gain.value *= 1.15; } return; } // past the burst: folded in, louder
    L.n++;
    const B = entry(name, set, norm ? norm(o, set) : {});
    if (B.state === 'ready') { L.v = playTake(name, B, o.pan || 0, set === 'n' ? Settings.get('sfxSpace') : 1); return; }
    L.v = null; liveOf(name, set)(o);
  }
  const baking = () => !!bakeCap || Settings.get('bakeSfx') === false;
  // ── the deep kit's sounds (CS-228). The user, 2026-10-09, on the booth: "I love the new sounds, especially the sound through air,
  // THIS, this is the depth I was looking for"; then, of takes A, B and C: "After extensive testing I like B the most". So take B
  // (Fable's, js/deep-b.js) is the swing, the hit, the landing and the enemy's death (A and C deleted). Each is rendered once into
  // a few takes (js/deepkit.js computes the samples), one take per idle moment so no frame waits on it, and played as a buffer; until
  // a sound's takes exist, today's plays. Each is matched to how loud today's sounds (the loudest 400 ms, K-weighted, through this
  // chain: Deep.loudK, measured 2026-10-09), so a pick is about the sound, not the level; the swing then 5 dB over it (the user, trying
  // it: "they are a bit too quite?": matched, its softer start, the air building, read quieter than today's crack)
  // name → the variants to render (each its arguments and takes), which one a call wants, today's loudness for it (linear)
  const DEEP = {
    swing: { vs: [0, 1, 2, 3, 4].map((c) => ({ o: { cut: c, power: 1 }, n: 2 })), pick: (o) => (o.c || 0) % 5, ref: () => 0.00786 * 1.78, k: (o) => Math.sqrt(clamp(o.p || 1, 0.5, 2)) },
    hit: { vs: [{ o: { power: 1 }, n: 4 }, { o: { power: 2.2 }, n: 3 }], pick: (o) => ((o.power || 1) >= 1.5 ? 1 : 0), ref: (v) => (v ? 0.03879 : 0.0224), k: (o) => (o.seq ? 0.5 : 1), at: (o) => (o.seq || 0) * 0.014 },
    land: { vs: [12, 20, 30].map((v) => ({ o: { v }, n: 2 })), pick: (o) => (o.v < 16 ? 0 : o.v < 25 ? 1 : 2), ref: (v) => [0.00157, 0.00251, 0.00312][v] },
    enemyDeath: { vs: [{ o: {}, n: 4 }], pick: () => 0, ref: () => 0.01601, world: true },
    // Vee's own, for her motion pass (js/deep-vee.js; the Vee motion session's request, CS-207): `own` plays whatever the Sounds option
    // says (these had no sound before). Levels against their nearest kin today: the draw a sword flick's (0.0057) and a little over,
    // the sheathe the sheath's (0.0162), the throw the swing's (with its 5 dB), the impale a strong hit's, the catch under a hit
    bladeGrow: { own: 'vee_grow', vs: [{ o: { k: 0.4 }, n: 2 }, { o: { k: 1 }, n: 2 }], pick: (o) => ((o.k ?? 1) < 0.6 ? 0 : 1), ref: (v) => (v ? 0.018 : 0.0135) },
    // (the shrink, the grow's pair (the Vee session, 2026-10-09): under the swing (0.014), twice a six-cut string)
    bladeShrink: { own: 'vee_shrink', vs: [{ o: { k: 0.4 }, n: 2 }, { o: { k: 1 }, n: 2 }], pick: (o) => ((o.k ?? 1) < 0.6 ? 0 : 1), ref: (v) => (v ? 0.008 : 0.006) },
    // (the zanshin, its burst, the launch: the Vee session, 2026-10-10. The zanshin sings under a hit, its burst under that; the launch
    // sits on top of rushLevel and rushHum, bigger with the charge)
    zanshin: { own: 'vee_zanshin', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.012 },
    zanshinBurst: { own: 'vee_zanshinBurst', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.006 },
    rushBurst: { own: 'vee_rushBurst', vs: [{ o: { k: 0.4 }, n: 2 }, { o: { k: 1 }, n: 2 }], pick: (o) => ((o.k ?? 1) < 0.6 ? 0 : 1), ref: (v) => (v ? 0.025 : 0.015) },
    // (the impale and the knife flurry, the Vee session 2026-10-10: the lunge a strong push; the drills under a hit, rising, the last the
    // heaviest; the knife's whips under the katana's swing (0.014), the falling backhand the heaviest)
    impaleLunge: { own: 'vee_impaleLunge', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.02 },
    impaleDrill: { own: 'vee_impaleDrill', vs: [1, 2, 3].map((n) => ({ o: { n }, n: 2 })), pick: (o) => clamp(Math.round(o.n || 1), 1, 3) - 1, ref: (v) => [0.016, 0.018, 0.026][v] },
    knifeCut: { own: 'vee_knifeCut', vs: [0, 1, 2, 3, 4].map((n) => ({ o: { n }, n: 2 })), pick: (o) => clamp(Math.round(o.n || 0), 0, 4), ref: (v) => (v === 4 ? 0.012 : 0.008) },
    bladeThrow: { own: 'vee_throw', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.014 },
    bladeImpale: { own: 'vee_impale', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.03879 },
    bladeCatch: { own: 'vee_catch', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0134 },
    // (the draw and the sheathe brought well down, 2026-10-09: her idle draws them every ~8 s and the user heard "an extremely loud
    // screeching sound"; `soft` (an idle one) a whisper)
    vDraw: { own: 'vee_draw', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0045, k: (o) => (o.soft ? 0.35 : 1) },
    vSheathe: { own: 'vee_sheathe', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.006, k: (o) => (o.soft ? 0.35 : 1) },
    bladeDrag: { own: 'vee_drag', vs: [{ o: {}, n: 1 }], pick: () => 0, ref: () => 0.014, loop: true }, // (held by dragTick, never played by deepPlay)
    // the fight's everyday sounds, take B's way (js/deep-fight.js; the user, 2026-10-10: "rebuild as many sounds as you can in one pass in
    // B style"): always on, each matched to today's version's loudness (K-weighted through this chain, measured 2026-10-10)
    enemySwing: { own: 'f_enemySwing', always: true, world: true, vs: [{ o: { heavy: false }, n: 3 }, { o: { heavy: true }, n: 2 }], pick: (o) => (o.heavy ? 1 : 0), ref: (v) => (v ? 0.00397 : 0.00202) },
    enemyHit: { own: 'f_enemyHit', always: true, world: true, vs: [{ o: {}, n: 4 }], pick: () => 0, ref: () => 0.00324 },
    enemyBlock: { own: 'f_enemyBlock', always: true, world: true, vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0062, rate: (o) => Math.pow(1.12, Math.min(6, o.n || 0)) }, // (higher each block in a row: they're counting)
    stagger: { own: 'f_stagger', always: true, vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.04776 },
    glintEnemy: { own: 'f_glint', always: true, world: true, vs: [{ o: { heavy: false }, n: 3 }, { o: { heavy: true }, n: 2 }], pick: (o) => (o.heavy ? 1 : 0), ref: (v) => (v ? 0.03163 : 0.02143) },
    step: { own: 'f_step', always: true, vs: [{ o: { heavy: 0 }, n: 6 }, { o: { heavy: 1 }, n: 4 }], pick: (o) => ((o.heavy || 0) > 0.5 ? 1 : 0), ref: (v) => (v ? 0.002 : 0.00026) },
    jump: { own: 'f_jump', always: true, vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.00571 },
    doubleJump: { own: 'f_airJump', always: true, vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0193 },
    dash: { own: 'f_dash', always: true, vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.01697 },
    wallKick: { own: 'f_wallKick', always: true, vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.02666 },
    wallKickOff: { own: 'f_wallOff', always: true, vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.01978 },
    kneeHurt: { own: 'f_knees', always: true, vs: [{ o: { k: 0.35 }, n: 2 }, { o: { k: 0.8 }, n: 2 }], pick: (o) => ((o.k ?? 0.3) < 0.55 ? 0 : 1), ref: () => 0.01307 },
    block: { own: 'f_block', always: true, vs: [{ o: { heavy: false }, n: 3 }, { o: { heavy: true }, n: 2 }], pick: (o) => (o.heavy ? 1 : 0), ref: (v) => (v ? 0.02364 : 0.02171) },
    rust: { own: 'f_refuse', always: true, vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.00252 },
    hurt: { own: 'f_hurt', always: true, vs: [{ o: { big: false }, n: 3 }, { o: { big: true }, n: 2 }], pick: (o) => (o.big ? 1 : 0), ref: (v) => (v ? 0.03058 : 0.02368) },
    death: { own: 'f_death', always: true, vs: [{ o: {}, n: 2 }], pick: () => 0, ref: () => 0.1973, at: () => 0.13 }, // (after the hush that comes before it)
    killConfirm: { own: 'f_kill', always: true, vs: [{ o: {}, n: 4 }], pick: () => 0, ref: () => 0.00423 },
    bodyLand: { own: 'f_bodyLand', always: true, world: true, vs: [{ o: { k: 0.3 }, n: 2 }, { o: { k: 0.8 }, n: 2 }], pick: (o) => ((o.k ?? 0.5) < 0.55 ? 0 : 1), ref: () => 0.04007 },
    wheelHit: { own: 'f_wheelHit', always: true, vs: [{ o: { power: 0.8 }, n: 3 }, { o: { power: 2 }, n: 2 }], pick: (o) => ((o.power || 1) >= 1.5 ? 1 : 0), ref: (v) => (v ? 0.03972 : 0.01798) },
  };
  // (the levels, re-matched 2026-10-12, CS-230 ("definitely sounds better and more balanced across the board"). The refs above were matched on offline renders that
  // shaved a sound's start, up to 26 dB off its first 20 ms, so the shorter the sound the quieter it came out against the one it
  // replaced (the steps 19 dB, the hit 6). dB per variant, measured by `node dev/lab/report.mjs levels` (each against the sound it
  // replaced, through the chain on a settled compressor; the swing 5 dB over its old one, as meant). Vee's own aren't in it (nothing
  // came before them); the fight bed follows the hit, its level being set against a hit's)
  const LEVEL_FIX = { swing: [6.4, 6.2, 6.4, 6.4, 6.7], hit: [5.9, 3.2], land: [14.6, 14.5, 14.1], enemyDeath: [-2.5], enemySwing: [10.3, 6.4], enemyHit: [17.9], enemyBlock: [12.1], stagger: [1.7], glintEnemy: [9.6, 3.2], step: [19.6, 19], jump: [14.9], doubleJump: [9.7], dash: [7.9], wallKick: [6.2], wallKickOff: [7], kneeHurt: [9, 10.1], block: [6.9, 5.9], rust: [19.7], hurt: [4.3, 2.8], death: [3.3], killConfirm: [18.9], bodyLand: [2.4, 2.3], wheelHit: [8, 2.4] };
  const levelFix = (name, vi) => { const f = LEVEL_FIX[name]; return f ? Math.pow(10, (f[vi] ?? f[0]) / 20) : 1; }; // (always, since 2026-10-12: "definitely sounds better and more balanced")
  const DEEP_NAME = { swing: 'swing', hit: 'hit', land: 'land', enemyDeath: 'death' }, deepTakes = new Map(), deepLast = new Map(), deepN = {}, deepWant = new Set(), deepVoices = new Map(), deepLastT = new Map(); let deepQ = [], deepBusy = false;
  // Vee's own are rendered ahead when her motion pass is on (Try options), otherwise on their first call (that one call silent)
  const veeOn = () => typeof Variant !== 'undefined' && !!Variant.defs.veeMotion && Variant.get('veeMotion') !== 'off';
  const deepSet = () => (typeof Deep !== 'undefined' && Deep.DEFS.b_swing ? 'b' : null);
  // render the chosen set's takes, one per idle moment (a take is ~10-40 ms on a laptop)
  // the takes rendered off the main thread: a Web Worker built from the kit's and the recipes' own source (DeepKit, Deep.recipes), so the
  // game's frames never pay for them (one take per idle moment left them ~20 s behind the start, with a hitch at each). Where a worker
  // can't be made, the idle moments render them as before
  let deepW = null, deepWDead = false, deepJobN = 0; const deepJobs = new Map(), deepPend = new Map();
  function deepWorker() {
    if (deepW || deepWDead || typeof Worker === 'undefined' || typeof DeepKit !== 'function' || !Deep.recipes) return deepW;
    try {
      const src = `'use strict';\n${DeepKit.toString()}\nconst Deep = DeepKit();\n${Deep.recipes.map((f) => `Deep.recipe(${f.toString()});`).join('\n')}\n` +
        'onmessage = (e) => { const { id, recipe, take, o, rate } = e.data; try { const c = Deep.render(recipe, take, o, rate), loud = Deep.loudK(c.L, c.R, rate); postMessage({ id, L: c.L, R: c.R, loud }, [c.L.buffer, c.R.buffer]); } catch (err) { postMessage({ id, err: String(err) }); } };';
      deepW = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      deepW.onmessage = (e) => { const { id, L, R, loud, err } = e.data, j = deepJobs.get(id); deepJobs.delete(id); if (!j) return; if (err || !ctx) return j.fail(); const b = ctx.createBuffer(2, L.length, j.rate); b.copyToChannel(L, 0); b.copyToChannel(R, 1); j.done({ b, loud }); };
      deepW.onerror = () => { deepWDead = true; deepW = null; const js = [...deepJobs.values()]; deepJobs.clear(); js.forEach((j) => j.fail()); };
    } catch (e) { deepWDead = true; deepW = null; }
    return deepW;
  }
  const deepRender = (recipe, take, o, done, fail) => { const w = deepWorker(); if (!w) return false; const id = ++deepJobN; deepJobs.set(id, { done, fail, rate: ctx.sampleRate }); w.postMessage({ id, recipe, take, o, rate: ctx.sampleRate }); return true; };
  function deepPrepare(now = false) { // (now: render everything at once, for the checks: their clock is fixed, no idle moment comes)
    const set = deepSet(); if (!ctx || ctx instanceof OfflineAudioContext || typeof Deep === 'undefined') return;
    for (const [name, D] of Object.entries(DEEP)) { const s = D.own ? (D.always ? (deepOn() ? 'own' : null) : veeOn() || deepWant.has(name) ? 'own' : null) : deepOn() ? set : null; if (!s) continue;
      D.vs.forEach((V, vi) => { for (let i = 0; i < V.n; i++) { const key = `${s}|${name}|${vi}`; if (!deepTakes.has(key)) deepTakes.set(key, []); if (deepTakes.get(key).length + deepQ.filter((j) => j.key === key).length + (deepPend.get(key) || 0) < V.n) deepQ.push({ key, recipe: D.own || `${s}_${DEEP_NAME[name]}`, o: V.o, take: i }); } }); }
    if (now) { while (deepQ.length) { const j = deepQ.shift(); if (Deep.DEFS[j.recipe]) { const c = Deep.render(j.recipe, j.take, j.o, ctx.sampleRate); deepTakes.get(j.key).push({ b: Deep.toBuffer(ctx, c), loud: Deep.loudK(c.L, c.R) }); } } return; }
    if (deepWorker()) { while (deepQ.length) { const j = deepQ.shift(); if (!Deep.DEFS[j.recipe]) continue; deepPend.set(j.key, (deepPend.get(j.key) || 0) + 1);
        const off = () => deepPend.set(j.key, deepPend.get(j.key) - 1);
        deepRender(j.recipe, j.take, j.o, (r) => { off(); deepTakes.get(j.key).push(r); }, () => { off(); if (deepWDead) deepPrepare(); }); } return; }
    if (deepBusy || !deepQ.length) return; deepBusy = true;
    const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 40));
    // (as many takes as the idle moment has room for, at least one: one per moment left the takes ~20 s behind the start once take B
    // was always on, the game busy and an idle moment up to 0.4 s away; today's played meanwhile, Vee's own stayed silent)
    const step = (dl) => { do { const j = deepQ.shift(); if (!j) { deepBusy = false; return; }
        if (Deep.DEFS[j.recipe]) { const c = Deep.render(j.recipe, j.take, j.o, ctx.sampleRate), b = Deep.toBuffer(ctx, c); deepTakes.get(j.key).push({ b, loud: Deep.loudK(c.L, c.R) }); }
      } while (dl && dl.timeRemaining && !dl.didTimeout && dl.timeRemaining() > 12);
      idle(step); };
    idle(step);
  }
  // play one in place of today's sound; false when the option is off or its takes aren't ready (today's plays instead)
  function deepPlay(name, o = {}) {
    const D = DEEP[name]; if (!D || D.loop) return false; if ((!D.own || D.always) && !deepOn()) return false; const set = D.own ? 'own' : deepSet(); if (!set || bakeCap || !ctx || ctx instanceof OfflineAudioContext) return false;
    const vi = D.pick(o), T = deepTakes.get(`${set}|${name}|${vi}`); if (!T || !T.length) { if (D.own) deepWant.add(name); deepPrepare(); return false; }
    { const t0 = now(), V = (deepVoices.get(name) || []).filter((e) => e > t0), R = (deepLastT.get(name) || []).filter((s) => t0 - s < 0.04); if (V.length >= 6 || R.length >= 3) return true; R.push(t0); deepLastT.set(name, R); deepVoices.set(name, V); } // (three of a name in any 40 ms: a wheel through three at once is three sounds)
    const key = `${set}|${name}|${vi}`; let i = Math.floor(crand(0, T.length)); if (T.length > 1 && i === deepLast.get(key)) i = (i + 1) % T.length; deepLast.set(key, i); // (never the same take twice running)
    const tk = T[i], src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = tk.b; if (D.rate) src.playbackRate.value = D.rate(o); g.gain.value = D.ref(vi) / Math.max(1e-6, tk.loud) * (D.k ? D.k(o) : 1) * levelFix(name, vi);
    src.connect(g); g.connect(out(D.world ? 'world' : 'sfx', o.pan || 0)); src.start(now() + (D.at ? D.at(o) : 0)); deepVoices.get(name).push(now() + tk.b.duration / (D.rate ? D.rate(o) : 1)); deepN[name] = (deepN[name] || 0) + 1; return true;
  }
  // ── the fight bed (CS-228, js/deep-bed.js): pause → Try options → "Fight bed" (off, low, full). The redesigns the user sent never
  // stop (a fight within 20 dB of its loudest moment 86-99% of the time; ours 16-24%): this is the layer under the fight, the low field
  // of thumps and the air with its embers. Every fight sound adds to an energy that holds 1.5 s and then falls away over a few; a tell
  // (an enemy's glint, the sky's) ducks it so the tell stands clear; the room's last body and your death end it. It sits on the world
  // bus, so the parry's dip, Flow's muffle and the hush before a big hit take it too. Its two loops render once, in idle moments.
  const BED_ADD = { swing: 0.05, hit: 0.12, enemySwing: 0.08, enemyHit: 0.08, enemyDeath: 0.15, enemyBlock: 0.06, parry: 0.18, killConfirm: 0.1, hurt: 0.2 };
  const BED_DB = { low: -16, full: -10 }; // at full energy, under a plain hit's loudness (today's, K-weighted: 0.0224)
  let bed = null, bedE = 0, bedT = 0, bedLoops = null, bedBusy = false, bedTimer = 0;
  const bedMode = () => (typeof Deep !== 'undefined' && typeof Variant !== 'undefined' && Deep.DEFS.bed_low ? Variant.get('fightBed') : 'off');
  const bedNow = (t) => (t < bedT + 1.5 ? bedE : bedE * Math.exp(-(t - bedT - 1.5) / 1.2));
  function bedPrepare(sync = false) {
    if (bedLoops || (bedBusy && !sync) || bedMode() === 'off' || !ctx || ctx instanceof OfflineAudioContext) return; // (sync: the checks, whose clock never gives an idle moment, render it now even with one pending)
    const mk = (n) => { const c = Deep.render(n, 0, {}, ctx.sampleRate); return { b: Deep.toBuffer(ctx, c), loud: Deep.loudK(c.L, c.R) }; };
    if (sync) { bedLoops = [mk('bed_low'), mk('bed_air')]; return; }
    if (deepWorker()) { bedBusy = true; const got = [];
      const one = (n, i) => deepRender(n, 0, {}, (r) => { got[i] = r; if (got[0] && got[1] && !bedLoops) { bedLoops = got; bedBusy = false; } }, () => { bedBusy = false; });
      one('bed_low', 0); one('bed_air', 1); return; }
    const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 600 }) : setTimeout(f, 60)); bedBusy = true;
    idle(() => { const a = mk('bed_low'); idle(() => { if (!bedLoops) bedLoops = [a, mk('bed_air')]; bedBusy = false; }); });
  }
  // (test hooks, 2026-10-12, for dev/lab/mask.js: a deep take, and the fight bed at a mode and an energy, played into whatever context is
  // current (an offline render's too) at the level deepPlay and bedAdd give them. They change no sound; nothing in the game calls them)
  const offTakes = new Map(), offTake = (recipe, take, o) => { const k = `${recipe}|${take}|${JSON.stringify(o)}|${ctx.sampleRate}`; let c = offTakes.get(k); if (!c) offTakes.set(k, (c = Deep.render(recipe, take, o, ctx.sampleRate))); return c; };
  function _deepOff(name, o = {}, take = 0, force = false) { // (force: whatever the Sounds option says, as the levels tool measures it)
    const D = DEEP[name]; if (!D || D.loop || typeof Deep === 'undefined' || (!force && (!D.own || D.always) && !deepOn())) return false; const vi = D.pick(o), V = D.vs[vi], recipe = D.own || `${deepSet()}_${DEEP_NAME[name]}`; if (!Deep.DEFS[recipe]) return false;
    const c = offTake(recipe, take % V.n, V.o), src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = Deep.toBuffer(ctx, c); if (D.rate) src.playbackRate.value = D.rate(o);
    g.gain.value = D.ref(vi) / Math.max(1e-6, Deep.loudK(c.L, c.R)) * (D.k ? D.k(o) : 1) * levelFix(name, vi); src.connect(g); g.connect(out(D.world ? 'world' : 'sfx', o.pan || 0)); src.start(now() + (D.at ? D.at(o) : 0)); return true;
  }
  function _bedOff(mode, E = 1) {
    if (!BED_DB[mode] || typeof Deep === 'undefined' || !Deep.DEFS.bed_low) return false; const top = Math.pow(10, BED_DB[mode] / 20) * Math.pow(E, 0.7);
    ['bed_low', 'bed_air'].forEach((n, i) => { const c = offTake(n, 0, {}), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = Deep.toBuffer(ctx, c); s.loop = true;
      g.gain.value = [1, 0.6][i] * 0.0224 * levelFix('hit', 0) / Math.max(1e-6, Deep.loudK(c.L, c.R)) * top; s.connect(g); g.connect(out('world', 0)); s.start(now(), 0); }); return true;
  }
  function bedStop() { if (!bed) return; const t = now(); for (const s of bed.srcs) { try { s.stop(t + 0.05); } catch (e) { /* stopped */ } } bed = null; clearInterval(bedTimer); }
  function bedAdd(k) {
    const m = bedMode(); if (m === 'off') { bedStop(); return; } if (!ctx || ctx instanceof OfflineAudioContext || bakeCap) return; if (!bedLoops) { bedPrepare(); return; }
    const t = now(); bedE = Math.min(1, bedNow(t) + k); bedT = t;
    if (!bed) { // two loops, each matched to a hit's loudness (the air under the low), into the level and the duck, onto the world bus
      const lvl = ctx.createGain(), duck = ctx.createGain(); lvl.gain.value = 0; lvl.connect(duck); duck.connect(out('world', 0));
      const srcs = bedLoops.map((L, i) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = L.b; s.loop = true; g.gain.value = [1, 0.6][i] * 0.0224 * levelFix('hit', 0) / Math.max(1e-6, L.loud); s.connect(g); g.connect(lvl); s.start(t, crand(0, L.b.duration)); return s; });
      bed = { lvl, duck, srcs }; clearInterval(bedTimer); bedTimer = setInterval(() => { if (!bed || bedNow(now()) < 0.01 || bedMode() === 'off') bedStop(); }, 3000); }
    const p = bed.lvl.gain, top = Math.pow(10, BED_DB[m] / 20); p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(top * Math.pow(bedE, 0.7), t + 0.25); p.setTargetAtTime(0, t + 1.5, 1.2);
  }
  function bedTell() { if (!bed) return; const t = now(), d = bed.duck.gain; d.cancelScheduledValues(t); d.setValueAtTime(d.value, t); d.linearRampToValueAtTime(0.15, t + 0.04); d.setTargetAtTime(1, t + 0.6, 0.25); }
  function bedEnd(sec = 1.5) { if (!bed) return; const t = now(), p = bed.lvl.gain; bedE = 0; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0, t + sec); }
  const bedHook = (name, o) => { if (name === 'glintEnemy' || name === 'glintSky') return bedTell(); const k = BED_ADD[name]; if (k) bedAdd(name === 'hit' && (o.power || 1) >= 1.5 ? 0.2 : k); };
  // the blade's tip dragging on stone (Vee's knee slide; veemove.js calls it every ~0.1 s while it drags): a loop held while the calls
  // come, its level and its top following the speed, let go 0.16 s after the last
  let drag = null;
  function dragTick(o) {
    if (!ctx || ctx instanceof OfflineAudioContext || bakeCap || typeof Deep === 'undefined') return; const T = deepTakes.get('own|bladeDrag|0');
    if (!T || !T.length) { deepWant.add('bladeDrag'); deepPrepare(); return; }
    const t = now(), v = clamp(o.v || 8, 0, 30), k = Math.pow(clamp((v - 2) / 14, 0, 1), 0.8);
    // (a guard, 2026-10-09: a stuck trigger held it on under Vee standing still, the user's "extremely loud screeching sound". A real
    // knee slide never drags 4 s: past that it fades and stays silent until the calls pause half a second)
    if (drag && t - drag.last > 0.5) { drag.since = t; drag.blocked = false; }
    if (drag && (drag.blocked || t - drag.since > 4)) { if (!drag.blocked) { drag.blocked = true; const q = drag.g.gain; q.cancelScheduledValues(t); q.setTargetAtTime(0, t, 0.15); } drag.last = t; return; }
    if (!drag) { const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = T[0].b; src.loop = true; lp.type = 'lowpass'; lp.Q.value = 0.5; g.gain.value = 0;
      src.connect(lp); lp.connect(g); g.connect(out('sfx', 0)); src.start(t, crand(0, T[0].b.duration)); drag = { src, lp, g, base: DEEP.bladeDrag.ref() / Math.max(1e-6, T[0].loud), last: t, since: t, blocked: false };
      const watch = setInterval(() => { if (!drag || now() - drag.last > 1) { if (drag) { try { drag.src.stop(); } catch (e) { /* stopped */ } drag = null; } clearInterval(watch); } }, 500); }
    drag.last = t; const p = drag.g.gain; p.cancelScheduledValues(t); p.setTargetAtTime(drag.base * (0.25 + 0.75 * k), t, 0.03); p.setTargetAtTime(0, t + 0.16, 0.05);
    drag.lp.frequency.setTargetAtTime(1800 + 4200 * k, t, 0.05); deepN.bladeDrag = (deepN.bladeDrag || 0) + 1;
  }
  function say(name, o = {}) {
    if (!ok()) return; if (name === 'bladeDrag') return dragTick(o); bedHook(name, o); if (deepPlay(name, o)) return; const e = SFX[name]; if (!e) return; const classic = classicOn() && !OWN.has(name);
    if (name in HOT && !baking()) return hot(name, classic ? 'c' : 'n', o, HOT[name]);
    if (classic) return e[0](o);
    trimDb = TRIM[name] || 0; wetK = Settings.get('sfxSpace'); try { e[1](o); } finally { trimDb = 0; wetK = 1; }
  }
  // the plain calls a fight makes many times a second (the enemy's own hit, death, block, swing), through the same door
  const HOT_FN = { enemyHit: 0, enemyDeath: 0, enemyBlock: (o) => ({ n: Math.min(6, o.n || 0) }), enemySwing: (o) => ({ heavy: !!o.heavy }) };
  const HOT_FN_SRC = {};
  function hotFn(name, fn) { HOT_FN_SRC[name] = fn; const norm = HOT_FN[name]; return function (o = {}) { if (!ok()) return; bedHook(name, o || {}); if (deepPlay(name, o || {})) return; if (baking()) return fn(o); return hot(name, 'f', o || {}, norm); }; }
  // Baked ahead (Clyde chosen, a fight starting), so even the first shots are cheap. Resolves when the queue is empty.
  function prebake(names) {
    if (!ctx || ctx instanceof OfflineAudioContext || Settings.get('bakeSfx') === false) return Promise.resolve();
    for (const n of names) {
      if (n in HOT && SFX[n]) { const set = classicOn() && !OWN.has(n) ? 'c' : 'n'; entry(n, set, HOT[n] ? HOT[n]({}, set) : {}); }
      else if (n in HOT_FN && HOT_FN_SRC[n]) entry(n, 'f', HOT_FN[n] ? HOT_FN[n]({}, 'f') : {});
    }
    return new Promise((res) => { bakeWait.push(res); pumpBakes(); });
  }
  const GUN_SOUNDS = ['pistolShot', 'breakerShot', 'shot_akimbo', 'shot_shotgun', 'shot_double', 'shot_drum', 'shot_howitzer', 'blastBoost', 'shot_sniper', 'shotgunPump', 'sniperBolt', 'dryFire', 'shotHit', 'shotWall', 'ricochet', 'gunWhip', 'whipHit', 'gunKick', 'kickHit'];
  const FIGHT_SOUNDS = ['enemyHit', 'enemyDeath', 'enemyBlock', 'enemySwing', 'enemyStep', 'enemyDash', 'glintEnemy', 'chip_stone', 'chip_tile', 'break_wood', 'break_clay', 'break_tile'];
  function _takes(key) { const B = baked.get(key); return B && B.takes; }
  function _bakeList() { const o = []; for (const [k, B] of baked) o.push([k, B.state, B.takes ? +Math.max(...B.takes.map((T) => T.dur)).toFixed(2) : 0, B.takes ? B.takes[0].parts.map((p) => p.p + (p.buf ? '' : '~')).join('') : '']); return o; }
  function bakeStats() { let ready = 0, live = 0, bytes = 0; for (const B of baked.values()) { if (B.state === 'ready') { ready++; for (const T of B.takes) for (const p of T.parts) bytes += p.buf ? p.buf.length * 8 : 0; } else if (B.state === 'live') live++; } return { ready, live, queued: bakeQ.length, bakes, ms: Math.round(bakeMs), mb: +(bytes / 1048576).toFixed(1) }; }

  function _force(v) { force = v; }
  function setMuted(m) { muted = m; if (master) master.gain.value = m || away ? 0 : Settings.get('volume'); }
  function setVolume(v) { Settings.set('volume', v); if (master && !muted && !away) master.gain.value = v; }

  // The building blocks, for the Sound Lab (dev/lab/sound.js): it runs a copy of any sound, or a new one, against these
  // so what it makes pastes straight into this file. Read-only; nothing here changes a sound (Q44).
  const _kit = {
    now, out, env, tone, noise, ring, sub, crack, chirp, tail, crackle, flange, jet, swell, explode, scrape, steelRing, cut, distCurve, makeNoise, bus, modal, thump, snap, crunch, grit, air, slap, roar, MAT, bus2, roof, swish, cloth, gas, scuff, vary, SFX,
    get ok() { return ok; }, get ctx() { return ctx; }, get white() { return white; }, get pink() { return pink; }, get brown() { return brown; },
    get hardCurve() { return hardCurve; }, get softCurve() { return softCurve; }, get sfx() { return sfx; }, get world() { return world; }, get verbSend() { return verbSend; },
    RING_R, RING_A, RING_D, CUTS, CUT_VOICE, BPM,
  };
  let musicBus = null;
  function musicIn() { if (!ctx || ctx instanceof OfflineAudioContext) return null; if (!musicBus) { musicBus = ctx.createGain(); musicBus.connect(master); } return musicBus; }
  return {
    get ctx() { return ctx; }, musicIn,
    // (for the UI session's js/uisound.js, 2026-10-10: its sounds through the same master, volume, mute and duck; and the combat pulse's
    // clock for a HUD that breathes on the beat, visual only, never input)
    // any deep recipe's take, rendered in the worker (or here, if there's none): resolves { b: AudioBuffer, loud } (the UI session's sounds)
    renderTake: (recipe, take = 0, o = {}) => new Promise((res, rej) => { if (!ctx || typeof Deep === 'undefined' || !Deep.DEFS[recipe]) return rej(new Error('no such take: ' + recipe));
      if (!deepRender(recipe, take, o, res, () => rej(new Error('render failed: ' + recipe)))) { const c = Deep.render(recipe, take, o, ctx.sampleRate); res({ b: Deep.toBuffer(ctx, c), loud: Deep.loudK(c.L, c.R) }); } }),
    uiOut: () => (ctx ? out('sfx', 0) : null), pulseClock: () => ({ beat: BEAT, step: stepN, at: nextStep, tier: pulseTier }),
    init, deepPrepare, bedPrepare, get bedStats() { return { ready: !!bedLoops, on: !!bed, energy: +bedNow(now()).toFixed(3) }; }, get deepStats() { let ready = 0; for (const T of deepTakes.values()) ready += T.length; return { ready, queued: deepQ.length + [...deepPend.values()].reduce((a, b) => a + b, 0), worker: !!deepW, played: { ...deepN } }; }, _force, _measure, _render, _renderTimeline, _kit, _deepOff, _bedOff, get DEEP() { return DEEP; }, bakeStats, _bakeList, _takes, prebake, GUN_SOUNDS, FIGHT_SOUNDS, setPulse, get started() { return started; }, get muted() { return muted; }, setMuted, setVolume, now,
    muffle, unmuffle, hush, tickAmbience, taiko, restoreMix, guard, get restores() { return restores; }, get stalls() { return stalls; }, get heals() { return heals; }, _healMaster: () => healMaster(),
    parry, whiff, rust, block, swing, slashHit, chargeTick, iaiRelease, delayedCut, mercyCut, mercyRelease, mercyFall, brutalTear, wheelGround, waveRoll,
    hurt, breakCharge, death, glint, enemySwing: hotFn('enemySwing', enemySwing), gunshot, barrageCharge, reflect, enemyHit: hotFn('enemyHit', enemyHit), stagger, enemyDeath: hotFn('enemyDeath', enemyDeath),
    thunderWarn, thunder, explosion, whistle, debrisBreak, rumble, beamCharge, beamFire, fireball,
    step, jump, land, dash, flip, wallKick, dodgeRead, flowEnd,
    wind, rushLaunch, rushBurn, rushLost, rushHum, rushBreak, jumpTier, jumpLaunch, dashTear, slideStart, slideScrape, diveSwell, slam, jet, chirp, flange, explode, diveDrone,
    parryMedium, parryHeavy, ricochet, cleave, beamGrind, beamTick, zap, cleaveGround, starSwing, starBlast, thunderHum, thunderclap, thunderRoll, sheathClick, flashTick, cut, groundSlam, bladeBeam, setAmbience, mendTick, partner, partnerDown, inStep, pierceTell, boltAction, enemyBlock: hotFn('enemyBlock', enemyBlock), deflected, guardCounter, abilityOpen, abilityTick, abilityBegin, abilityPour, abilityHeal, abilityRevive, abilityShield, abilityLance, abilityLaunch, abilitySurge, airLunge, flyerDown, grappleReel, titleCut, kneeLand, postureBreak, killConfirm, lastKill, dropBoom, gasBurst, lift, sonicBoom, cloudPass, apex, grappleMiss, grappleStow, grappleDry, lockOn, lockSwitch, yank, finisherBeat, finisherKill, reviveUp, merged, bossFelled, jackpot, sniperShot, emberFall, coverClang,
    starChord, starHum, kaguraSlash, dragonCoil, kaguraSun2, dragon2, dragonCrash2, flameBed, dip, starCommand, starIgnite, starPillar, starWhistle, starBeam, starShimmer, grappleFire, grappleAttach, grappleRelease, grappleFail, diveStart, diveImpact, waveBoom,
    gatherStart, gatherTick, gatherStop, releaseLevel, release, releaseSlash, tierUp, waveStart, ui,
    elimBlink, elimCut, elimRaise, elimSlam, elimBuild, elimRush, elimCue, strain, strainHold, streakStatic, streakVoid, streakHalo, lightSpray, lightTag, chainLeg,
    say, get SFX() { return SFX; },
  };
})();
