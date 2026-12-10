// ─── Counterstance · synthesized sound ───────────────────────────────────────
// Everything is generated at runtime with WebAudio. No samples.
// Two buses: `sfx` (the player's own sounds — never muffled) and `world`
// (enemies, weather, ambience) which runs through a low-pass that closes during
// Flow and Release so the player's answers cut through a hushed world.
'use strict';

const Sound = (() => {
  let ctx = null;
  let ceil = null, master, comp, limiter, sfx, world, worldLP, verb, verbSend, duck, bed, amb; // (bed: the music, amb: the ambience, each dipped by the mix: duckMix)
  let white, pink, brown, verbBuf = null, exciter = null, probe = null, probeBuf = null;
  let rainNode = null, rainGain = null, droneGain = null, ambLevel = null, ambUnder = null, stormG = null; // (ambLevel: Settings → Ambience over every bed; ambUnder: the duck under the music, after it; stormG: the storm's own, crossfaded by Ambience)
  let started = false;
  // Claude's own browser pane (its user agent says "Claude/"): always silent, focused or not (the user, 2026-10-13: "the Claude in
  // built browsers blast volume at max ... I don't need to hear it, keep it all to yourself"). ?sound=1 in the address to hear it
  // there. The agents' own listening (dev/lab, the checks) runs in headless Chromium, which this doesn't touch.
  const AGENT_PANE = AGENT && !agentWants('sound'); // (util.js: the agents' profile)
  let muted = false, away = AGENT_PANE;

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
  // An odd length with its middle point at exactly 0 (CS-050, FB-893, 2026-10-16): a shaper reads silence at the curve's middle, and
  // with 2048 points that fell between two of them, so a finished sound's shaper put out a constant offset forever, and it and every
  // node after it (the filter, the compressor, the panner, the rooftops' send) never went quiet and never stopped. Each hit and shot
  // left one running: twenty shotgun blasts cost the audio thread ~100 ms a second of render, for good, until a phone's audio choked
  // while its frames held. Silence in is silence out now, and a finished chain stops (dev/scenarios/wave-audio.js; the check soundLeak).
  function mkCurve(k) {
    const n = 2049, c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return c;
  }
  let hardCurve, softCurve;

  // never throws: init() runs on every press, from the stick, the title's Tap to start and Game.start, and a phone's audio failing must not cost
  // a stranger the game (2026-10-14, after two strangers from the trailer: "couldn't move")
  function init() { try { initAudio(); } catch (e) { if (!init.told) { init.told = true; console.warn('Sound.init', e); } } }
  function initAudio() {
    // iOS gives a web page the 'ambient' audio session, which the silent switch mutes: on a phone set to silent the whole game
    // was quiet (the user, 2026-10-05: "with silent mode on iPhone makes no sound"). 'playback' keeps it playing; Settings →
    // Audio → "Mute with the silent switch" gives the switch back (and lets other apps' music mix in). init() runs on every
    // press, so a change applies at once. (Safari 16.4+; elsewhere navigator.audioSession doesn't exist.)
    try { if (navigator.audioSession) navigator.audioSession.type = Settings.get('silentMutes') ? 'ambient' : 'playback'; } catch (e) { /* not this browser */ }
    if (ctx) { if (ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    AudioWake.add(ctx); // (util.js: woken by the next finger lifting, on an iPhone)
    // Leaving the app stops the sound (the user, 2026-10-05: with the 'playback' session "it keeps playing after I exit the app
    // too"): hidden or put away, the audio sleeps; back on screen, it wakes.
    const sleep = () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); });
    window.addEventListener('pagehide', sleep);
    buildGraph();
    started = true;
    startAmbience();
    deepPrepare(); // (Vee's own sounds' takes, when her motion pass is on)
  }
  // The true-peak ceiling (QA's reel, 2026-11-08: through the curve the club still reached +0.7 dBTP and the fight +1.6, their samples at
  // -0.4 and -0.3 dBFS: a 4x curve overshoots as it comes back down to the clock's rate, and the peaks between samples go over again).
  // A look-ahead limiter on the audio thread: each sample's peak, between samples too (a 12-tap sinc read at the quarters), sets the gain it
  // needs to stay under -1.8 dBTP (-1.5 read -1.0 on ffmpeg's meter in a fight: its own reading between samples runs higher); that gain is the least over the next 1.5 ms, released over 60 ms and smoothed by a 1.5 ms average, so
  // it is already down when the peak arrives (the signal is held back 1.5 ms) and it bends no wave (no clipping, nothing added above).
  // While its module loads (a few ms, once per context) and where there are no worklets, the curve stands in.
  const TP_SRC = `class CsTp extends AudioWorkletProcessor {
  constructor() {
    super(); const L = Math.max(16, Math.round(sampleRate * 0.0015)); this.C = 0.813; this.L = L; this.N = L + 6; this.rel = 1 - Math.exp(-1 / (0.06 * sampleRate));
    this.dl = [new Float32Array(this.N), new Float32Array(this.N)]; this.di = 0; this.h = [new Float32Array(12), new Float32Array(12)]; this.hi = 0;
    this.gm = new Float32Array(L).fill(1); this.rb = new Float32Array(L).fill(1); this.gi = 0; this.rs = L; this.r = 1; this.ps = 0;
    this.K = [1, 2, 3].map((q) => { const f = q / 4, k = new Float32Array(12); let s = 0; for (let i = 0; i < 12; i++) { const t = i - 5 - f, w = 0.5 + 0.5 * Math.cos(Math.PI * t / 6.5); k[i] = (t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * w; s += k[i]; } for (let i = 0; i < 12; i++) k[i] /= s; return k; });
  }
  process(ins, outs) {
    const I = ins[0], O = outs[0]; if (!O || !O.length) return true; const n = O[0].length, K = this.K, L = this.L, N = this.N;
    for (let j = 0; j < n; j++) {
      let sp = 0; const hi = this.hi;
      for (let ch = 0; ch < 2; ch++) {
        const src = I && I.length ? I[ch] || I[0] : null; let x = src ? src[j] : 0; if (!Number.isFinite(x)) x = 0;
        const h = this.h[ch]; h[hi] = x; this.dl[ch][this.di] = x;
        let m = Math.max(Math.abs(h[(hi + 6) % 12]), Math.abs(h[(hi + 7) % 12]));
        for (let q = 0; q < 3; q++) { const k = K[q]; let v = 0; for (let i = 0; i < 12; i++) v += k[i] * h[(hi + 1 + i) % 12]; v = Math.abs(v); if (v > m) m = v; }
        if (m > sp) sp = m;
      }
      this.hi = (hi + 1) % 12;
      const pk = Math.max(sp, this.ps); this.ps = sp; this.gm[this.gi] = pk > this.C ? this.C / pk : 1;
      let g = 1; for (let i = 0; i < L; i++) if (this.gm[i] < g) g = this.gm[i];
      this.r = g < this.r ? g : this.r + (g - this.r) * this.rel;
      this.rs += this.r - this.rb[this.gi]; this.rb[this.gi] = this.r; this.gi = (this.gi + 1) % L;
      if (this.gi === 0) { let s = 0; for (let i = 0; i < L; i++) s += this.rb[i]; this.rs = s; }
      const a = Math.min(1, this.rs / L), o = (this.di + 1) % N;
      O[0][j] = this.dl[0][o] * a; if (O[1]) O[1][j] = this.dl[1][o] * a; this.di = o;
    }
    return true;
  }
}
registerProcessor('cs-tp', CsTp);`;
  let tpURL = null; const tpMods = new WeakMap();
  // the curve `sh` gives way to the limiter once its module is in (resolves true), or stays (false); renders await it, so they're exact
  function tpAttach(c, sh) {
    try {
      if (!c.audioWorklet || typeof AudioWorkletNode === 'undefined') return Promise.resolve(false);
      if (!tpURL) tpURL = URL.createObjectURL(new Blob([TP_SRC], { type: 'application/javascript' }));
      let p = tpMods.get(c); if (!p) { p = c.audioWorklet.addModule(tpURL).then(() => true, () => false); tpMods.set(c, p); }
      return p.then((ok) => { if (!ok) return false; try {
        const n = new AudioWorkletNode(c, 'cs-tp', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' });
        sh.disconnect(); sh.connect(n); n.connect(c.destination); sh.curve = null; sh.oversample = 'none'; sh._tpNode = n; return true; } catch (e) { return false; } });
    } catch (e) { return Promise.resolve(false); }
  }
  let ceilC = null;
  function ceilCurve() {
    if (ceilC) return ceilC; const n = 8193, a = 0.708, c = 0.841; ceilC = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, m = Math.abs(x); ceilC[i] = Math.sign(x) * (m <= a ? m : a + (c - a) * Math.tanh((m - a) / (c - a))); }
    return ceilC;
  }
  function buildGraph() {
    master = ctx.createGain(); master.gain.value = muted || away ? 0 : Settings.get('volume');
    duck = ctx.createGain(); duck.gain.value = 1;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.18;
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.attack.value = 0.001; limiter.release.value = 0.08;
    // the ceiling (QA's reel, 2026-11-07: the club's true peak +0.8 dBFS and the fight's +1.6, over full scale: the compressor-as-limiter lets
    // a fast hit through before it acts, and the samples between samples go higher still): after it, a curve, 4x oversampled, straight to
    // -3 dBFS (where the limiter holds what plays) and rounding over to -1.5 dBFS, so nothing leaves the game over -1 dBTP
    ceil = ctx.createWaveShaper(); ceil.curve = ceilCurve(); ceil.oversample = '4x'; ceil.connect(ctx.destination);
    // (then the true-peak limiter in its place, above)
    ceil._tp = tpAttach(ctx, ceil);
    master.connect(duck); duck.connect(comp); comp.connect(limiter); limiter.connect(ceil);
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
    bed = ctx.createGain(); bed.connect(master); amb = ctx.createGain(); amb.connect(world);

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
    const saved = { ctx, master, duck, comp, limiter, ceil, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force, bed, amb };
    const k = Math.round(preroll * rate / 128) * 128, off = new OfflineAudioContext(2, Math.ceil(rate * seconds) + k, rate);
    ctx = off; buildGraph(); started = true; force = true;
    if (raw) { duck.disconnect(); duck.connect(ctx.destination); }
    const offG = { ctx, master, duck, comp, limiter, ceil, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force, bed, amb };
    const put = (g) => ({ ctx, master, duck, comp, limiter, ceil, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force, bed, amb } = g);
    put(saved); // the game's own graph is back while the render runs, so a live sound can't land in it
    await offG.ceil._tp;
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
    // the true peak (both channels, read at the quarters between samples with a 32-tap windowed sinc, as a true-peak meter does)
    const K = [1, 2, 3].map((q) => { const k = new Float32Array(32); for (let i = 0; i < 32; i++) { const t = i - 15 - q / 4, w = 0.42 + 0.5 * Math.cos(Math.PI * t / 16.5) + 0.08 * Math.cos(2 * Math.PI * t / 16.5); k[i] = (t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * w; } return k; });
    let tp = 0; for (let ch = 0; ch < buf.numberOfChannels; ch++) { const x = buf.getChannelData(ch); for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > tp) tp = a; if (i < 15 || i + 17 > x.length) continue; for (const k of K) { let v = 0; for (let j = 0; j < 32; j++) v += k[j] * x[i - 15 + j]; v = Math.abs(v); if (v > tp) tp = v; } } }
    const db = (x) => +(20 * Math.log10(x + 1e-9)).toFixed(1);
    return { peak: db(peak), rms: db(Math.sqrt(sum / d.length)), first100ms: db(early), tp: db(tp) };
  }

  // A whole stretch of play rendered offline (CS-183): `events` are [seconds, fn] pairs, each fn run at its time on an offline copy
  // of the graph (the render pauses at each moment, the sounds are made, it goes on). It returns the audio, how long the render
  // took (ms, the audio thread's cost) and any sample that wasn't a number. `events` empty measures the pauses alone.
  async function _renderTimeline(events, seconds = 4, { raw = false } = {}) { // (raw: the master's compressor and limiter left out, to measure what they take)
    const SWAP = () => ({ ctx, master, duck, comp, limiter, ceil, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force, bed, amb });
    const put = (g) => ({ ctx, master, duck, comp, limiter, ceil, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force, bed, amb } = g);
    const live = SWAP(), off = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
    ctx = off; buildGraph(); if (raw) { duck.disconnect(); duck.connect(ctx.destination); } started = true; force = true; const offG = SWAP(); put(live);
    await offG.ceil._tp;
    const q = 128 / 44100, groups = new Map();
    for (const [t, fn] of events) { const k = Math.max(1, Math.round(t / q)); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(fn); }
    let made = 0, threw = 0;
    for (const [k, fns] of groups) off.suspend(k * q).then(() => { put(offG); try { for (const f of fns) { try { f(); made++; } catch (e) { threw++; } } } finally { put(live); } off.resume(); });
    const t0 = performance.now(), buf = await off.startRendering(), ms = performance.now() - t0;
    let bad = 0, peak = 0; for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) { const v = d[i]; if (!Number.isFinite(v)) bad++; else if (Math.abs(v) > peak) peak = Math.abs(v); } }
    return { buf, ms, seconds, made, threw, bad, peak: +(20 * Math.log10(peak + 1e-9)).toFixed(1), groups: groups.size };
  }

  const now = () => (ctx ? ctx.currentTime : 0);
  // The mix's ducks measured (CS-050): `fn` (a parry, a blow, a Counter's landing) made `at` seconds into an offline render whose only
  // output is a steady probe through the music's and ambience's dip (path 'bed') or the enemies' (path 'enemy'). Returns the dip's
  // depth in dB (a steady signal: LU) and how long until it's back within 0.5 dB, from the call.
  async function _duckTrace(fn, { path = 'bed', at = 0.2, seconds = 1.2 } = {}) {
    const live = { ctx, master, duck, comp, limiter, ceil, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force, bed, amb }, put = (g) => ({ ctx, master, duck, comp, limiter, ceil, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force, bed, amb } = g);
    const rate = 44100, off = new OfflineAudioContext(1, Math.ceil(rate * seconds), rate); ctx = off; buildGraph(); started = true; force = true; master.disconnect();
    const cs = off.createConstantSource(); cs.offset.value = 0.5; const P = path === 'bed' ? bed : rankBus(world, 2); P.disconnect(); cs.connect(P); P.connect(off.destination); cs.start(0);
    const offG = { ctx, master, duck, comp, limiter, ceil, sfx, world, worldLP, verb, verbSend, white, pink, brown, started, force, bed, amb }; put(live);
    const k = Math.round(at * rate / 128) * 128; off.suspend(k / rate).then(() => { put(offG); try { fn(); } finally { put(live); } off.resume(); });
    const d = (await off.startRendering()).getChannelData(0), db = (i) => 20 * Math.log10(Math.max(1e-6, d[i]) / 0.5); let lo = 0, li = k;
    for (let i = k; i < d.length; i++) if (db(i) < lo) { lo = db(i); li = i; }
    let back = null; for (let i = li; i < d.length; i++) if (db(i) > -0.5) { back = (i - k) / rate; break; }
    return { depthDb: +lo.toFixed(1), backS: back === null ? null : +back.toFixed(3), atS: +((li - k) / rate).toFixed(3) };
  }

  // ── primitives ────────────────────────────────────────────────────────────
  // ── the mix: priorities, ducking, and the weight that grows (CS-050, 2026-10-25; Settings → Sound → The mix, on, localhost first) ──
  // The user (CS-214): "independent of how much you charge an attack the sfx is roughly always the same"; CS-050's Done-when: ranks,
  // voice limits and ducking, and hits and charges that grow with the charge, no ceiling. A voice is one call into Sound (Sound.parry,
  // say('hit')...): every chain it builds goes out through its own gain, so it can be let go. Each has a rank: 0 the Counter and the
  // serious beats (your hurt, your death), 1 your parries and your blows, 2 the enemies (their tells, their hits), 3 the rest (steps,
  // debris, the world). Past a rank's limit its oldest voice fades out in 12 ms; past the total the lowest rank's oldest goes, and a new
  // voice that outranks nothing left is never started. Held beds (the wind, the strain, the hum) are never voices. The ducks dip the
  // music and the ambience under a parry and a Counter's landing, the enemies under your blow, each back in full within the films'
  // 0.3 s (RESEARCH "Jhanzou's Combat Gods", the score's dips). The limits hold a phone: dev/scenarios/wave-mix.js.
  const mixOn = () => DEV_HOST && Settings.get('soundMix') !== false;
  const RANK = [[0, /^(release|releaseLevel|releaseSlash|iaiRelease|iaiLevel|rushLevel|wheelLevel|wheelLaunch|chargeTick|gatherTick|tierUp|waveStart|death|hurt|kneeHurt|breakCharge|delayedCut|mercy|brutalTear|elim|star(?!tle)|kagura|dragon|thunder(clap|Roll|God|Charge)?$|streak|lightSpray|lightTag|chainLeg|partnerDown|ability|cannon|sunShot|spree|dome|transform|godLanding|killLine|finisher|waveDrop|beatF|beatCatch)/],
    [2, /^(enemy|glint|pierceTell|thunderWarn|whistle|fireball|beamCharge|beamFire|barrageCharge|gunshot|stagger|reflect|deflected)/],
    [3, /^(step|land|jump|apex|lift|cloud|dash|flip|wallKick|slide|chip_|break_|debris|rumble|scrape_|roll_|town_|collapse|wallBreak|explosion|explode|chainRattle|shell|reload|dryFire|gunFold|gunTap|gunCheck|gunShoulder|shoulderRoll|prop|inStep|dodgeRead|flowEnd|sheath|chiburi|swordFlick|glintSky|lightning|thunderFar|blastFar|mendTick|lockOn|lockSwitch)/]];
  const NOVOICE = new Set(['deepCut', 'setAmbienceLevel', 'ui', 'uiOut', 'renderTake', 'pulseClock', 'init', 'deepPrepare', 'prebake', 'bakeStats', 'setPulse', 'setMuted', 'setVolume', 'now', 'guard', 'musicIn', 'muffle', 'unmuffle', 'hush', 'dip', 'restoreMix', 'tickAmbience', 'setAmbience', 'partner', 'taiko',
    'slideScrape', 'heelScrape', 'wind', 'rushHum', 'strainHold', 'diveDrone', 'lift', 'grappleReel', 'cycleEngine', 'thunderHum', 'starHum', 'flameBed', 'gatherStart', 'gatherStop', 'beamGrind', 'bladeDrag', 'bladeAir', 'beatFlareEnd', 'musicIn']); // (held beds, the mix's own controls)
  const VLIM = [6, 12, 10, 8]; let VTOT = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 24 : 32; // (wave-mix.js: the busiest second of a wave-5 fight sits well under these; a phone holds them)
  const rankOf = (() => { const m = new Map(); return (n) => { let r = m.get(n); if (r === undefined) { r = NOVOICE.has(n) ? -1 : 1; for (const [k, re] of RANK) if (re.test(n)) { r = k; break; } m.set(n, r); } return r; }; })();
  const voxOf = new WeakMap(), rkOf = new WeakMap(); let curV = null; const voxN = { made: 0, stolen: 0, refused: 0, peak: 0, peakRank: [0, 0, 0, 0], ducks: { parry: 0, counter: 0, hit: 0, brake: 0 } };
  function vlist() { let L = voxOf.get(ctx); if (!L) voxOf.set(ctx, (L = [])); const t = ctx.currentTime; for (let i = L.length - 1; i >= 0; i--) { const v = L[i]; if (v.end < t || v.dead) { L.splice(i, 1); for (const g of v.g) if (g && cutting) toCut.push([g, Math.max(t, v.end) + 0.5, ctx]); } } return L; } // (its gains let go half a second after its last source: the snaps' shapers ring 0.15 s past theirs)
  function steal(v) { const t = ctx.currentTime; v.dead = true; voxN.stolen++; for (const g of v.g) if (g) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.012); } }
  function admit(name) { // a new voice of this name, or null: nothing of its rank or below was left to give way
    const r = rankOf(name), L = vlist(); let inRank = 0, oldest = null; for (const v of L) if (v.r === r) { inRank++; if (!oldest) oldest = v; }
    if (inRank >= VLIM[r]) steal(oldest);
    else if (L.length >= VTOT) { let w = null; for (const v of L) if (v.r >= r && (!w || v.r > w.r)) w = v; if (!w) { voxN.refused++; return null; } steal(w); }
    const t = ctx.currentTime, v = { name, r, t0: t, end: t + 0.3, g: [null, null], k: 1, c: ctx, used: false, dead: false }; L.push(v); return v; // (end: grown by every source the voice starts, vEnd)
  }
  const vEnd = (x) => { if (curV && x > curV.end) curV.end = x; };
  function rankBus(dest, r) { let R = rkOf.get(dest); if (!R) { R = [0, 1, 2, 3].map(() => { const g = ctx.createGain(); g.connect(dest); return g; }); rkOf.set(dest, R); rkOf.all = (rkOf.all || []).filter((Q) => Q[0].context === ctx || !(Q[0].context instanceof OfflineAudioContext)); rkOf.all.push(R); } return R[r]; }
  function vbus(bus) { // where a voice's chain goes out: its own gain, into its rank's gain on the bus (yours or, in co-op, the partner's)
    const v = curV; if (!v || bakeCap || v.c !== ctx || v.dead) return null; v.used = true; const i = bus === 'world' ? 1 : 0;
    if (!v.g[i]) { const g = ctx.createGain(); g.gain.value = v.k; g.connect(rankBus(i ? world : sfx, v.r)); v.g[i] = g; } return v.g[i];
  }
  const DUCK = { parry: { db: -6, hold: 0.06, back: 0.2 }, counter: { db: -10, hold: 0.1, back: 0.18 }, hit: { db: -4, hold: 0.05, back: 0.2 }, brake: { db: -3.5, hold: 0.01, back: 0.1 } }; // (each back within 0.3 s of its start: films' dips)
  function duckMix(kind, e = 1) { // the music and the ambience (a parry, a Counter), or the enemies (your blow)
    if (!ctx || bakeCap || realSfx) return; const D = DUCK[kind], t = ctx.currentTime, k = Math.pow(10, (D.db - (kind === 'counter' ? 2 * Math.log2(Math.max(1, e)) : 0)) / 20); voxN.ducks[kind]++; // (a heavier Counter dips deeper, its return as quick)
    const ps = kind === 'hit' ? (rkOf.all || []).filter((R) => R[0].context === ctx).map((R) => R[2].gain) : [bed.gain, amb.gain];
    for (const p of ps) { const d = Math.min(k, p.value); p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(d, t + 0.008); p.setValueAtTime(d, t + 0.008 + D.hold); p.linearRampToValueAtTime(1, t + 0.008 + D.hold + D.back); }
  }
  // The weight: one rule for every charge and every blow. e is the energy: 1 an ordinary blow or a level-1 charge; a charge's level; a
  // blow's power squared. The films measured weight as the sub's length and the snap's height and almost nothing else (a light clash 38 ms
  // of sub and a snap +9 dB over the score, a heavy 130-300 ms and +16, the one-inch punch 855 ms and +28): the curve goes through those
  // (level 3 ~0.31 s and +7 dB over level 1, level 8 ~0.6 s and +13, level 16 ~0.83 s and +18) and keeps going. Laid under the sound
  // that's already there (rule 12: an ordinary blow, e 1, gets nothing; the layer fades in by e 2).
  const weightOf = (e) => { const x = Math.log2(Math.max(1, e)); return { x, sub: 0.038 + 0.16 * Math.pow(x, 1.15), snapDb: 4.4 * x }; };
  function weigh(e, { at = 0, pan = 0, gain = 1, len = 1 } = {}) { // (len: a Counter's landing holds its weight longer than a blow)
    const W = weightOf(e); if (W.x < 0.2 || !ok()) return; const g = gain * Math.min(1, W.x), t = now() + at, d = out('sfx', pan), s = 0.35 * Math.pow(10, W.snapDb / 20);
    snap({ t, gain: s * g, dest: d, bright: 1 + 0.1 * Math.min(4, W.x) });
    cgSub({ t, d: W.sub * len, f: Math.max(34, 56 - 4 * W.x), fall: 0.85, gain: (len > 1 ? 0.45 : 0.22) * g, dest: d }); // (a landing's sub stands up under the Counter's own body: at a blow's 0.22 it sat 20 dB under it) vEnd(t + W.sub * len + 0.03);
    if (W.x >= 1.5) noise({ buf: brown, t, a: 0.004, d: W.sub * 1.6 * len, gain: Math.min(0.9, 0.12 * W.x) * g, dest: d, filter: 'lowpass', f: 260, f2: 50, fTime: W.sub * 1.6 * len }); // the room shaking after a big one
    return W;
  }
  let charged = { L: 0, t: -99 }; // the charge last gathered (releaseLevel), spent by the Counter's landing
  const landE = () => { const c = charged; if (!c.L || now() - c.t > 30) return 0; charged = { L: 0, t: -99 }; return c.L; };
  const blow = (k) => Object.assign((o = {}) => ({ e: k(o), at: (o.at || 0) + (o.seq || 0) * 0.014 + (o.stop || 0) * 0.8, pan: o.pan || 0, gain: 0.8 }), { blow: true });
  const landing = (at = 0, when = () => true, kArg = false) => (...a) => (when(...a) ? { e: landE() || 1, at, gain: 1, len: 2.5, land: true, kArg } : null); // (kArg: the sound's own size, k, read from the charge)
  const sizeOf = (e) => weightOf(e).sub / weightOf(3).sub; // a landing's length against today's (level 3): 0.12 at level 1, 1.9 at 8, 2.7 at 16
  const pw = (o) => (o.power || 1) ** 2;
  const GROW = { // name → how the weight is read from its call ([name, o] for say's, the call's own arguments for the rest)
    hit: blow(pw), wheelHit: blow(pw), shotHit: blow(pw), kickHit: blow(pw), whipHit: blow(pw), bootHit: blow(pw), bodyHit: blow(pw), ramHit: blow(pw), slideHit: blow(pw), kaguraHit: blow(pw), beamHit: blow(pw),
    pBrute: blow((o) => (1 + (o.k || 0)) ** 2),
    releaseLevel: (L) => ({ e: L, gain: 0.45 }), wheelLevel: (o) => ({ e: o.L || 1, gain: 0.4 }), iaiLevel: (o) => ({ e: o.L || 1, gain: 0.4 }), rushLevel: (o) => ({ e: o.L || 1, gain: 0.4 }),
    iaiRelease: (L) => ({ e: L || 1, gain: 1 }), wheelLaunch: (o) => ({ e: o.L || 1, gain: 0.9 }),
    release: landing(0.165), dragonCrash2: landing(), starBlast: landing(0.2), kaguraSun2: landing(), godLanding: landing(), cannonFire: landing(0, undefined, true), spreePillar: landing(), domeRise: landing(), thunderclap: landing(0, (i, v) => v >= 1.3),
  };
  const PARRY = /^(parry|rust$|guardCounter)/, LAND = new Set(['release', 'dragonCrash2', 'starBlast', 'kaguraSun2', 'godLanding', 'cannonFire', 'spreePillar', 'domeRise']);
  function voiced(key, f) { // a call into Sound, as a voice
    return function (...a) {
      const name = key === 'say' ? String(a[0]) : key; if (name === 'gatherStart' || name === 'breakCharge') charged = { L: 0, t: -99 };
      if (curV || !ctx || bakeCap || !mixOn() || rankOf(name) < 0 || !ok()) return f.apply(this, a);
      const v = admit(name); if (!v) return; curV = v; voxN.made++;
      try {
        if (name === 'releaseLevel') charged = { L: a[0] || 1, t: now() };
        const G = GROW[name], w = G ? G(...(key === 'say' ? [a[1] || {}] : a)) : null;
        if (w && w.land) { v.k = Math.pow(10, -4 * (1 - Math.min(1, weightOf(w.e).x / Math.log2(3))) / 20); v.e = w.e; } // (a level-1 Counter lands 4 dB under today's, level 3 and up at today's level and growing from there)
        if (w && w.kArg) a = [a[0], Object.assign({}, a[1], { k: (a[1] && a[1].k != null ? a[1].k : 0.6) * Math.max(0.3, sizeOf(w.e)) })];
        const r = f.apply(this, a);
        if (w && w.e && v.used) weigh(w.e, w);
        if (v.used) { if (PARRY.test(name)) duckMix('parry'); else if (LAND.has(name) || (name === 'thunderclap' && a[1] >= 1.3)) duckMix('counter', w ? w.e : 1); else if (G && G.blow) duckMix('hit'); }
        return r;
      } finally {
        curV = null; if (!v.used) v.dead = true;
        const L = voxOf.get(ctx); if (L) { const n = L.filter((x) => !x.dead).length; if (n > voxN.peak) voxN.peak = n; for (let r = 0; r < 4; r++) { const m = L.filter((x) => !x.dead && x.r === r).length; if (m > voxN.peakRank[r]) voxN.peakRank[r] = m; } }
      }
    };
  }
  function out(bus, pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan || 0, -1, 1);
    p.connect(vbus(bus) || (bus === 'world' ? world : sfx));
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
    o.start(t); o.stop(t + a + d + 0.05); vEnd(t + a + d);
    return o;
  }
  function noise({ buf = white, t = now(), a = 0.001, d = 0.1, gain = 0.4, dest, filter = 'bandpass', f = 1000, f2 = null, q = 1, verbAmt = 0, rate = 1, shaper = null, fTime = null }) {
    const s = ctx.createBufferSource();
    s.buffer = buf; s.playbackRate.value = rate;
    const fl = ctx.createBiquadFilter(); fl.type = filter; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2 !== null) fl.frequency.exponentialRampToValueAtTime(Math.max(f2, 20), t + (fTime || a + d));
    const g = ctx.createGain(); env(g, t, a, gain, d);
    let node = s;
    if (shaper) { const ws = ctx.createWaveShaper(); ws.curve = shaper; node.connect(ws); node = ws; retire(ws, t + a + d + 0.15); }
    node.connect(fl); fl.connect(g); g.connect(dest);
    if (verbAmt) { const sd = ctx.createGain(); sd.gain.value = verbAmt * wetK; g.connect(sd); sd.connect(verbSend); }
    s.start(t, Math.random() * 1.2); s.stop(t + a + d + 0.05); vEnd(t + a + d);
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
    const ws = ctx.createWaveShaper(); ws.curve = shaper; retire(ws, t + d + 0.15);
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
    const dl = ctx.createDelay(0.05); retire(dl, t + d + 0.2); // (the comb's loop rings ~0.15 s past its source at the most feedback)
    dl.delayTime.setValueAtTime(1 / f0, t); dl.delayTime.exponentialRampToValueAtTime(1 / Math.max(20, f1), t + d);
    const loop = ctx.createGain(); loop.gain.value = fb;
    const mix = ctx.createGain(); mix.gain.value = 0.5;
    const hi = ctx.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = hp;
    const g = ctx.createGain();
    if (shape === 'swell') { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + d * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + d); }
    else env(g, t, 0.003, gain, d);
    s.connect(mix); s.connect(dl); dl.connect(loop); loop.connect(dl); dl.connect(mix);
    mix.connect(hi); hi.connect(g); g.connect(dest);
    s.start(t, Math.random()); s.stop(t + d + 0.1); vEnd(t + d);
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
  function explode({ t = now(), size = 0.5, dest, held = 0.6 }) { // (held: the part of its length the boom's sine holds before it falls)
    const s = size, hold = 0.6 + s * 1.4;
    crack({ t, gain: 0.9, dest, f: 1800, d: 0.04 });
    noise({ t, a: 0.001, d: 0.3, gain: 0.6, dest, filter: 'lowpass', f: 9000, f2: 800, fTime: 0.3, shaper: hardCurve });
    const flut = ctx.createGain(); flut.gain.value = 0.55;                   // the flutter: a fast tremolo on the boom
    const lfo = ctx.createOscillator(); lfo.frequency.value = 26 + Math.random() * 8;
    const lg = ctx.createGain(); lg.gain.value = 0.45; lfo.connect(lg); lg.connect(flut.gain);
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(34, t + hold);
    const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.9 + s * 0.4, t + 0.01);
    og.gain.setValueAtTime(0.9 + s * 0.4, t + Math.max(0.011, hold * held)); og.gain.exponentialRampToValueAtTime(0.0001, t + hold);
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

  // Vee's stop and pivot (veemove.js, System A's brake). Round 8 (2026-12-07, Neon on round 7: "loud on the meter, dark to the ear": loudness
  // the ear hears lives at 2-5 kHz and in the first ms, so these are judged A-weighted): her steel heel on concrete is three ringing partials
  // of a scraped blade climbing as she sheds speed, over a gravel grit struck by irregular chips, both under an irregular 25-55 Hz chatter,
  // sparse spark ticks on top; it ducks ~14 dB the frame before the bite and is cut in ~4 ms on it, and the hit lands on its frame (both on the
  // audio clock). The bite: a bright 2-5 kHz stiletto crack, slap and steel ring alone in its first 4 ms, then a sub falling 130 -> 42 Hz in
  // 38 ms, a saturated concrete crunch, its weight and the trousers' snap. The pivot: a steel plant with a stomp under it, then the launch, an
  // air tear with a chest under it, a cloth whip and a clean kick, sustained like the rush's. Everything scales with the speed she brings in
  // (I: 0.45 a run, 1 a sprint), once, on the whole hit (measured: scratch/vee_moves/brake/ameas2.mjs, A-weighted)
  const brkS = (I) => clamp01((I - 0.45) / 0.55), brkDb = (db, I) => Math.pow(10, -db * (1 - brkS(I)) / 20);
  let hsG = null, hsDk = -1, hsDkW = 0, hsCut = -1, hsOn = false, hsNext = 0;
  // the heel on the floor (2026-12-07 r2; the director on the old one, a looped bed of chattered white and pink noise: "I don't like that
  // particular sfx in general"): no bed, grains. A, a dry stuttered drag: a hard tick as the heel bites, then grains of grit 16-34 ms
  // apart (closer the faster she slides), each a few ms of low-mid crunch (0.6-1.4 kHz) over a ~260 Hz body, a harder chip now and
  // then; no ring, no hiss, nothing held. B, heel chatter: the stiletto's stick-slip, sparser hard taps 35-70 ms apart, each a click and
  // a short low knock. As long as its caller holds it, a frame at a time (a cut's ~0.1 s, the sprint skid's ~0.3-0.5 s); scaled by I
  // (the speed: brkDb), k (the shed speed) and lvG (the context: veemove.js ctxK) as before. HEEL: which one plays
  const HEEL = 'A';
  function heelTick(t, lv, o) {
    crack({ t, gain: 0.5 * lv, dest: o, f: 2600, d: 0.004 });
    noise({ t, a: 0.0003, d: 0.01, gain: 1.4 * lv, dest: o, filter: 'bandpass', f: 1600, f2: 900, q: 1.5, shaper: hardCurve });
    noise({ buf: brown, t, a: 0.001, d: 0.028, gain: 1.3 * lv, dest: o, filter: 'lowpass', f: 420, f2: 200 });
  }
  function heelGrain(t, lv, o) {
    if (HEEL === 'A') { const g = lv * (0.7 + Math.random() * 0.6), f = 600 + Math.random() * 800;
      noise({ t, a: 0.0006, d: 0.006 + Math.random() * 0.008, gain: 1.6 * g, dest: o, filter: 'bandpass', f, f2: f * 0.7, q: 1.4, shaper: softCurve }); // the grit
      noise({ buf: brown, t, a: 0.001, d: 0.012, gain: 1.0 * g, dest: o, filter: 'bandpass', f: 260, q: 1.2 }); // its body
      if (Math.random() < 0.3) crack({ t, gain: 0.12 * g, dest: o, f: 2200 + Math.random() * 900, d: 0.002 }); // a harder chip
    } else { const g = lv * (0.8 + Math.random() * 0.4);
      crack({ t, gain: 0.35 * g, dest: o, f: 1800 + Math.random() * 1200, d: 0.003 }); // the tap
      tone({ type: 'sine', f: 190 + Math.random() * 40, f2: 120, t, a: 0.001, d: 0.03, gain: 0.5 * g, dest: o, fEnd: 0.02 }); // its knock
      noise({ t: t + 0.002, a: 0.0005, d: 0.01, gain: 0.8 * g, dest: o, filter: 'bandpass', f: 1100, q: 2 }); }
  }
  function heelScrape(v, k = 0, I = 1, m = 0, lvG = 1, O = 0) { // (m: 1 the duck the frame before the bite; the cut on the bite: brakeGap; lvG: a level under it, the jog's: veemove.js ctxK; O: the brake's size past the sprint, vee-gait.js brakeO)
    if (!ctx || !started) return;
    const t = now(), on = !muted && v > 0.05 && !(t - hsCut < 0.15);
    if (!on) { hsOn = false; return; }
    if (m === 1) { if (hsDk < 0 || t - hsDk > 0.05) { hsDk = t; hsDkW = performance.now(); } return; } // (the frame before the bite: no more grains, its moment kept for brakeGap)
    hsDk = -1;
    // (past the sprint, the same grains: ~2.6 dB louder for each O (a doubling of the speed past it), and closer together as her speed climbs on
    // past 10.5 m/s (by its square root); at or under it, exactly as they were)
    const lv = 0.45 * brkDb(2.5, I) * (0.7 + 0.3 * k) * lvG * (1 + 0.35 * O), o = out('sfx', 0), sp = clamp(v / 10, 0, 1), fast = v > 10.5 ? Math.sqrt(10.5 / v) : 1;
    if (!hsOn) { hsOn = true; hsNext = t + 0.012; if (ok()) heelTick(t, lv, o); }
    for (const end = t + 1 / 60 + 0.004; hsNext < end;) { if (ok()) heelGrain(hsNext, lv, o); hsNext += (HEEL === 'A' ? 0.034 + (0.016 - 0.034) * sp : 0.07 + (0.035 - 0.07) * sp) * fast * (0.75 + Math.random() * 0.5); }
  }
  // the bite's moment on the audio clock: the duck's, plus the time truly gone by since it (a frame, ~17 ms: the clock read in the same
  // audio block twice would land them together), never under 14 ms so the breath is always there, the scrape cut there in ~4 ms
  function brakeGap() {
    let t = now(); if (hsDk >= 0 && t - hsDk < 0.05) t = Math.max(t, hsDk + clamp((performance.now() - hsDkW) / 1000, 0.014, 1 / 60));
    hsDk = -1; hsCut = t;
    if (hsG) { const g = hsG.gain, v = Math.max(0, g.value); g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.setTargetAtTime(0, t, 0.0013); g._glide = 0; }
    return t;
  }
  // a hit's mid layers summed into one saturator (driven, then set to its level): the drive's harmonics fill the mids and round the body;
  // the cracks, rings and subs stay out of it (through it they flat-topped a third of the bite)
  function hitBus(dest, drive, level, until) {
    const g = ctx.createGain(), ws = ctx.createWaveShaper(), o = ctx.createGain(); g.gain.value = drive; ws.curve = distCurve(3); o.gain.value = level;
    g.connect(ws); ws.connect(o); o.connect(dest); retire(ws, until); return g;
  }
  const lvBus = (dest, level) => { const g = ctx.createGain(); g.gain.value = level; g.connect(dest); return g; }; // (a hit's clean layers, at its level)
  // a band of noise swept through three points (the launch's tear: up, then falling back)
  function sweep3({ buf = white, t, a, d, gain, dest, f, q }) {
    const s = ctx.createBufferSource(); s.buffer = buf; const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = q;
    fl.frequency.setValueAtTime(f[0], t); fl.frequency.exponentialRampToValueAtTime(f[1], t + (a + d) * 0.45); fl.frequency.exponentialRampToValueAtTime(f[2], t + a + d);
    const g = ctx.createGain(); env(g, t, a, gain, d); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 1.2); s.stop(t + a + d + 0.05); vEnd(t + a + d);
  }
  // (the level: the run's hit sits 4.5-7 dB under the sprint's going into the master, once, on the whole hit (the plant 19: its peaks ride the
  // limiter, and anything less came out as loud as the sprint's). A sprint's hits dip the music
  // and the ambience 3.5 dB for ~0.1 s, so they cut through a fight without more peak: duckMix 'brake')
  function brakeBite(I = 1) {
    if (!ok()) return; const S = brkS(I), L = brkDb(5.5, I), t = brakeGap(), o = out('sfx', 0); if (S > 0.5) duckMix('brake');
    const d = hitBus(o, 1.3 + 0.5 * S, 0.9 * L, t + 0.3), h = hitBus(o, 2.5, 1.6 * L, t + 0.2), sb = hitBus(o, 1.1, 0.3 * L, t + 0.4);
    // the stiletto's clack and its steel ring, on a clipper of their own, apart from the sub (clean, the crack was a needle 16 dB over the
    // body and the master's compressor took the whole hit down under it; through the sub's saturator it was a fuzz swell): dense, bright
    // 2-5 kHz, where the ear hears loudness, alone in the first 4 ms; the sub comes in behind it and falls 130 -> 42 Hz in 38 ms
    crack({ t, gain: 0.65 + 0.55 * S, dest: h, f: 2800, d: 0.014 });
    noise({ t, a: 0.0003, d: 0.075, gain: 0.85 + 0.55 * S, dest: h, filter: 'bandpass', f: 3200, f2: 2600, q: 1.6, shaper: hardCurve });
    ring({ f: 4600, partials: [1, 1.5], t, d: 0.039 + 0.024 * S, gain: 0.48 + 0.54 * S, dest: h, verbAmt: 0 }); // 4.6 / 6.9 kHz
    noise({ t, a: 0.0005, d: 0.04, gain: 1, dest: h, filter: 'bandpass', f: 4200, f2: 2800, q: 0.9 }); // the concrete splitting under it
    tone({ type: 'sine', f: 130, f2: 42, t: t + 0.004, a: 0.003, d: 0.13 + 0.06 * S, gain: 1.2 + 0.5 * S, dest: sb, fEnd: 0.038 }); // the thump, only rounded (drive 1.1)
    noise({ t, a: 0.0005, d: 0.055 + 0.035 * S, gain: 3.1 + 2.9 * S, dest: d, filter: 'bandpass', f: 700, f2: 360, q: 1.4, shaper: softCurve }); // the concrete's crunch
    noise({ buf: brown, t, a: 0.002, d: 0.145 + 0.08 * S, gain: 0.39 + 0.27 * S, dest: d, filter: 'lowpass', f: 900, f2: 150, shaper: softCurve }); // its weight
    noise({ t: t + 0.018, a: 0.0015, d: 0.038, gain: 0.3, dest: d, filter: 'bandpass', f: 1200, f2: 2600, q: 1.8 }); // the trousers' snap, two flaps
    noise({ t: t + 0.05, a: 0.0015, d: 0.03, gain: 0.22, dest: d, filter: 'bandpass', f: 1500, f2: 2800, q: 1.8 });
  }
  function pivotPlant(I = 1, g = 1, sub = 0) { // (g: a level under the pivot's own, the cut's (veemove.js cutPlant); sub: more stomp under 150 Hz, its own) // (the heel stabbed in: its crack, a short steel slap, a 2.4 -> 1.5 kHz concrete crunch and the ring on their own
    // clipper; 3 ms behind the crack a sub falling 110 -> 48 Hz and a tight stomp on a clipper of theirs; a thin 550 Hz concrete body. Round 8
    // had the stomp clean on the hit's own level and the 550 Hz body at 70% of it: a boxy thok that ate the crack)
    if (!ok()) return; const S = brkS(I), L = brkDb(19, I) * g, t = brakeGap(), o = out('sfx', 0); if (S > 0.5 && g >= 1) duckMix('brake');
    const d = hitBus(o, 1.3 + 0.5 * S, L, t + 0.3), h = hitBus(o, 3, 2.6 * L, t + 0.2), sb = hitBus(o, 2, 0.55 * L, t + 0.3);
    crack({ t, gain: 1.05 + 0.88 * S, dest: h, f: 2800, d: 0.012 });
    noise({ t, a: 0.0003, d: 0.035, gain: 0.85 + 0.55 * S, dest: h, filter: 'bandpass', f: 3400, f2: 2600, q: 1.6, shaper: hardCurve }); // the steel's slap
    noise({ t, a: 0.0005, d: 0.08, gain: 2.8 + 1.2 * S, dest: h, filter: 'bandpass', f: 2400, f2: 1500, q: 1.2, shaper: hardCurve }); // the concrete's crunch
    ring({ f: 4600, partials: [1, 1.5], t, d: 0.028, gain: 0.36 + 0.48 * S, dest: h, verbAmt: 0 });
    tone({ type: 'sine', f: 110, f2: 48, t: t + 0.003, a: 0.003, d: 0.104 + 0.03 * sub, gain: (0.92 + 0.62 * S) * (1 + sub), dest: sb, fEnd: 0.04 }); // the stomp's sub
    noise({ buf: brown, t: t + 0.003, a: 0.002, d: 0.07, gain: 1.4 + 0.8 * S, dest: sb, filter: 'bandpass', f: 280, f2: 140, q: 1.3, shaper: softCurve }); // its body
    noise({ t, a: 0.004, d: 0.158, gain: 2.9 + 1.7 * S, dest: d, filter: 'bandpass', f: 550, q: 1.4, shaper: softCurve });
  }
  // the drive start's push-off (veemove.js driveTick, on the acceleration): a clean stiletto crack and the steel's scratch over the grit
  // outside the hit bus, the grit itself, a tight kick of a chest under it, the trousers' snap a beat behind and the air she tears into
  // carrying on; a step under the pivot's launch and far under the rush's (I: 0.45 out of the walk, 0.6 from standing, 0.8 the sprint's
  // gear change, 1 the sprint's catch out of a dash)
  function driveKick(I = 0.6) {
    if (!ok()) return; const t = now(), L = Math.pow(10, (10 * I - 12) / 20), o = out('sfx', 0), c = lvBus(o, L), d = hitBus(o, 1.6 + 0.4 * I, 0.75 * L, t + 0.45);
    crack({ t, gain: 0.2, dest: c, f: 3200, d: 0.014 }); // the stiletto's crack, clean
    for (let i = 0; i < 3; i++) noise({ t: t + 0.002 + i * crand(0.005, 0.009), a: 0.0003, d: crand(0.002, 0.004), gain: (0.5 + 1.4 * I) * (1 - 0.25 * i), dest: c, filter: 'bandpass', f: crand(3400, 5200), q: 2 }); // the steel scratched over the grit: three chips (r2: was a 70 ms 3.4 -> 6 kHz hiss)
    noise({ t, a: 0.003, d: 0.07 + 0.06 * I, gain: 1.0 + 2.6 * I, dest: d, filter: 'bandpass', f: 1500, f2: 700, q: 1.3, shaper: softCurve }); // the grit scraped back
    noise({ buf: brown, t: t + 0.003, a: 0.003, d: 0.085 + 0.025 * I, gain: 1.0 + 1.2 * I, dest: d, filter: 'bandpass', f: 300, f2: 150, q: 1.2, shaper: softCurve }); // its chest, the brake's and pivot's family
    tone({ type: 'sine', f: 105, f2: 50, t: t + 0.005, a: 0.004, d: 0.14 + 0.03 * I, gain: 0.9 - 0.1 * I, dest: c, fEnd: 0.075 }); // the push's kick, behind the crack
    // (2026-12-07 r2, the director's "air blow": the cloth's whip (a 2.5 -> 5.5 kHz band, 90 ms), the trousers' snap (70 ms) and the air she
    // tore into (a 0.15-0.22 s sweep), about half its A-weighted energy, are grains now: the cloth snapped taut, the trousers a beat behind,
    // and the grit she throws back trailing ~80 ms)
    clothSnap(t + 0.008, 3, (0.6 + 1.6 * I) * MV_LV.dk, d); // the cloth's whip
    clothSnap(t + 0.03, 2, (0.5 + 0.6 * I) * MV_LV.dk, d); // the trousers' snap
    for (let i = 0, n = 3 + Math.round(4 * I), tt = t + 0.02; i < n; i++, tt += crand(0.01, 0.016)) grain(tt, (0.5 + 1.6 * I) * MV_LV.dk * (1 - 0.1 * i), d); // the grit thrown back
  }
  // (2026-12-07 r2, the director's "air blow": it was 97% air, a 0.22 s torn-air sweep, a low-mid rip, a cloth whip and an air slice. Now a
  // boot driving off the concrete: the toe's crack and its bite into the grit, grit pushed back, the push's low body and kick, the cloth
  // snapped taut (2-3 grains); at the old one's A-weighted level)
  function pivotLaunch(I = 1, g = 1) { // (g: as pivotPlant's)
    if (!ok()) return; const t = now(), S = brkS(I), L0 = brkDb(4.5, I) * g, L = MV_LV.pl * L0, o = out('sfx', 0), c = lvBus(o, L), k = lvBus(o, L0), d = hitBus(o, 1.6 + 0.3 * S, 0.62 * L, t + 0.4); if (S > 0.5 && g >= 1) duckMix('brake'); // (the kick at the old level, under the limiter's knee: the level is the contact's)
    crack({ t, gain: 0.3 + 0.2 * S, dest: c, f: 3000, d: 0.006 }); // the toe's crack
    noise({ t, a: 0.0003, d: 0.014, gain: 2.4 + 1.2 * S, dest: d, filter: 'bandpass', f: 1600, f2: 900, q: 1.4, shaper: hardCurve }); // its bite into the grit
    for (let i = 0, n = 7 + Math.round(4 * S), tt = t + 0.004; i < n; i++, tt += crand(0.008, 0.014)) grain(tt, (2.2 + 1.2 * S) * (1 - 0.07 * i), d); // the grit pushed back, ~0.1 s
    noise({ buf: brown, t: t + 0.003, a: 0.003, d: 0.09, gain: 1.6 + 0.6 * S, dest: d, filter: 'bandpass', f: 280, f2: 140, q: 1.2, shaper: softCurve }); // the push's body
    clothSnap(t + 0.02, S > 0.5 ? 3 : 2, 2.0 + 1.0 * S, d); // the cloth snapped taut
    tone({ type: 'sine', f: 125, f2: 55, t, a: 0.003, d: 0.275 + 0.035 * S, gain: 0.7 + 0.18 * S, dest: k, fEnd: 0.09 }); // the push's kick, clean, down to 55 Hz in 90 ms
  }
  // Vee's coil, the charged jump's hold (System E round 2, Neon: "a battery meter, not straining concrete"): a sub-bass pressure rumble
  // (40-80 Hz) heaving with her breath (~1.75 Hz), and the concrete's stress creaks and grinds under her, more and lower as the charge
  // builds; c 0 lets it go. Called every frame of the hold (veemove.js coil); its own bed, nothing else's
  let coilBed = null;
  function coilStrain(dt, c) {
    if (!ctx || !started) return; let B = coilBed; const on = !muted && c > 0.001;
    if (!B) { if (!on || !ok()) return;
      B = coilBed = { cr: 0.25 }; const o = out('sfx', 0); B.G = ctx.createGain(); B.G.gain.value = 0; B.AM = ctx.createGain(); B.AM.gain.value = 1; B.AM.connect(B.G); B.G.connect(o);
      const n = ctx.createBufferSource(); n.buffer = brown; n.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 80; nf.Q.value = 0.9; B.NF = nf;
      const ng = ctx.createGain(); ng.gain.value = 2.4; n.connect(nf); nf.connect(ng); ng.connect(B.AM); n.start(); // the rumble
      B.S = ctx.createOscillator(); B.S.type = 'sine'; B.S.frequency.value = 52; const sg = ctx.createGain(); sg.gain.value = 0.55; const ws = ctx.createWaveShaper(); ws.curve = distCurve(2);
      B.S.connect(sg); sg.connect(ws); ws.connect(B.AM); B.S.start(); // the pressure under it
      B.L = ctx.createOscillator(); B.L.frequency.value = 1.75; B.LG = ctx.createGain(); B.LG.gain.value = 0.3; B.L.connect(B.LG); B.LG.connect(B.AM.gain); B.L.start(); // her breath, heaving (the bed's first creak a quarter second in, not on the press's frame: 2026-12-09)
    }
    const t = now(), k = Math.min(1, c);
    glide(B.G.gain, on ? 0.02 + 0.1 * k * k : 0, t, on ? 0.25 : 0.06);
    glide(B.NF.frequency, 60 + 50 * k, t, 0.2); glide(B.S.frequency, 54 - 12 * k, t, 0.3); glide(B.LG.gain, 0.2 + 0.25 * k, t, 0.2);
    if (!on || !ok()) return;
    B.cr -= dt; if (B.cr > 0) return; B.cr = crand(0.6, 1.1) / (1.2 + 7 * k); // the concrete: a creak, a grind, a split, ever closer together
    const u = Math.min(1, 2 * k), e = 0.2 + 0.8 * u * u * (3 - 2 * u), d = hitBus(out('sfx', crand(-0.3, 0.3)), 1.6, (0.18 + 0.3 * k) * e, t + 0.6), r = Math.random(); // (e: a short hold's creaks small and dull, ~-14 dB at the start, full from half the strain: 2026-12-09)
    if (r < 0.4) modal({ t, mat: 'slab', pitch: crand(0.32, 0.5) - 0.08 * k, gain: (0.18 + 0.3 * k) * e, dest: d, damp: 0.5 });
    else if (r < 0.75) noise({ buf: brown, t, a: 0.02, d: crand(0.12, 0.3), gain: (0.6 + 1.2 * k) * e, dest: d, filter: 'bandpass', f: crand(260, 420) * (0.7 + 0.3 * e), f2: crand(140, 220), q: 6, shaper: softCurve }); // the groan
    else crunch({ t, f: crand(380, 900) * (0.6 + 0.4 * e) - 200 * k, d: 0.05 + 0.04 * k, gain: (0.25 + 0.45 * k) * e, dest: d }); // a split
    if (k > 0.85 && Math.random() < 0.5) crack({ t: t + crand(0.01, 0.05), gain: 0.12, dest: d, f: crand(2500, 4200), d: 0.006 }); // grit snapping off
  }
  // the coil topped out (in place of the shared chime, Vee's only): the koiguchi's steel ticking in its mouth and the slab giving one low
  // groan, a held breath's pressure under them
  function coilFull() {
    if (!ok()) return; const t = now(), o = out('sfx', 0), d = hitBus(o, 1.8, 0.9, t + 0.8);
    crack({ t, gain: 0.35, dest: o, f: 3600, d: 0.008 }); crack({ t: t + 0.055, gain: 0.25, dest: o, f: 4200, d: 0.006 }); // the koiguchi's tick, twice
    ring({ f: 3100, partials: [1, 1.48, 2.1], t, d: 0.12, gain: 0.06, dest: o, verbAmt: 0.1 });
    modal({ t: t + 0.02, mat: 'slab', pitch: 0.3, gain: 0.5, dest: d, damp: 0.4 });
    tone({ type: 'sine', f: 70, f2: 44, t, a: 0.03, d: 0.45, gain: 0.7, dest: d, fEnd: 0.4 });
    // (round 3, Neon: a tight metallic rattle of the saya and an intake of pressure as she tops out, ~90 ms, so the release hits twice as hard)
    for (let i = 0; i < 6; i++) ring({ f: 2300 + 900 * ((i * 0.618) % 1), partials: [1, 1.62, 2.43], t: t + 0.07 + i * 0.016 + 0.004 * Math.sin(i * 2.3), d: 0.028, gain: 0.05 - 0.005 * i, dest: o, verbAmt: 0.04 });
    // (2026-12-07, the director: "the weird air blow effect": the intake, a low swell of noise, is now the boots settling, a low knock where it was cut)
    noise({ buf: brown, t: t + 0.15, a: 0.001, d: 0.045, gain: 1.6 * MV_LV.cf, dest: d, filter: 'bandpass', f: 150, q: 1.4, shaper: softCurve });
    tone({ type: 'sine', f: 90, f2: 50, t: t + 0.15, a: 0.002, d: 0.06, gain: 0.5 * MV_LV.cf, dest: d, fEnd: 0.05 });
  }
  // the coil let go (veemove.js chargeFx, over the shared jumpLaunch and pivotLaunch): a chest-hitting 35-60 Hz punch, the concrete
  // fracturing under her boots, a second knock and the debris raining down; I 0.6-1 by the charge; its level under the ultra sprint's launch
  function coilRelease(I = 1, g = 1) {
    if (!ok()) return; const t = now(), o = out('sfx', 0), L = MV_LV.cr * g * (0.55 + 0.45 * I), c = lvBus(o, 0.75 * L), d = hitBus(o, 2.4, 2.2 * L, t + 0.8), s = t + 0.0045; duckMix('brake'); // (the punch clean and under the limiter's knee: at 1.9x it peaked at -2 dBFS and squashed the launch over it; the loudness in the fracture and the air)
    // (r2, 2026-12-07: the crack alone for its first 4.5 ms and every low layer staggered behind it (s), so the limiter has room for the slam;
    // round 1 lost 1.5 dB of it with the air gone and its debris stood alone as late pops)
    noise({ t, a: 0.0003, d: 0.045, gain: 2.6 * MV_LV.crf, dest: d, filter: 'bandpass', f: 2600, f2: 1500, q: 1.1, shaper: hardCurve }); // its crack
    crunch({ t: t + 0.001, f: 900, d: 0.05, gain: 1.0 * MV_LV.crf, dest: d }); crunch({ t: t + 0.004, f: 520, d: 0.08, gain: 0.9, dest: d }); crunch({ t: t + 0.026, f: 340, d: 0.1, gain: 0.7, dest: d }); // the slab fracturing
    tone({ type: 'sine', f: 62, f2: 34, t: s, a: 0.004, d: 0.42 + 0.12 * I, gain: 1.5, dest: c, fEnd: 0.3 }); // the punch
    noise({ buf: brown, t: s + 0.02, a: 0.008, d: 0.26, gain: 2.6, dest: d, filter: 'lowpass', f: 220, f2: 60, fTime: 0.28, shaper: softCurve }); // its body, after the slam
    // (round 3, Neon: "a short dry snap", no detonation. Under it a chest-hitting boom, 55 -> 32 Hz over 0.8 s (A-weighting barely counts it:
    // weight without the meter))
    tone({ type: 'sine', f: 55, f2: 32, t: s + 0.002, a: 0.006, d: 0.65 + 0.15 * I, gain: 1.15 * I, dest: c, fEnd: 0.45 }); // the boom
    tone({ type: 'triangle', f: 96, f2: 58, t: s + 0.002, a: 0.004, d: 0.22, gain: 0.12 * I, dest: d, fEnd: 0.4 }); // its edge, so small speakers hear it
    // (2026-12-07, the director on the jumps: "the weird air blow effect": the air ripped upward (0.36 s), the pressure wave (0.25 s) and the
    // wind's rip (0.26 s), ~45% of its A-weighted energy, are gone. r2: the debris one event, dense and loud right behind the slam and
    // thinning fast (~60 ms decay), each crunch lower and duller than the last, the last at ~0.3 s; a low knock as the slab settles)
    const T = MV_LV.crt * I;
    for (let i = 0, n = 16; i < n; i++) { const u = i / (n - 1), tt = t + 0.006 + 0.29 * Math.pow(u, 1.8) + crand(-0.002, 0.002), k = Math.exp(-(tt - t) / 0.06);
      crunch({ t: tt, f: 1800 * (1 - 0.75 * u), d: 0.02 + 0.035 * u, gain: 0.3 * k * T, dest: d, q: 0.8 + 0.6 * u }); } // the debris
    tone({ type: 'sine', f: 78, f2: 38, t: t + 0.09, a: 0.004, d: 0.18, gain: 0.6 * T, dest: c, fEnd: 0.14 }); // the slab settling
    noise({ buf: brown, t: t + 0.09, a: 0.004, d: 0.08, gain: 1.0 * T, dest: d, filter: 'bandpass', f: 170, q: 1.2, shaper: softCurve });
  }

  // Every chain a sound builds is let go once the sound is over (CS-050, FB-893, 2026-10-16: her iPhone in a wave of four, "the fps was just
  // fine, the sfx was just dying"). Safari's engine never lets a WaveShaper or a delay go quiet, even fed silence, so each one and the chain
  // after it ran on the audio thread for good, and a fight's hits and shots piled up until the audio choked while the frames held (forty
  // finished shapers cost ~18 ms of render a second in WebKit 26.6, forty 2x-oversampled bus shapers ~55, forty combs ~30; Chrome's own
  // leak was the curve's middle, mkCurve). A chain is cut at its source's end; a bus, which many sources feed, 4 s after it's made (the
  // longest sound through one lasts 2.8 s, its rooms' tails included, over every sound in both sets). What's cut was already silent.
  const LIFE = 4, toCut = []; let cutting = true, cutN = 0; // [node, when, its context]; (cutting: a test hook, the before of dev/scenarios/wave-audio.js)
  function retire(node, at) {
    if (bakeCap || !cutting) return; const c = ctx, t = c.currentTime; toCut.push([node, at ?? t + LIFE, c]); cutN++; if (!(t - (c.__swept || 0) < 0.25)) sweep(c, t);
  }
  function sweep(c, t) { // (a finished offline render's leftovers are dropped)
    c.__swept = t; for (let i = toCut.length - 1; i >= 0; i--) { const e = toCut[i]; if (e[2] === c ? e[1] > t : e[2].state !== 'closed') continue;
      if (e[2] === c) { try { e[0].disconnect(); } catch (x) { /* gone */ } } toCut[i] = toCut[toCut.length - 1]; toCut.pop(); }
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
    comp = c2; limiter = l2; duck.connect(comp); comp.connect(limiter); limiter.connect(ceil || ctx.destination); if (exciter) exciter.connect(limiter);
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
    const a = AGENT_PANE || (Settings.get('muteAway') && !document.hasFocus());
    if (a !== away) { away = a; if (master && !muted) master.gain.setTargetAtTime(a ? 0 : Settings.get('volume'), ctx.currentTime, 0.06); }
    if (started && !muted) watch();
    airIdle(ctx.currentTime);
    if (toCut.length && !(ctx.currentTime - (ctx.__swept || 0) < 0.25)) sweep(ctx, ctx.currentTime);
    if (!playing) { lowT = lpT = 0; return; }
    cgLead();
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
    ambLevel = ctx.createGain(); ambLevel.gain.value = Settings.get('ambience') ?? 1; ambUnder = ctx.createGain(); ambLevel.connect(ambUnder); ambUnder.connect(amb); stormG = ctx.createGain(); stormG.connect(ambLevel); Ambience.cur = 'storm';
    rainGain = ctx.createGain(); rainGain.gain.value = 0.0;
    rainNode.connect(f); f.connect(rainGain); rainGain.connect(stormG);
    rainNode.start();
    // wind/fire low drone
    const dn = ctx.createBufferSource(); dn.buffer = brown; dn.loop = true;
    const df = ctx.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 220;
    droneGain = ctx.createGain(); droneGain.gain.value = 0.0;
    dn.connect(df); df.connect(droneGain); droneGain.connect(stormG);
    dn.start();
    const v = Settings.get('rain') ?? 0.3; // the hiss was too loud (the user): it has its own level now, and 0 is off
    rainGain.gain.linearRampToValueAtTime(0.09 * v, now() + 2);
    droneGain.gain.linearRampToValueAtTime(0.25 * Math.min(1, v * 1.5), now() + 2);
  }
  function setAmbienceLevel(v) { if (ambLevel) ambLevel.gain.setTargetAtTime(Math.max(0, v), now(), 0.2); } // Settings → Ambience: every place's bed
  function setAmbience(v) {
    if (!ctx || !rainGain) return; const t = now();
    rainGain.gain.setTargetAtTime(0.09 * v, t, 0.2); droneGain.gain.setTargetAtTime(0.25 * Math.min(1, v * 1.5), t, 0.2);
  }
  // ── ambience per place (HQ, 2026-10-26: "Today startAmbience() is the rooftops' storm everywhere; inside the club and in the story's places
  // it is the wrong sound, and the club without its crowd is dead quiet between the beats") ──
  // One bed per place, every bed synthesized (rule 9), crossfaded over 1.5 s when the place changes: the club (a crowd on the song's clock:
  // a murmur, feet and a muffled bass thump on the beat, cheers landing on a bar; at the turn it thins; after 00:17 near silence, drips and
  // the dark's hum; no music of ours, the song is the user's), Pod Row (the dome's night: a low hum, wind through the pod stacks, the
  // port's horn once a minute, rain on the dome far above), home and the garage (room tone, the bench's electronics, the rain on the dome,
  // the blinds' tick), everywhere else the storm as it was. All through ambLevel (Settings → Ambience) into amb: dipped by the mix under a
  // parry and a Counter (duckMix, CS-050) and muted with everything when the window loses focus.
  const Ambience = {
    // every bed held under the music (the music session, 2026-10-29: the fight score "hands over from and back to the ambience beds at each
    // fight's start and end"; under(0.35, 0.8) as a fight's music enters, under(1, 1.5) as it leaves): k a gain 0 to 1 on its own node
    // after ambLevel (Settings → Ambience still over it), tc the glide's time constant in seconds
    under(k, tc = 0.8) { if (ambUnder) ambUnder.gain.setTargetAtTime(Math.max(0, Math.min(1, k)), now(), Math.max(0.01, tc)); },
    cur: null, bed: null, last: 0, // (bed: the live one but the storm: { g, nodes, tick }; the storm is always running, only faded)
    want() {
      if (typeof Game === 'undefined' || Game.mode !== 'campaign' || typeof Campaign === 'undefined') return 'storm';
      const p = Campaign.place; if (p === 'works' || p === 'strip' || p === 'port' || p === 'line') return p; // (each its own: the music lane's map, 2026-11-04)
      if (p === 'chapel' && typeof Chapter7 !== 'undefined' && Chapter7.scene && Chapter7.inside(Player)) return 'chapel'; // (inside the house on Day 4)
      if (p === 'chapel' || p === 'approach') return 'town'; // (the square and the Long Streets: no rain, the town shows none; HQ, 2026-11-06)
      return p === 'club' ? 'club' : p === 'podrow' ? 'podrow' : p === 'home' ? 'room' : 'storm';
    },
    loop(buf, dest, { type = 'lowpass', f = 1000, q = 0.7, gain = 0.1, rate = 1 } = {}) { // a looped noise, filtered, into a bed
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = gain; s.connect(fl); fl.connect(g); g.connect(dest); s.start(now(), crand(0, 8)); return { s, fl, g };
    },
    hum(dest, f, gain) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = gain; o.connect(g); g.connect(dest); o.start(); return { s: o, g }; },
    // the beds: each makes its sources into g and returns what its tick needs
    make(id, g) {
      const n = [];
      if (id === 'club') { // the crowd: two babbles (noise through the voice's bands, its level fluttering at a syllable's rate), left and right
        const P = [-0.6, 0.6].map((pan) => { const pn = ctx.createStereoPanner(); pn.pan.value = pan; pn.connect(g); return pn; });
        for (const pn of P) for (const [f, q, lv] of [[420, 1.6, 0.19], [900, 1.8, 0.16], [1900, 2.2, 0.07]]) {
          const L = this.loop(pink, pn, { type: 'bandpass', f, q, gain: lv }); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = crand(4.5, 8); lg.gain.value = lv * 0.55; lfo.connect(lg); lg.connect(L.g.gain); lfo.start(); L.lg = lg; L.k0 = lv; n.push(L, { s: lfo }); }
        const room = this.loop(brown, g, { type: 'lowpass', f: 180, gain: 0.1 }); n.push(room); // the room's own low air
        return { n, babble: n.filter((x) => x.k0), room, lastN: -1, cheerBar: -1 };
      }
      if (id === 'podrow') { // the dome's night
        n.push(this.hum(g, 47, 0.018), this.loop(brown, g, { type: 'lowpass', f: 110, gain: 0.06 }));
        const w = this.loop(pink, g, { type: 'bandpass', f: 600, q: 3.5, gain: 0.17 }); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 260; lfo.connect(lg); lg.connect(w.fl.frequency); lfo.start(); n.push(w, { s: lfo }); // wind through the stacks
        n.push(this.loop(pink, g, { type: 'highpass', f: 2600, gain: 0.03 })); // rain on the dome, far above
        return { n, hornT: crand(6, 20) };
      }
      if (id === 'room') { // home and the garage
        n.push(this.loop(pink, g, { type: 'lowpass', f: 320, gain: 0.09 }), this.loop(pink, g, { type: 'bandpass', f: 1100, q: 0.8, gain: 0.03 })); // room tone, the rain on the dome muffled
        const e = ctx.createOscillator(); e.type = 'square'; e.frequency.value = 120; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 6; const eg = ctx.createGain(); eg.gain.value = 0.006; e.connect(bp); bp.connect(eg); eg.connect(g); e.start(); n.push({ s: e }); // the bench's electronics
        return { n, tickT: crand(3, 8), chirpT: crand(5, 12) };
      }
      // the story's other places (the music lane's map, 2026-11-04: every one of them had the rooftops' rain, the tunnels and the chapel too)
      if (id === 'works') { // the reactor's outer shielding: "warm, humming, the Heart's light through the gaps": the Heart's hum beating slowly, warm air moving, the metal ticking as it heats
        n.push(this.hum(g, 49, 0.02), this.hum(g, 98.6, 0.008), this.hum(g, 147, 0.0026), this.loop(brown, g, { type: 'lowpass', f: 140, gain: 0.08 })); // (levels: the beds measured alone, 2026-11-04: the storm -29.2 LUFS, Pod Row -31.1, the room -34.6; the works -29, the strip and the road -31, the port and the chapel -33.5)
        const air = this.loop(pink, g, { type: 'bandpass', f: 380, q: 0.9, gain: 0.033 }); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 0.013; lfo.connect(lg); lg.connect(air.g.gain); lfo.start(); n.push(air, { s: lfo }); // (the warm air breathing through the gaps)
        return { n, tickT: crand(1, 3), thrumT: crand(8, 14) };
      }
      if (id === 'strip') { // the dead resorts: wind off the frozen pools across glass and empty towers, a dying sign's buzz, the town far off
        n.push(this.loop(brown, g, { type: 'lowpass', f: 90, gain: 0.1 }));
        const w = this.loop(pink, g, { type: 'bandpass', f: 900, q: 2.6, gain: 0.17 }); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.05; lg.gain.value = 420; lfo.connect(lg); lg.connect(w.fl.frequency); lfo.start(); n.push(w, { s: lfo });
        const b = ctx.createOscillator(); b.type = 'sawtooth'; b.frequency.value = 120; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 4; const bg = ctx.createGain(); bg.gain.value = 0.0035; b.connect(bp); bp.connect(bg); bg.connect(g); b.start(); n.push({ s: b }); // (LOVE TOWN, still lit)
        return { n, buzz: bg, flickT: crand(2, 6), creakT: crand(6, 12) };
      }
      if (id === 'port') { // the grounded port's lounge: the air handling, the lights' hum, the departures board turning over, a chime with no one to call
        n.push(this.loop(pink, g, { type: 'lowpass', f: 420, gain: 0.08 }), this.hum(g, 60, 0.01), this.hum(g, 120, 0.004), this.loop(pink, g, { type: 'highpass', f: 5200, gain: 0.006 }));
        return { n, boardT: crand(10, 20), chimeT: crand(18, 30) };
      }
      if (id === 'line') { // the road to the hub under quarantine: wind down the long streets, the hordes standing (a breath, never a word), a siren far off
        n.push(this.loop(brown, g, { type: 'lowpass', f: 120, gain: 0.11 }), this.loop(pink, g, { type: 'bandpass', f: 520, q: 1.8, gain: 0.1 }), this.loop(pink, g, { type: 'bandpass', f: 260, q: 2.5, gain: 0.042, rate: 0.8 }));
        return { n, sirenT: crand(14, 26) };
      }
      // the town at night, the square and the Long Streets (HQ, 2026-11-06: "the signs' hum and buzz close to them, the Heart's low presence over
      // everything, almost nothing else"; the Storyboard's "neon-lit and empty"): the Heart a sub hum breathing slowly; the nearest two signs each a
      // mains buzz (60 or 50 Hz, its harmonics through a narrow band) that you hear only within a few metres, panned to where it hangs, from your own
      // position (co-op: each player's own); now and then the nearest stutters
      if (id === 'town') {
        n.push(this.hum(g, 38, 0.02), this.hum(g, 76.3, 0.012), this.hum(g, 114, 0.0055), this.hum(g, 152.6, 0.002), this.loop(brown, g, { type: 'lowpass', f: 70, gain: 0.07 }), this.loop(pink, g, { type: 'lowpass', f: 480, gain: 0.014 }));
        const br = ctx.createOscillator(), bg = ctx.createGain(); br.frequency.value = 0.06; bg.gain.value = 0.008; br.connect(bg); bg.connect(n[0].g.gain); br.start(); n.push({ s: br }); // (the Heart breathing)
        const V = [0, 1].map(() => { const pn = ctx.createStereoPanner(), v = ctx.createGain(); v.gain.value = 0; v.connect(pn); pn.connect(g);
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 2.2; const og = ctx.createGain(); og.gain.value = 7; o.connect(bp); bp.connect(og); og.connect(v);
          const h = ctx.createOscillator(); h.frequency.value = 120; const hg = ctx.createGain(); hg.gain.value = 0.6; h.connect(hg); hg.connect(v); o.start(); h.start(); n.push({ s: o }, { s: h }); return { pn, v, o, h, bp, og, id: -1 }; });
        return { n, V, signs: null, scanT: 0, flickT: crand(3, 8), thrumT: crand(10, 16) };
      }
      if (id === 'chapel') { // the square under the Heart, and the house: a long room's air, the lit windows' hum, the tower's old antennas ticking
        n.push(this.loop(brown, g, { type: 'lowpass', f: 110, gain: 0.07 }), this.loop(pink, g, { type: 'bandpass', f: 700, q: 1.2, gain: 0.025 }), this.hum(g, 55, 0.012), this.hum(g, 82.4, 0.005));
        return { n, tickT: crand(4, 9) };
      }
      return null;
    },
    // the Lab's: a bed rendered alone for its numbers (node dev/lab/report.mjs sound "Sound.Ambience.preview('club', 8)"), its events
    // stepped on a clock of its own; phase: the club's ('dance', 'wrong', 'horror'); the storm as startAmbience makes it, at Rain and wind's 0.3
    preview(id, secs = 8, phase = 'dance') {
      const dest = out('world', 0), g = ctx.createGain(); g.connect(dest);
      if (id === 'storm') { const v = 0.3; this.loop(pink, g, { type: 'bandpass', f: 3200, q: 0.4, gain: 0.09 * v }); this.loop(brown, g, { type: 'lowpass', f: 220, gain: 0.25 * Math.min(1, v * 1.5) }); return; }
      const b = this.make(id, g); b.g = g; b.id = id; b.out = dest; const S = { phase, t: 0, wt: 8 };
      for (let v = 0; v < secs; v += 1 / 60) { S.t = v; this.events(b, v, 1 / 60, S); }
    },
    // every frame (tickAmbience): the place's bed, and its events
    tick(dt) {
      if (!ctx || !stormG || ctx instanceof OfflineAudioContext) return; const id = this.want(), t = now();
      if (id !== this.cur) { // the crossfade: the old out, the new in, 1.5 s
        const old = this.bed; if (old) { old.g.gain.setTargetAtTime(0, t, 0.45); const nodes = old.n; setTimeout(() => { for (const x of nodes) { try { x.s.stop(); } catch (e) { /* gone */ } } old.g.disconnect(); }, 2500); }
        this.bed = null; stormG.gain.setTargetAtTime(id === 'storm' ? 1 : 0, t, 0.45);
        if (id !== 'storm') { const g = ctx.createGain(); g.gain.value = 0; g.connect(ambLevel); const b = this.make(id, g); if (b) { b.g = g; b.id = id; this.bed = b; g.gain.setTargetAtTime(1, t, 0.45); } }
        this.cur = id;
      }
      const b = this.bed; if (b) this.events(b, t, dt);
    },
    events(b, t, dt, S) {
      if (b.id === 'club') this.club(b, t, dt, S);
      else if (b.id === 'podrow') { b.hornT -= dt; if (b.hornT <= 0) { b.hornT = crand(55, 70); const H = bus2(crand(-0.8, 0.8), { drive: 0.4, space: 0.5, world: true }); for (const f of [98, 147, 196]) tone({ type: 'triangle', f, f2: f * 0.985, t, a: 1.1, d: 2.6, gain: 0.05 / (f / 98), dest: H }); } } // the port's horn, far off, once a minute
      else if (b.id === 'room') { b.tickT -= dt; b.chirpT -= dt; if (b.tickT <= 0) { b.tickT = crand(4, 9); noise({ t, a: 0.0005, d: 0.01, gain: 0.05, dest: b.g, filter: 'bandpass', f: crand(2500, 4200), q: 3 }); } // the blinds' tick
        if (b.chirpT <= 0) { b.chirpT = crand(7, 15); for (let i = 0; i < 3; i++) tone({ type: 'sine', f: crand(1800, 3200), t: t + i * 0.07, a: 0.002, d: 0.04, gain: 0.01, dest: b.g }); } } // the bench, talking to itself
      else if (b.id === 'works') { b.tickT -= dt; b.thrumT -= dt;
        if (b.tickT <= 0) { b.tickT = crand(0.8, 3.2); const H = bus2(crand(-0.9, 0.9), { drive: 0.3, space: 0.6, world: true }); noise({ t, a: 0.0005, d: crand(0.008, 0.02), gain: crand(0.016, 0.033), dest: H, filter: 'bandpass', f: crand(2200, 4800), q: 6 }); tone({ type: 'sine', f: crand(1100, 1900), t, a: 0.001, d: 0.12, gain: 0.004, dest: H }); } // (the shielding ticking as it heats: a struck plate, far down the tunnel)
        if (b.thrumT <= 0) { b.thrumT = crand(10, 18); tone({ type: 'sine', f: 41, f2: 37, t, a: 1.4, d: 3.2, gain: 0.033, dest: b.g }); } } // (the Heart turning over, deep in the plant)
      else if (b.id === 'strip') { b.flickT -= dt; b.creakT -= dt;
        if (b.flickT <= 0) { b.flickT = crand(3, 9); const k = b.buzz.gain; k.setValueAtTime(0.0001, t); k.setValueAtTime(0.006, t + 0.05); k.setValueAtTime(0.0001, t + 0.09); k.setTargetAtTime(0.0035, t + 0.14, 0.05); } // (the sign stuttering)
        if (b.creakT <= 0) { b.creakT = crand(8, 16); const H = bus2(crand(-0.8, 0.8), { drive: 0.4, space: 0.55, world: true }); tone({ type: 'triangle', f: crand(180, 260), f2: crand(140, 200), t, a: 0.25, d: 0.9, gain: 0.012, dest: H }); } } // (an empty tower's frame moving in the wind)
      else if (b.id === 'port') { b.boardT -= dt; b.chimeT -= dt;
        if (b.boardT <= 0) { b.boardT = crand(14, 26); const H = bus2(crand(-0.5, 0.5), { drive: 0.2, space: 0.5, world: true }); for (let i = 0; i < 14; i++) noise({ t: t + i * crand(0.035, 0.06), a: 0.0004, d: 0.006, gain: 0.03, dest: H, filter: 'bandpass', f: crand(3000, 4200), q: 4 }); } // (the departures board turning over: CANCELLED again)
        if (b.chimeT <= 0) { b.chimeT = crand(40, 60); const H = bus2(crand(-0.6, 0.6), { drive: 0.2, space: 0.8, world: true }); [[659, 0], [523, 0.42]].forEach(([f, d]) => tone({ type: 'sine', f, t: t + d, a: 0.01, d: 1.4, gain: 0.02, dest: H })); } } // (the PA's chime, and no announcement after it)
      else if (b.id === 'line') { b.sirenT -= dt;
        if (b.sirenT <= 0) { b.sirenT = crand(22, 40); const H = bus2(crand(-0.9, 0.9), { drive: 0.3, space: 0.9, world: true }); for (let i = 0; i < 3; i++) tone({ type: 'triangle', f: 620, f2: 880, t: t + i * 1.6, a: 0.6, d: 1.0, gain: 0.006, dest: H }); } } // (a siren across town, never coming)
      else if (b.id === 'town') this.town(b, t, dt, S);
      else if (b.id === 'chapel') { b.tickT -= dt;
        if (b.tickT <= 0) { b.tickT = crand(5, 11); const H = bus2(crand(-0.4, 0.4), { drive: 0.2, space: 0.9, world: true }); noise({ t, a: 0.0006, d: 0.012, gain: 0.02, dest: H, filter: 'bandpass', f: crand(1500, 2600), q: 5 }); } } // (the old antennas in the tower, ticking)
    },
    // the town's signs: the nearest two (from TownStructure, rescanned ten times a second), each slot's buzz glided to its distance and side;
    // S: the Lab's preview, where the nearest sits 3 m off to the right
    town(b, t, dt, S) {
      b.thrumT -= dt; if (b.thrumT <= 0) { b.thrumT = crand(12, 20); tone({ type: 'sine', f: 36, f2: 33, t, a: 1.6, d: 3.6, gain: 0.026, dest: b.g }); } // (the Heart turning over, far under the town)
      b.scanT -= dt; if (b.scanT > 0) return; b.scanT = 0.1;
      const near = [];
      if (S) near.push({ id: 0, d: 3, pan: 0.6 }, { id: 1, d: 9, pan: -0.5 });
      else if (typeof TownStructure !== 'undefined' && typeof Player !== 'undefined') {
        if (!b.signs || b.nodeN !== TownStructure.nodes.length) { b.nodeN = TownStructure.nodes.length; b.signs = TownStructure.nodes.filter((x) => x.sign); }
        const yaw = typeof Cam !== 'undefined' ? Cam.yaw || 0 : 0, rx = Math.cos(yaw), rz = -Math.sin(yaw);
        for (const x of b.signs) { if (!x.alive) continue; const dx = x.x - Player.x, dz = x.z - Player.z, dy = (x.y - 1.6) * 0.5, d = Math.hypot(dx, dz, dy); if (d > 14) continue;
          const e = { id: x.id, d, pan: Math.max(-0.85, Math.min(0.85, (dx * rx + dz * rz) / Math.max(1, Math.hypot(dx, dz)))) };
          if (!near[0] || d < near[0].d) { near[1] = near[0]; near[0] = e; } else if (!near[1] || d < near[1].d) near[1] = e; }
      }
      for (let i = 0; i < 2; i++) { const v = b.V[i], e = near[i];
        if (!e) { v.v.gain.setTargetAtTime(0, t, 0.25); continue; }
        if (v.id !== e.id) { v.id = e.id; const f = e.id % 3 === 2 ? 100 : 120; v.o.frequency.setValueAtTime(f, t); v.h.frequency.setValueAtTime(f, t); v.bp.frequency.setValueAtTime(1300 + (e.id * 337) % 1400, t); } // (each sign its own: 50 or 60 Hz mains, its own band)
        v.v.gain.setTargetAtTime(0.034 / (1 + (e.d / 3) ** 2), t, 0.15); v.pn.pan.setTargetAtTime(e.pan, t, 0.15); }
      b.flickT -= 0.1; if (b.flickT <= 0 && near[0] && near[0].d < 6) { b.flickT = crand(4, 11); const k = b.V[0].og.gain; k.setValueAtTime(0.3, t); k.setValueAtTime(11, t + 0.04); k.setValueAtTime(0.3, t + 0.08); k.setValueAtTime(10, t + 0.13); k.setTargetAtTime(7, t + 0.17, 0.05); } // (the sign stuttering, a tube's arc)
    },
    // the club: on the song's placeholder clock (Club.songAt); its phase from the scene
    club(b, t, dt, S0) {
      const C = typeof Club !== 'undefined' ? Club : null, S = S0 || (C && C.scene), ph = S ? S.phase : 'dance', s = S ? (C && C.songAt ? C.songAt(S.t) : { n: Math.floor(S.t * 2), bar: Math.floor(S.t / 2) }) : null; // (the song's clock: Club.songAt, the club's music's own beat when it plays, its placeholder else)
      const k = ph === 'horror' ? 0 : ph === 'wrong' ? Math.max(0.25, 1 - (S.wt || 0) / 8) : 1; // (the turn: it thins under the screams; after 00:17, gone)
      if (b.k !== k) { b.k = k; b.g.gain.setTargetAtTime(ph === 'horror' ? 0.0001 : 1, t, ph === 'horror' ? 0.03 : 0.45); // (at 00:17 the crowd is cut with the drop: the bar after it reads as silence)
      for (const x of b.babble) { x.g.gain.setTargetAtTime(x.k0 * Math.max(0.0001, k), t, 1.2); x.lg.gain.setTargetAtTime(x.k0 * 0.55 * Math.max(0.0001, k), t, 1.2); } }
      if (ph === 'horror') { // near silence: drips and the dark's hum, in a bed of their own on the level
        // (held until the lights die, Club.LIGHTS after midnight: the bar after the drop is silence; the club lane, 2026-11-07: "the sub rumble
        // shouldn't be there", measured at about -36 dB in mu_cut)
        if (S && S.mid && C && S.mt < C.LIGHTS) return;
        if (!b.dark) { const g = ctx.createGain(); g.gain.value = 0; g.connect(b.out || ambLevel); g.gain.setTargetAtTime(1, t, 1.5); b.dark = { g, n: [this.hum(g, 55, 0.015), this.hum(g, 110, 0.008), this.loop(brown, g, { type: 'lowpass', f: 90, gain: 0.04 })], dripT: 1 }; b.n.push(...b.dark.n); }
        const d = b.dark; d.dripT -= dt; if (d.dripT <= 0) { d.dripT = crand(0.8, 2.6); const f = crand(1400, 2600); tone({ type: 'sine', f, f2: f * 0.55, t, a: 0.001, d: 0.07, fEnd: 0.05, gain: 0.03, dest: d.g }); }
        return;
      }
      if (!s || s.n === b.lastN) return; b.lastN = s.n; // a beat
      const B = b.g; if (cchance(0.3 + 0.6 * k)) thump({ t, f: 58, d: 0.1, gain: 0.05 * k, dest: B, click: 0.05 }); // feet on the floor
      const music = typeof ClubMusic !== 'undefined' && ClubMusic.playing && ClubMusic.playing(); // (the club's music plays its own kick: ours would beat against it)
      if (s.n % 2 === 0 && !music) { const kick = ctx.createBiquadFilter(); kick.type = 'lowpass'; kick.frequency.value = 140; kick.connect(B); thump({ t, f: 50, d: 0.2, gain: 0.11 * k, dest: kick, click: 0 }); retire(kick); } // the bass felt through the bar
      if (s.n % 16 === 0 && s.bar !== b.cheerBar && k > 0.6 && cchance(0.5)) { b.cheerBar = s.bar; for (let i = 0; i < 3 + Math.floor(crand(0, 3)); i++) clubScream({ k: 0.22, d: crand(0.3, 0.5), f: crand(480, 760), pan: crand(-0.8, 0.8) }); } // a cheer landing on a bar
    },
  };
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
  // The parry's teach stops time (parryteach.js, FB-1223; HQ: "a soft inward breath of air with the world's bed dropping out"): on, a
  // breath drawn in (noise swelling up through a rising band, a faint low air under it, gone in 0.3 s) and the world and the score dip to
  // -16 dB and stay there while time is held; off, the press, they come back in 80 ms (the parry's own ring then plays over a full mix).
  // Level: the breath peaks at -20 dBFS on the effects bus, under the parry's ring, so the hush it replaces (0.18 s of nothing) and this
  // sit at the same loudness in the mix. The watchdog (restoreMix) watches the master duck and the world's filter, not these gains.
  function timeCatch(on) {
    if (!ok() || realSfx) return; const t = now(), k = on ? Math.pow(10, -16 / 20) : 1;
    for (const p of [world.gain, musicBus && musicBus.gain]) { if (!p) continue; p.cancelScheduledValues(t); p.setValueAtTime(Math.max(0.0001, p.value), t); p.linearRampToValueAtTime(k, t + (on ? 0.12 : 0.08)); }
    if (!on) return; const d = out('sfx', 0);
    noise({ t, a: 0.22, d: 0.09, gain: 0.1, dest: d, filter: 'bandpass', f: 500, f2: 2200, fTime: 0.3, q: 0.8 });
    noise({ t: t + 0.02, a: 0.2, d: 0.12, gain: 0.05, dest: d, filter: 'lowpass', f: 380, q: 0.5 });
  }
  function dropBoom(t = now()) { // a Fire Force drop: a falling chirp into a held sub
    if (!ok()) return; const d = out('sfx', 0);
    chirp({ t, f0: 2000, f1: 45, d: 0.4, gain: 0.4, dest: d });
    sub({ t, f: 70, f2: 30, d: 0.6, gain: 0.6, dest: d });
  }
  function killConfirm({ pan = 0 } = {}) { // every kill: a short shing and a low drop, the world ducking under it
    if (!ok()) return; const t = now(); if (t - lastKC < 0.12) return; lastKC = t; if (cgOn()) return cgKill({ pan }); const d = out('sfx', pan);
    noise({ t, a: 0.001, d: 0.06, gain: 0.3, dest: d, filter: 'bandpass', f: 3200, q: 4 }); sub({ t, f: 80, f2: 28, d: 0.4, gain: 0.35, dest: d });
    duckWorld(0.5, 0.04, 0.15);
  }
  function lastKill() { // the room's last body: after the hush, a low swell that opens and closes
    if (!ok()) return; const t = now() + 0.35, d = out('sfx', 0);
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
  // co-op synergy (CS-034, js/synergy.js): the handoff and its catch, the co-op family's bells (In Step's, merged's) carried by a body.
  // handoff: the pass, a short flick rising a fourth, struck where the enemy leaves; handCatch: the catcher's ring a fifth over the pass's,
  // with the body of a blow under it (k: the combined weight, 1 a cut on a send-off, up from there: no ceiling, pillar 3)
  function handoff() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    tone({ type: 'triangle', f: 988, f2: 1318, t, a: 0.002, d: 0.22, gain: 0.24, dest: d, verbAmt: 0.5 });
    noise({ t, a: 0.002, d: 0.14, gain: 0.2, dest: d, filter: 'bandpass', f: 2600, f2: 6200, q: 2.5 });
  }
  function handCatch(k = 1) {
    if (!ok()) return; const t = now(), d = out('sfx', 0), g = Math.min(1.6, 0.8 + 0.2 * Math.log2(1 + k));
    ring({ f: 1976, t, gain: 0.09 * g, d: 0.9, dest: d, verbAmt: 0.6, partials: [1, 2.01, 3.02] }); ring({ f: 1318, t: t + 0.012, gain: 0.07 * g, d: 0.9, dest: d, verbAmt: 0.6, partials: [1, 2.01, 3.02] });
    tone({ type: 'sine', f: 90, f2: 48, t, a: 0.003, d: 0.28, gain: 0.32 * g, dest: d }); noise({ t, a: 0.001, d: 0.09, gain: 0.2 * g, dest: d, filter: 'lowpass', f: 900 });
  }
  // coverBreak: a partner's attack cut short from the side, a ricochet's ping over the co-op bell, a crack under it
  function coverBreak() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    tone({ type: 'square', f: 2900, f2: 1700, t, a: 0.001, d: 0.09, gain: 0.05, dest: d, verbAmt: 0.3 }); ring({ f: 1568, t: t + 0.01, gain: 0.08, d: 0.7, dest: d, verbAmt: 0.6, partials: [1, 2.01, 3.02] });
    noise({ t, a: 0.001, d: 0.06, gain: 0.22, dest: d, filter: 'bandpass', f: 1800, q: 1.2 });
  }
  // stepChain: In Steps in a row, a third bell over In Step's two, its interval widening with the chain (n: 2 and up, no ceiling: pillar 3)
  function stepChain(n = 2) {
    if (!ok()) return; const t = now(), d = out('sfx', 0), up = Math.min(24, 3 + 2 * (n - 2));
    tone({ type: 'sine', f: 1568 * Math.pow(2, up / 12), t: t + 0.04, a: 0.003, d: 0.7, gain: 0.07, dest: d, verbAmt: 0.7 }); tone({ type: 'sine', f: 784, t: t + 0.04, a: 0.004, d: 0.5, gain: 0.05, dest: d, verbAmt: 0.6 });
  }
  // oneCounter: two Counters into one body, merged's two low bells struck as one chord, a deep body and the air closing between them
  function oneCounter() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    for (const f of [131, 196, 262]) ring({ f, t, gain: 0.12, d: 2.6, dest: d, verbAmt: 0.85, partials: [1, 2.02, 3.1] });
    tone({ type: 'sine', f: 70, f2: 34, t, a: 0.004, d: 0.9, gain: 0.45, dest: d }); noise({ t: t + 0.02, a: 0.2, d: 0.35, gain: 0.12, dest: d, filter: 'bandpass', f: 4000, f2: 600, q: 1.3 });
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
    try { Ambience.tick(dt); } catch (e) { /* never the frame's */ }
    crackleT -= dt;
    if (crackleT <= 0 && Ambience.cur === 'storm') {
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
  const BR_RING = { f: 0.62, len: 0.6, amp: 0.8 }; // (report.mjs, 2026-10-21: the ring alone -15.1 LUFS against today's -10.9; his limb alone 3 to 4 LU over it; a parry's whole, desktop and phone, within 2 LU of today's)
  function parry({ pan = 0, weight = 'light', tier = 0, at = null, body = false }) { // body: met with a hand, an arm, a knee (Clyde, FB-380): the ring and the mass, no shing and no scrape (blades sliding apart)
    if (!ok()) return;
    const t = (at === null ? now() : at) + 0.001, heavy = weight === 'heavy';
    const d = out('sfx', pan * 0.6);
    duckWorld(0.18, heavy ? 0.2 : 0.12, 0.3); // the world goes quiet while the lights are out
    // a new clang chokes the last one's tail, so every hit of a barrage lands clean
    if (lastRing) { const g = lastRing.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(g.value * 0.3, t + 0.03); }
    const f0 = 2040 * (0.94 + Math.random() * 0.12) * Math.pow(2, Math.min(tier, 7) / 12); // deeper streaks ring brighter
    const L = 1.6; // sits the parry where the old one sat in this mix (~-3.5 dBFS peak)
    // (Clyde's, FB-1019, the only way since FB-1043: his limb leads, so the ring goes under it: lower, shorter, quieter, the signature kept, rule 3)
    const br = body, rF = br ? BR_RING.f : 1, rL = br ? BR_RING.len : 1, rA = br ? BR_RING.amp : 1;
    lastRing = steelRing(t, f0 * rF, 0.62 * L * rA, d, (heavy ? 1.2 : 1) * rL);
    // the instant of contact
    noise({ t, a: 0.0012, d: 0.055, gain: 0.47 * L * rA, dest: d, filter: 'bandpass', f: br ? 2600 : 4300, q: 0.85, verbAmt: 0.66 });
    // shing: a band of noise rising as the blades slide apart
    if (!body) noise({ t: t + 0.004, a: 0.012, d: 0.16, gain: 0.17 * L, dest: d, filter: 'bandpass', f: 1500, f2: 7200, q: 4.2, fTime: 0.13, verbAmt: 1 });
    // mass, on anything with low end
    tone({ type: 'sine', f: 165, f2: 58, t, a: 0.002, d: 0.15, gain: 0.3 * L, dest: d, fEnd: 0.11 });
    if (heavy) { steelRing(t, f0 * 0.5 * rF, 0.4 * L * rA, d, 1.1 * rL); sub({ t, f: 120, f2: 34, d: 0.5, gain: 0.8, dest: d }); if (!body) scrape(t + 0.03, 0.42, pan); }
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
    const br = body;
    steelRing(t, 700 * (0.95 + Math.random() * 0.1), br ? 0.2 : 0.35, d, br ? 0.7 : 1.4); // a lower, longer bell under it (his, shorter)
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
    const ws = ctx.createWaveShaper(); ws.curve = softCurve; retire(ws, t + D + 0.2);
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
    const ws = ctx.createWaveShaper(); ws.curve = softCurve; retire(ws, t + D + 0.2);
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
    const ws = ctx.createWaveShaper(); ws.curve = softCurve; retire(ws, t + D + 0.2);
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
    if (!ok()) return;
    const t = now(); const d = out('sfx', 0);
    tone({ type: 'triangle', f: 240, f2: 150, t, a: 0.002, d: 0.08, gain: 0.4, dest: d });
    noise({ t, d: 0.03, gain: 0.15, dest: d, filter: 'lowpass', f: 600 });
  }
  function block({ pan = 0, heavy = false }) {
    if (!ok()) return;
    if (cgOn()) return cgClash({ pan, heavy });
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
  // The blade's air (2026-11-09; the user: "more diverse, punchier impactful sounds"; dev/refs/lanes/2026-11-09-fable-review.md). The swing
  // above is one 40 ms tick of noise fired 100 ms before the hit, the same for every cut. A blade's air is loudest where the blade is
  // fastest, so this one is driven by the picture: every frame a cut hands over its tip's speed against the hero's own body (player.js
  // airDrive) and a held voice follows it. Four bands of pink noise, a different noise in each ear, at fractions of the tip's pitch (the
  // steel near the hilt moves slower and sounds lower: the idea of Selfridge, Moffat and Reiss's sword model, 2017, not its numbers); the
  // pitch climbs with the speed, the level with its power. It rises into the cut, peaks on the blade's fastest frame and is gone when the
  // blade stops, so a hit's freeze cuts it at the contact, as the films' whoosh is cut (RESEARCH, Combat Gods standard 19), and every
  // cut sounds like itself with nothing written per cut. The one who swings keeps the old tick quiet (say's `air`); a partner still hears
  // the tick, as before (their own air, from the puppet's blade, is not built).
  const AIR_BANDS = [[0.28, 2.2, 0.9], [0.5, 2.4, 1], [0.78, 2.6, 0.8], [1, 3, 0.55]], AIR_V0 = 9, AIR_V1 = 120, AIR_G = 0.7;
  let airV = null;
  function bladeAir(v = 0) {
    if (!ok()) return; const t = now();
    if (airV && airV.c !== ctx) airV = null;
    if (!airV) {
      if (!(v > AIR_V0)) return;
      const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = pink; src.loop = true; g.gain.value = 0;
      const fs = AIR_BANDS.map(([k, q, a]) => { const f = ctx.createBiquadFilter(), bg = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.value = 600 * k; bg.gain.value = a; src.connect(f); f.connect(bg); bg.connect(g); return f; });
      g.connect(sfx); src.start(t, Math.random() * 1.5); airV = { c: ctx, src, g, fs, at: t, on: true };
    }
    const W = airV, k = clamp01((v - AIR_V0) / (AIR_V1 - AIR_V0)), lvl = AIR_G * Math.pow(k, 1.7), ft = clamp(260 + 34 * v, 300, 5600); W.at = t; W.on = true;
    glide(W.g.gain, lvl, t, lvl > (W.g.gain._glide || 0) ? 0.006 : 0.018);
    if (k > 0) for (let i = 0; i < W.fs.length; i++) glide(W.fs[i].frequency, ft * AIR_BANDS[i][0], t, 0.01);
  }
  // (guard, every frame) nobody driving it for 0.15 s: it lets go; a second of that and the voice itself goes
  function airIdle(t) {
    const W = airV; if (!W || W.c !== ctx) return;
    if (W.on && t - W.at > 0.15) { W.on = false; W.g.gain._glide = 0; W.g.gain.cancelScheduledValues(t); W.g.gain.setTargetAtTime(0, t, 0.02); }
    if (t - W.at > 1.2) { airV = null; try { W.src.stop(); W.src.disconnect(); W.g.disconnect(); } catch (e) { /* gone */ } }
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
    let f = 660 * Math.pow(1.335, level); if (mixOn()) while (f > 3200) f /= 2; // (the mix: past level 5 the note climbs on round the octave instead of off the top of hearing (8.7 kHz at level 8); the weight grows below it)
    ring({ f, t, gain: 0.14, d: 0.5, dest: d, verbAmt: 0.6, partials: [1, 2, 3.01] });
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
    if (cgOn()) { cgBody({ pan, big }); muffle(420, 0.02); setTimeout(() => unmuffle(0.6), 180); return; }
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
    holdStop(); if (!ok()) return; // (her update stops with her: a charge's drone held through the death screen)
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
    if (!ok()) return; const t = now(), d = out('sfx', pan);
    noise({ t, d: 0.03, gain: 0.22, dest: d, filter: 'lowpass', f: 900 });
    if (heavy > 0) tone({ type: 'sine', f: 130, f2: 50, t, a: 0.002, d: 0.09, gain: 0.12 + heavy * 0.12, dest: d });
    noise({ t: t + 0.005, d: 0.045, gain: 0.05 + heavy * 0.03, dest: d, filter: 'highpass', f: 4200 });
  }
  // the push-off: a thud under the feet and the air rushing up past you
  function jump() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    noise({ buf: brown, t, d: 0.08, gain: 1.1, dest: d, filter: 'lowpass', f: 480 });
    noise({ t, a: 0.002, d: 0.06, gain: 0.25, dest: d, filter: 'highpass', f: 2200 }); // cloth and grit
    tone({ type: 'sine', f: 140, f2: 55, t, a: 0.002, d: 0.1, gain: 0.7, dest: d });
    crack({ t, gain: 0.3, dest: d, f: 3500, d: 0.008 });
  }
  // A landing is two feet and the wet grit under them, with the body's weight in it only after a real
  // drop (the user, 2026-09-26: an explosive sound "on the smallest landing"). The booms belong to the dive.
  function land(hard, v = 0) {
    if (!ok()) return;
    const t = now(), d = out('sfx', 0), k = Math.min(1, Math.max(0, (v - 6) / 18));
    noise({ t, d: 0.035 + k * 0.03, gain: 0.2 + k * 0.16, dest: d, filter: 'lowpass', f: 950 - k * 250 }); // the first foot
    noise({ t: t + 0.045, d: 0.03 + k * 0.02, gain: 0.13 + k * 0.1, dest: d, filter: 'lowpass', f: 1050 - k * 250 }); // the second
    if (k > 0.3) tone({ type: 'sine', f: 120, f2: 55, t, a: 0.002, d: 0.08 + k * 0.05, gain: 0.06 + k * 0.12, dest: d }); // the body's weight
    grain(t + 0.004, (0.05 + k * 0.04) * MV_LV.ld, d); grain(t + 0.049, (0.035 + k * 0.03) * MV_LV.ld, d); // the grit under each foot (2026-12-07: was a 50 ms 4.2 kHz hiss, the splash)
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
  // Vee's take-off (jumps round 3, Neon: "a real push, the same family as driveKick"; 2026-12-07, the director on the jumps: "the weird air
  // blow effect"): the push's contact without its air. It played driveKick, whose cloth whip, trousers' snap and torn air (bands of noise
  // swept over 70-220 ms) were about half its A-weighted energy; now its own, in the heel's language: the stiletto's crack and its bite
  // into the grit, grains of grit pushed back (more at speed), driveKick's chest and kick, the trousers snapped taut (two or three grains
  // of cloth); under them the floor pushed away (a low brown thud and a kick falling to ~48 Hz), by her speed (I 0.3 standing, 0.65 at a
  // sprint)
  function jumpPush(I = 0.5) {
    if (!ok()) return; const t = now(), d = out('sfx', 0), J = 0.8 * I, L = MV_LV.jp * Math.pow(10, (10 * J - 12) / 20), c = lvBus(d, L), h = hitBus(d, 1.6 + 0.4 * J, 0.75 * L, t + 0.4);
    crack({ t, gain: 0.3, dest: c, f: 3000, d: 0.006 }); // the stiletto's crack
    noise({ t, a: 0.0003, d: 0.012, gain: 1.0 + 2.0 * J, dest: h, filter: 'bandpass', f: 1600, f2: 900, q: 1.4, shaper: hardCurve }); // its bite into the grit
    for (let i = 0, n = 4 + Math.round(5 * J), tt = t + 0.004; i < n; i++, tt += crand(0.008, 0.013)) grain(tt, MV_LV.jpg * (0.8 + 1.2 * J) * (1 - 0.07 * i), h); // the grit pushed back
    noise({ buf: brown, t: t + 0.003, a: 0.003, d: 0.085 + 0.025 * J, gain: 1.0 + 1.2 * J, dest: h, filter: 'bandpass', f: 300, f2: 150, q: 1.2, shaper: softCurve }); // its chest
    tone({ type: 'sine', f: 105, f2: 50, t: t + 0.005, a: 0.004, d: 0.14 + 0.03 * J, gain: 0.9 - 0.1 * J, dest: c, fEnd: 0.075 }); // the push's kick
    clothSnap(t + 0.022, J > 0.4 ? 3 : 2, 0.8 + 1.0 * J, h); // the trousers snapped taut
    noise({ buf: brown, t, a: 0.002, d: 0.09 + 0.03 * I, gain: 1.2 + 0.6 * I, dest: d, filter: 'lowpass', f: 420 }); // the floor pushed away
    tone({ type: 'sine', f: 120, f2: 48, t: t + 0.003, a: 0.003, d: 0.13, gain: 0.75 + 0.2 * I, dest: d, fEnd: 0.08 }); // the kick under it
  }
  // Vee's double jump (jumps round 3, Neon: "a small synthetic chirp": no tone; 2026-12-07, the director: "the weird air blow effect"). It
  // was ~96% air (the whip and the cloth coming round as falling bands of noise, a 140 ms fwump of low noise); now from contact: the crack,
  // her trousers cracked taut with the flip (four grains of cloth 5-8 ms apart), the body's whip as a short knock (170 -> 72 Hz in 40 ms
  // and a 240 Hz brown thud), and the cloth coming round, two smaller grains ~60 ms later. Nothing over ~75 ms long
  function airSnap() { // (r2: the 170 -> 72 Hz sine and the 240 Hz band rang as a hollow wooden "pock": the body is a dead, clipped thud now and the cloth denser)
    if (!ok()) return; const t = now(), d = out('sfx', 0), L = MV_LV.as, c = lvBus(d, L), h = hitBus(d, 2.6, L, t + 0.3);
    crack({ t, gain: 0.6, dest: c, f: 3400, d: 0.004 });
    clothSnap(t + 0.001, 5, 1.3, h); // the trousers cracked taut
    for (let i = 0; i < 3; i++) noise({ t: t + 0.003 + i * crand(0.004, 0.007), a: 0.0003, d: crand(0.003, 0.005), gain: 1.4 * (1 - 0.2 * i), dest: h, filter: 'bandpass', f: crand(700, 1100), q: 0.9, shaper: hardCurve }); // the leather and the gear
    noise({ buf: brown, t: t + 0.003, a: 0.001, d: 0.022, gain: 2.2, dest: h, filter: 'lowpass', f: 320, q: 0.5, shaper: hardCurve }); // the body knock, dead
    clothSnap(t + 0.055, 2, 0.6, h); // the cloth coming round
  }
  // the player's dash: the air torn open, a short burst of jet, a thump
  // the dash: on the frame you press it, a snap, a flanged tear falling in pitch as the air goes by, a thump
  // (k: its level, 1 the dash's own; the supersonic stride's third beat and her gear shifts play it under that, veemove.js supersonicFx.
  // Squared: at 1 it is far into the mix's compressor, which gave a 0.35 back within 1 dB of the full dash)
  function dashTear(k = 1) {
    if (!ok()) return; const t = now(), d = out('sfx', 0); k *= k;
    crack({ t, gain: 0.7 * k, dest: d, f: 3200, d: 0.012 });
    flange({ t, d: 0.17, f0: 1400, f1: 380, gain: 1.2 * k, dest: d, fb: 0.78 });
    tone({ type: 'sine', f: 120, f2: 48, t, a: 0.002, d: 0.12, gain: 0.7 * k, dest: d });
  }
  // the levels of the moves' sounds rebuilt from contact (2026-12-07), each matched to the old one's A-weighted energy through the master chain
  const MV_LV = { jp: 1.6, jpg: 2.5, as: 0.33, cf: 0.6, cr: 0.7, crt: 9, crf: 1, ld: 2.7, pl: 1.5, dk: 3, ad: 0.24 }; // (r2: pl pivotLaunch's contact, dk driveKick's grains, ad the air dash, crt the release's debris and settle, crf its front) // (jpg: jumpPush's grit, crt: the release's tail: the master's limiter holds their fronts, so their level is in their length)
  // The player's dash, say('dash') (2026-12-07, the director: "I also don't like dash sfx"). It was dashTear above: a crack, a 170 ms
  // flanged white-noise tear falling 1.4 kHz -> 380 Hz and a 120 -> 48 Hz sine, 91% of its A-weighted energy the flanged air (dashTear
  // stays for the ultra sprint's gear shifts and tears and the rest). Now no whoosh: contact, in the heel's language (heelScrape), nothing
  // held, all of it in ~110 ms, at the old one's A-weighted level. A, a burst off the floor: the heel's crack and a hard 1.7 -> 0.9 kHz bite
  // into the grit, the body leaving (a 95 -> 46 Hz thump in 40 ms, a 260 Hz brown knock), six grains of grit kicked back in ~50 ms and the
  // trousers snapped taut (three grains of cloth 6-9 ms apart). B, a two-beat stomp: both heels driven in 32 ms apart, each a crack, a bite
  // and a low knock, a sub under the second, then the grit thrown after them scattering out to ~110 ms. DASH: which one plays (B kept)
  // (2026-12-07, the director on A in the game: "I hear the new dash sfx, don't like it". Five more ideas built to audition, none wired: 1 WEIGHT,
  // almost all low end, one deep short body launch (a 70 -> 45 Hz thump, a soft knock on top); 2 STEEL, her gear not the floor: the saya's
  // and the tsuba's dry inharmonic tick-and-ring, a short rattle of the fittings, over a small low thud; 3 CLOTH, heavy fabric: the wide
  // trousers and hem cracking taut, three dense low-mid grains (500-1100 Hz), deeper and duller than clothSnap, over a body thud; 4 STOMP,
  // one hard heel strike, a crack and a thump, done in 40 ms; 5 HEEL, the heelScrape's own tick and grains in a 65 ms burst, densest and
  // loudest at the start, the heel ripping back off the floor. DASH picks one; DASH_LVS: each at the current dash's A-weighted energy)
  const DASH = 'A', DASH_LVS = { A: 0.24, B: 0.19, 1: 0.5, 2: 0.65, 3: 0.35, 4: 0.7, 5: 0.25 }, DASH_LV = DASH_LVS[DASH]; // (r3: A +2.8 dB, "level is polite") // (each matched to the old dash's A-weighted energy through the master chain)
  function grain(t, g, dest, f = crand(600, 1400), d = crand(0.004, 0.009)) { // one grain of grit: a low-mid crunch over a ~260 Hz body (the heel's)
    noise({ t, a: 0.0004, d, gain: 1.6 * g, dest, filter: 'bandpass', f, f2: f * 0.7, q: 1.4, shaper: softCurve });
    noise({ buf: brown, t, a: 0.001, d: 0.012, gain: 0.8 * g, dest, filter: 'bandpass', f: 260, q: 1.2 });
  }
  function clothSnap(t, n, g, dest) { // fabric snapped taut: n grains of 3-6 ms, 6-9 ms apart, hard-clipped (no swept band, no hiss)
    for (let i = 0, tt = t; i < n; i++, tt += crand(0.006, 0.009)) noise({ t: tt, a: 0.0003, d: crand(0.003, 0.006), gain: g * (1 - 0.22 * i), dest, filter: 'bandpass', f: crand(1300, 2400), q: 1.6, shaper: hardCurve });
  }
  function dashBurst() {
    if (!ok()) return; const t = now(), o = out('sfx', 0), h = hitBus(o, 2.6, DASH_LV, t + 0.3), c = lvBus(o, DASH_LV);
    if (DASH === 'A') {
      crack({ t, gain: 0.9, dest: c, f: 2600, d: 0.005 }); // the heel's crack
      noise({ t, a: 0.0003, d: 0.014, gain: 2.0, dest: h, filter: 'bandpass', f: 1700, f2: 900, q: 1.4, shaper: hardCurve }); // its bite into the grit
      tone({ type: 'sine', f: 95, f2: 46, t: t + 0.002, a: 0.002, d: 0.07, gain: 1.1, dest: c, fEnd: 0.04 }); // the body leaving
      noise({ buf: brown, t: t + 0.002, a: 0.001, d: 0.03, gain: 1.6, dest: h, filter: 'bandpass', f: 260, q: 1.2, shaper: softCurve }); // its knock
      for (let i = 0, tt = t + 0.004; i < 9; i++, tt += crand(0.0035, 0.0045)) grain(tt, 1.1 * (1 - 0.08 * i), h, crand(700, 2000), crand(0.003, 0.008)); // (r2) the traction rip: B's boot-scuff grit, dense, 4-40 ms
      tone({ type: 'sine', f: 90, f2: 58, t: t + 0.004, a: 0.003, d: 0.08, gain: 1.2, dest: c, fEnd: 0.05 }); // (r2) the chest thump, deeper
      for (let i = 0, tt = t + 0.042; i < 4; i++, tt += crand(0.007, 0.01)) grain(tt, 0.7 * (1 - 0.15 * i), h); // the grit kicked back
      clothSnap(t + 0.028, 3, 1.1, h); // the trousers snapped taut
    } else if (DASH === '1') { // WEIGHT
      const w = hitBus(o, 5, 0.5 * DASH_LV, t + 0.4); // (driven: its harmonics at 140-280 Hz are what a speaker plays of it)
      tone({ type: 'sine', f: 70, f2: 45, t, a: 0.003, d: 0.12, gain: 0.6, dest: w, fEnd: 0.06 }); // the mass leaving
      noise({ buf: brown, t, a: 0.002, d: 0.06, gain: 2.5, dest: h, filter: 'lowpass', f: 180, shaper: softCurve });
      noise({ buf: brown, t: t + 0.001, a: 0.001, d: 0.04, gain: 16, dest: h, filter: 'bandpass', f: 260, q: 0.8, shaper: softCurve }); // a soft knock on top
    } else if (DASH === '2') { // STEEL
      ring({ f: 2300, partials: [1, 1.48, 2.13, 2.9], t, d: 0.04, gain: 0.8, dest: c, verbAmt: 0 }); crack({ t, gain: 0.6, dest: c, f: 3500, d: 0.002 }); // the saya's koiguchi
      ring({ f: 3300, partials: [1, 1.37, 2.41], t: t + 0.012, d: 0.03, gain: 0.55, dest: c, verbAmt: 0 }); crack({ t: t + 0.012, gain: 0.4, dest: c, f: 4000, d: 0.0015 }); // the tsuba
      for (let i = 0; i < 3; i++) ring({ f: crand(1600, 2600), partials: [1, 1.53, 2.7], t: t + 0.022 + i * crand(0.007, 0.011), d: 0.015, gain: 0.4 * (1 - 0.25 * i), dest: c, verbAmt: 0 }); // the fittings rattling
      tone({ type: 'sine', f: 110, f2: 60, t, a: 0.002, d: 0.05, gain: 0.2, dest: c, fEnd: 0.035 }); noise({ buf: brown, t, a: 0.001, d: 0.025, gain: 0.8, dest: h, filter: 'lowpass', f: 250, shaper: softCurve }); // a small thud
    } else if (DASH === '3') { // CLOTH
      for (let i = 0, tt = t; i < 3; i++, tt += crand(0.008, 0.012)) { const f = crand(500, 1100);
        noise({ t: tt, a: 0.0005, d: crand(0.006, 0.012), gain: 3.3 * (1 - 0.2 * i), dest: h, filter: 'bandpass', f, q: 1, shaper: softCurve });
        noise({ buf: brown, t: tt, a: 0.001, d: 0.014, gain: 1.2 * (1 - 0.2 * i), dest: h, filter: 'bandpass', f: f * 0.4, q: 1 }); } // the trousers and hem cracking taut
      tone({ type: 'sine', f: 100, f2: 55, t, a: 0.002, d: 0.06, gain: 0.9, dest: h, fEnd: 0.04 }); noise({ buf: brown, t, a: 0.001, d: 0.04, gain: 1.2, dest: h, filter: 'bandpass', f: 200, q: 1, shaper: softCurve }); // the body
    } else if (DASH === '4') { // STOMP
      crack({ t, gain: 0.5, dest: c, f: 2200, d: 0.006 }); // the crack
      noise({ t, a: 0.0003, d: 0.02, gain: 4.5, dest: h, filter: 'bandpass', f: 1200, f2: 700, q: 1.1, shaper: hardCurve }); // the heel into the concrete
      const w = hitBus(o, 4, 0.6 * DASH_LV, t + 0.3); tone({ type: 'sine', f: 120, f2: 55, t: t + 0.001, a: 0.002, d: 0.036, gain: 1, dest: w, fEnd: 0.025 }); // the thump, driven
      noise({ buf: brown, t, a: 0.001, d: 0.035, gain: 4.5, dest: h, filter: 'bandpass', f: 420, q: 0.9, shaper: softCurve });
    } else if (DASH === '5') { // HEEL: heelScrape's tick and grains
      heelTick(t, 1, h);
      for (let tt = t + 0.006, gap = 0.006; tt < t + 0.065; tt += gap * crand(0.8, 1.2), gap = Math.min(0.016, gap * 1.18)) heelGrain(tt, 1.25 * (1 - 0.7 * (tt - t) / 0.065), h);
    } else {
      for (let k = 0; k < 2; k++) { const tk = t + 0.032 * k; // both heels driven in
        crack({ t: tk, gain: 0.8, dest: c, f: 2400 + 300 * k, d: 0.005 });
        noise({ t: tk, a: 0.0003, d: 0.01, gain: 1.6, dest: h, filter: 'bandpass', f: 1400, f2: 800, q: 1.4, shaper: hardCurve });
        tone({ type: 'sine', f: 120, f2: 55, t: tk, a: 0.002, d: 0.05, gain: 0.9, dest: c, fEnd: 0.03 });
        noise({ buf: brown, t: tk, a: 0.001, d: 0.03, gain: 1.4, dest: h, filter: 'bandpass', f: 220, q: 1.2, shaper: softCurve }); }
      tone({ type: 'sine', f: 80, f2: 40, t: t + 0.032, a: 0.003, d: 0.09, gain: 0.8, dest: c, fEnd: 0.06 }); // the weight under the second
      for (let i = 0; i < 8; i++) { const tt = t + 0.04 + 0.075 * Math.pow(i / 8, 0.7); grain(tt, 0.8 * (1 - 0.08 * i), h, crand(700, 2000), crand(0.003, 0.008)); // the grit thrown, scattering
        if (Math.random() < 0.3) crack({ t: tt, gain: 0.15, dest: c, f: crand(2500, 3500), d: 0.002 }); }
    }
  }
  // say('airDash') (r2, 2026-12-07: it was gasBurst, a rig hiss, 98% air): a dash with no floor, in the dash's family: the cloth cracked taut,
  // a tight body knock and the saya's metal tick, ~60 ms
  function airBurst() {
    if (!ok()) return; const t = now(), o = out('sfx', 0), L = MV_LV.ad, c = lvBus(o, L), h = hitBus(o, 2.2, L, t + 0.3);
    clothSnap(t, 3, 1.4, h); // the cloth cracked
    tone({ type: 'sine', f: 140, f2: 62, t: t + 0.002, a: 0.002, d: 0.05, gain: 0.9, dest: c, fEnd: 0.035 }); // the body's knock
    noise({ buf: brown, t: t + 0.002, a: 0.001, d: 0.025, gain: 1.5, dest: h, filter: 'lowpass', f: 300, shaper: hardCurve });
    noise({ buf: brown, t: t + 0.003, a: 0.002, d: 0.045, gain: 2.4, dest: h, filter: 'bandpass', f: 180, q: 0.9, shaper: softCurve }); // (r3) the whole body in it: 120-250 Hz
    tone({ type: 'sine', f: 230, f2: 120, t: t + 0.003, a: 0.002, d: 0.04, gain: 0.7, dest: c, fEnd: 0.03 });
    crack({ t: t + 0.014, gain: 0.3, dest: c, f: 4200, d: 0.002 }); ring({ f: 3900, partials: [1, 1.52], t: t + 0.014, d: 0.022, gain: 0.07, dest: c, verbAmt: 0 }); // the saya's tick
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
  // ── the films' charge beats (CS-239, FB-1002, 2026-10-19; js/beatfx.js): each its own sound, deep and layered, nothing orchestral
  // (rule 9; the deep kit's lesson: layers of the physical thing). The sound leads the light by about a film frame (RESEARCH, standard 14).
  // Fist Close: a dry crush as the light closes on the fist, then its burst two film frames on: a whump that opens, a sub, the arcs' crackle
  function beatFist() {
    if (!ok()) return;
    const t = now(), d = out('sfx', 0), t1 = t + 2 / 24 - 0.012;
    noise({ t, a: 0.002, d: 0.05, gain: 0.35, dest: d, filter: 'bandpass', f: 1800, q: 2.2 }); // the crush: knuckles, leather
    crack({ t: t + 0.004, gain: 0.22, dest: d, f: 4200, d: 0.008 });
    noise({ buf: pink, t: t1, a: 0.012, d: 0.24, gain: 0.38, dest: d, filter: 'lowpass', f: 300, f2: 3200, fTime: 0.08, q: 0.9 }); // the burst
    crunch({ t: t1, f: 2300, d: 0.06, gain: 0.5, dest: d }); // its bright snap (standard 17: the crunch sits high), so it reads over a fight's score
    sub({ t: t1, f: 85, f2: 46, d: 0.22, gain: 0.3, dest: d });
    crackle({ t: t1, d: 0.35, n: 8, gain: 0.15, dest: d }); // the arcs
  }
  // Flare-up: the pillar's fall (a tearing air, high to low, in a film frame), its landing (a sub thump with a bright crunch: standard 17),
  // then the flame: a hiss above the gather's score (lowpassed at 420 Hz, CS-020), flickering, held while the aura holds and settling with
  // it. No dip anywhere: the score and the Counter's own sounds own the gather (HQ, 2026-10-19). beatFlareEnd lets it go
  let flame = null;
  function beatFlare(delay = 0) {
    if (!ok()) return; beatFlareEnd(true);
    const t = now() + delay, d = out('sfx', 0), tl = t + 2 / 24 - 0.02;
    noise({ t: t + 1 / 24 - 0.03, a: 0.004, d: 0.07, gain: 0.3, dest: d, filter: 'bandpass', f: 7000, f2: 900, q: 1.6 }); // the tear
    thump({ t: tl, f: 50, d: 0.45, gain: 0.7, dest: d, click: 0.3 });
    crunch({ t: tl, f: 2300, d: 0.05, gain: 0.35, dest: d });
    const src = ctx.createBufferSource(); src.buffer = pink; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 650;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.7;
    const am = ctx.createGain(); am.gain.value = 0.7; const lfo = ctx.createOscillator(); lfo.frequency.value = 7.3; const lg = ctx.createGain(); lg.gain.value = 0.3; lfo.connect(lg); lg.connect(am.gain); // the flicker
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tl); g.gain.linearRampToValueAtTime(0.09, tl + 4 / 24); g.gain.setValueAtTime(0.09, tl + 44 / 24); g.gain.linearRampToValueAtTime(0.03, tl + 53 / 24); // up with the aura, held 40 frames, down to its ember
    src.connect(hp); hp.connect(bp); bp.connect(am); am.connect(g); g.connect(d); src.start(tl); lfo.start(tl); src.stop(tl + 20); lfo.stop(tl + 20); // (a backstop: never a loop left running)
    flame = { src, lfo, g };
  }
  function beatFlareEnd(cut = false) {
    if (!flame || !ctx) return; const f = flame, t = now(); flame = null;
    f.g.gain.cancelScheduledValues(t); f.g.gain.setValueAtTime(Math.max(0.0001, f.g.gain.value), t); f.g.gain.linearRampToValueAtTime(0.0001, t + (cut ? 0.02 : 9 / 24));
    f.src.stop(t + 0.45); f.lfo.stop(t + 0.45);
  }
  // Catch, after a boss's or a heavy's kill (never on a parry: its ring stays alone, rule 3): the body humming as it glows, a sub that
  // swells and goes, and the glints' sizzle, well under what's round it
  function beatCatch(delay = 0.2) { // (with the glow; after a boss's hush: beatfx.js)
    if (!ok()) return;
    const t = now() + delay, d = out('sfx', 0);
    tone({ type: 'sine', f: 58, f2: 50, t, a: 0.12, d: 0.5, gain: 0.08, dest: d });
    noise({ t, a: 0.1, d: 0.45, gain: 0.05, dest: d, filter: 'bandpass', f: 2400, q: 1.1 }); // the glow's breath, in the mids where a laptop hears it
    noise({ t, a: 0.08, d: 0.5, gain: 0.05, dest: d, filter: 'highpass', f: 5500, q: 0.7 }); // the glints' sizzle
    crackle({ t, d: 0.45, n: 12, gain: 0.05, dest: d });
  }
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
    const d = out('sfx', 0), S = curV && curV.e ? sizeOf(curV.e) : 0, L = S ? (a, b) => a + b * S : (a, b) => a + b; // (the mix: its length from the charge, level 3 today's, no ceiling: S)
    // the drop
    crack({ t, gain: 1, dest: d, f: 1800, d: 0.08 });
    sub({ t, f: 95, f2: S > 1 ? Math.max(18, 24 / Math.sqrt(S)) : 24, d: (S ? L(0.6, 1) : 1.6) + power * 0.2, gain: 1.2, dest: d });
    noise({ buf: brown, t, a: 0.004, d: S ? L(1, 1.2) : 2.2, gain: 1.2, dest: d, filter: 'lowpass', f: 6000, f2: 120, q: 0.9, shaper: hardCurve, verbAmt: 0.5, fTime: S ? L(0.7, 0.9) : 1.6 });
    noise({ t, a: 0.002, d: 0.6, gain: 0.7, dest: d, filter: 'bandpass', f: 5000, f2: 300, q: 0.6, verbAmt: 0.6 });
    // a steel chord that hangs in the air
    const chord = [0, 7, 12, 15, 19, 24];
    chord.slice(0, 3 + Math.min(3, Math.floor(S ? 1.5 * S : power))).forEach((s, i) => {
      ring({ f: 330 * Math.pow(2, s / 12), t: t + i * 0.012, gain: 0.14, d: S ? L(1.6, 1.6) : 3.2, dest: d, verbAmt: 1.1, partials: [1, 2.01, 3.02] });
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
    if (!diving && typeof Player !== 'undefined' && Player.hero === 'vee') { fallV = 0; // (r2, 2026-12-07, the director's "air blow": no falling wind under Vee, only a dive's; her rush's wind as it was)
      if (Player.state === 'dash') hs = Math.min(hs, Player.preDashSpeed || 0); } // (r3: nor a dash's: its wind is the speed she brought into it, the sprint's bed or nothing; the ultra sprint's launch is not a dash)
    const t = now(), airV = Math.max(fallV - 8, (hs - 9.5) * 1.35), k = Math.max(0, airV);
    const rushShear = hs > 13.5 ? clamp01((hs - 13.5) / 10) : 0;
    // The rush on the ground (2026-12-05, the user: "the wind sfx during ultra sprint is painfully loud"): the law above took the wind's
    // band up to ~2-2.7 kHz and +20 dB over 13.5-33 m/s, the whole rush ~12 LU over the sprint (scratch/vee_sound). On the ground, or a
    // hop in the rush, it now rises gently and stays low (a band ≤ ~1.2 kHz, ~-10 dB at 33 m/s); a dive, or a real fall (14-22 m/s
    // down), is the old law, unchanged. At or under 13.5 m/s the two are the same sound.
    const old = diving ? 1 : clamp01((fallV - 14) / 8), kN = Math.max(0, fallV - 8, Math.min(5.4, (hs - 9.5) * 1.35)), s = hs > 13.5 ? clamp01((hs - 13.5) / 20) : 0;
    const mix = (a, b) => b + (a - b) * old;
    glide(windG.gain, muted ? 0 : mix(Math.min(0.55, k * 0.0085 + rushShear * 0.14) * (diving ? 1.3 : 1), kN * 0.0085 + s * 0.07), t, 0.08);
    glide(windF.frequency, mix(Math.min(9000, 350 + k * 34 + rushShear * 950), 350 + kN * 34 + s * 400), t, 0.1);
    glide(roarG.gain, muted ? 0 : mix(Math.min(0.8, (diving ? Math.max(0, fallV - 22) * 0.012 : 0) + rushShear * 0.22), s * 0.12), t, 0.1);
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
  // (2026-12-10, round 2, Neon: the boom held the master's limiter at its ceiling ~1.3 s and buried her strikes: the same crack, chirp and
  // first slam, its boom's sine falling after 30% of its length, its sub, tail and tear shorter and lower: off the ceiling by ~0.6 s, the first
  // 0.5 s within 0.4 dB (dev/tools/vee-steps.mjs's launch window))
  function rushBreak(k = 1, bonus = 0) {
    if (!ok()) return;
    hush(0.035);                                      // the cut before the slam
    const t = now() + 0.04, d = out('sfx', 0), g = 0.6 + 0.4 * k;
    jet({ t, d: 0.6 + 0.6 * k, f0: 130 + bonus * 3, glide: 1.4, gain: 0.16 + 0.1 * k, dest: d });
    explode({ t, size: 0.2 + 0.25 * k + bonus * 0.03, dest: d, held: 0.3 });
    chirp({ t, f0: 3200, f1: 35, d: 0.45 + 0.3 * k, gain: 0.45 + 0.3 * k, dest: d, verbAmt: 0.3 });
    tail({ t: t + 0.02, d: 0.7 + 0.9 * k, gain: 0.2 + 0.14 * k, dest: d });
    crack({ t, gain: 0.9 * g, dest: d, f: 3200, d: 0.03 });
    crack({ t: t + 0.012, gain: 0.5 * g, dest: d, f: 7000, d: 0.015 });
    sub({ t, f: 70, f2: 24, d: 0.6, gain: 0.65 * g, dest: d });
    noise({ t, a: 0.003, d: 0.35 + 0.2 * k, gain: 0.4 * g, dest: d, filter: 'bandpass', f: 6000, f2: 300, q: 0.8, fTime: 0.5, verbAmt: 0.45 }); // the tear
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
  function jumpLaunch(c, tier, g = 1) { // (g: the release's size by the charge, movement.js relK: 1 at full and every tier)
    if (!ok()) return;
    if (tier > 0) hush(0.03);
    const t = now() + (tier > 0 ? 0.035 : 0), d = out('sfx', 0), k = c * 0.5 + Math.min(5, tier) * 0.4; strain(tier, { d: 0.8, t });
    tier = Math.min(tier, 5 + Math.log2(1 + Math.max(0, tier - 5))); // the rest grows slowly past the ceiling; the strain is what grows
    if (tier > 0) { slam({ t, size: Math.min(1.2, tier / 4), dest: d }); jet({ t, d: Math.min(2.5, 0.35 + tier * 0.12), f0: 120, glide: 1.6, gain: 0.12 + tier * 0.04, dest: d }); }
    if (tier >= 3) explode({ t, size: Math.min(6, (tier - 2) * 0.3), dest: d });
    sub({ t, f: 90, f2: 30, d: Math.min(2.5, 0.3 + tier * 0.08), gain: (0.5 + k * 0.4) * g, dest: d });
    noise({ buf: brown, t, a: 0.003, d: Math.min(2.5, 0.25 + tier * 0.06), gain: (0.4 + k * 0.3) * g, dest: d, filter: 'lowpass', f: 1800, f2: 150, fTime: 0.25, shaper: softCurve });
    noise({ t: t + 0.02, a: 0.02, d: Math.min(2.5, 0.35 + tier * 0.1), gain: (0.15 + tier * 0.06) * g, dest: d, filter: 'bandpass', f: 500, f2: 4000, q: 0.9, fTime: 0.35, verbAmt: 0.35 }); // the air rushing past, upward
    if (tier > 0) crack({ t, gain: 0.3 + tier * 0.1, dest: d, f: 2400, d: 0.025 });
  }
  function rushBurn(bonus) { // Weight poured into the step: each one a notch higher
    if (!ok()) return;
    const t = now(), d = out('sfx', 0);
    tone({ type: 'triangle', f: 330 * Math.pow(2, Math.min(6, bonus) / 12 / 1.2), t, a: 0.002, d: 0.12, gain: 0.12, dest: d, verbAmt: 0.3 });
    crack({ t, gain: 0.15, dest: d, f: 4000, d: 0.01 }); strain(bonus / 1.2, { d: 0.3, gain: 0.3, kind: 'rush' });
  }
  // the stride's own (veemove.js supersonicFx): a gear shift (gear 1-4: 15.5, 22.5, 30, 38 m/s) and the tear on a footfall every ~0.5 s
  function rushGear(gear = 1) { dashTear(0.38 + 0.16 * gear); }
  function rushTear(k = 0.3) { dashTear(k); }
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
  // ── the cycle (cycle.js; CS-030's 00:50 flight): its engine held (a two-stroke's saw and its sub, the pitch with the speed, a hiss of air
  // over it past 20 m/s; the boost's whine on top), the boost's kick, a landing off a ramp, a bump into a wall, a crash. All in code (rule 9)
  let cyO = null, cyO2, cyF, cyG, cyN, cyNF, cyNG, cyW, cyWG;
  function cycleEngine(k = 0, v = 0, boost = false) { // held: 0 stops it
    if (!ctx || !started) return;
    if (!cyO && k > 0) {
      cyO = ctx.createOscillator(); cyO.type = 'sawtooth'; cyO2 = ctx.createOscillator(); cyO2.type = 'square';
      cyF = ctx.createBiquadFilter(); cyF.type = 'lowpass'; cyF.Q.value = 2.2; cyG = ctx.createGain(); cyG.gain.value = 0;
      cyO.connect(cyF); cyO2.connect(cyF); cyF.connect(cyG); cyG.connect(sfx); cyO.start(); cyO2.start();
      cyN = ctx.createBufferSource(); cyN.buffer = white; cyN.loop = true; cyNF = ctx.createBiquadFilter(); cyNF.type = 'bandpass'; cyNF.Q.value = 0.7; cyNF.frequency.value = 2400;
      cyNG = ctx.createGain(); cyNG.gain.value = 0; cyN.connect(cyNF); cyNF.connect(cyNG); cyNG.connect(sfx); cyN.start();
      cyW = ctx.createOscillator(); cyW.type = 'triangle'; cyWG = ctx.createGain(); cyWG.gain.value = 0; cyW.connect(cyWG); cyWG.connect(sfx); cyW.start();
    }
    if (!cyO) return;
    const t = now(), m = muted ? 0 : 1, u = Math.min(1, v / 36), f = 38 + 120 * u + (boost ? 18 : 0);
    glide(cyO.frequency, f, t, 0.08); glide(cyO2.frequency, f * 0.5, t, 0.08); glide(cyF.frequency, 260 + 1700 * u + (boost ? 600 : 0), t, 0.08);
    glide(cyG.gain, k > 0 ? (0.028 + 0.03 * u) * m : 0, t, k > 0 ? 0.05 : 0.12);
    glide(cyNG.gain, k > 0 ? 0.03 * Math.max(0, u - 0.5) * 2 * m : 0, t, 0.1); glide(cyNF.frequency, 1600 + 2600 * u, t, 0.1);
    glide(cyW.frequency, 900 + 1400 * u, t, 0.1); glide(cyWG.gain, k > 0 && boost ? 0.012 * m : 0, t, 0.06);
    if (k <= 0) { const a = cyO, b = cyO2, c = cyN, w = cyW, g = [cyG, cyNG, cyWG]; cyO = null; setTimeout(() => { try { for (const o of [a, b, c, w]) { o.stop(); o.disconnect(); } for (const q of g) q.disconnect(); } catch (e) { /* gone */ } }, 500); }
  }
  function cycleBoost() {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    crack({ t, gain: 0.2, dest: d, f: 3200, d: 0.012 });
    noise({ t, a: 0.004, d: 0.45, gain: 0.32, dest: d, filter: 'bandpass', f: 900, f2: 4200, q: 1.2, fTime: 0.4 });
    tone({ type: 'sawtooth', f: 90, f2: 260, t, a: 0.01, d: 0.4, gain: 0.12, dest: d });
    sub({ t, f: 70, f2: 40, d: 0.25, gain: 0.35, dest: d });
  }
  function cycleLand(k = 0.5) {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    sub({ t, f: 95, f2: 34, d: 0.2 + 0.12 * k, gain: 0.35 + 0.35 * k, dest: d });
    noise({ t, a: 0.001, d: 0.12 + 0.1 * k, gain: 0.22 + 0.2 * k, dest: d, filter: 'lowpass', f: 1400, f2: 300, fTime: 0.15 });
    crack({ t: t + 0.01, gain: 0.08 + 0.1 * k, dest: d, f: 2400, d: 0.01 }); // (the forks bottoming)
  }
  function cycleBump(k = 0.5) {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    sub({ t, f: 120, f2: 50, d: 0.14, gain: 0.25 + 0.3 * k, dest: d });
    noise({ t, a: 0.001, d: 0.09, gain: 0.18 + 0.16 * k, dest: d, filter: 'bandpass', f: 700, q: 1.4 });
  }
  function cycleCrash(k = 0.6) {
    if (!ok()) return; const t = now(), d = out('sfx', 0);
    sub({ t, f: 80, f2: 28, d: 0.4, gain: 0.7, dest: d });
    noise({ buf: brown, t, a: 0.001, d: 0.5, gain: 0.5, dest: d, filter: 'lowpass', f: 900, f2: 120, fTime: 0.5 });
    noise({ t: t + 0.03, a: 0.005, d: 0.7 + 0.4 * k, gain: 0.2, dest: d, filter: 'bandpass', f: 3800, f2: 1600, q: 3, fTime: 0.8 }); // the scrape along the street
    for (let i = 0; i < 4; i++) crack({ t: t + 0.05 + i * 0.07 + Math.random() * 0.04, gain: 0.12, dest: d, f: 3000 + Math.random() * 3000, d: 0.012 }); // the bits of it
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
    if (drive) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(drive); ws.oversample = '2x'; retire(ws); node.connect(ws); node = ws; }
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
    const ws = ctx.createWaveShaper(); ws.curve = distCurve(3); retire(ws, t + d + 0.15);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.002); g.gain.setTargetAtTime(gain * 0.55, t + 0.03, 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const dc = ctx.createBiquadFilter(); dc.type = 'highpass'; dc.frequency.value = 22;
    o.connect(ws); ws.connect(dc); dc.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02); vEnd(t + d);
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
    times.forEach((dt, i) => { const dl = ctx.createDelay(0.5); dl.delayTime.value = dt; retire(dl); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp / (i + 1); const g = ctx.createGain(); g.gain.value = gain * wetK / (i + 1); const p = ctx.createStereoPanner(); p.pan.value = i ? 0.6 : -0.6; src.connect(dl); dl.connect(f); f.connect(g); g.connect(p); p.connect(bakeCap ? bakeCap.slap : sfx); });
  }
  // Fire: a roar (noise in the low mids, breathing) with crackle in it.
  function roar({ t = now(), d = 0.7, gain = 0.3, dest, f = 700 }) {
    noise({ buf: pink, t, a: 0.03, d, gain, dest, filter: 'bandpass', f, f2: f * 0.5, q: 0.8, fTime: d, shaper: softCurve });
    crackle({ t: t + 0.02, d: d * 0.9, n: Math.round(d * 40), gain: gain * 0.7, dest });
  }

  // ── Combat Gods hits (CS-050, CS-222, 2026-10-17; RESEARCH "Jhanzou's Combat Gods" part 8, dev/refs/combat-gods/tables/sfx-hits.csv) ──
  // Try options → Both → "Combat Gods hits", B. The films' 53 hits read against their score: weight is the sub's length and the snap's
  // height, almost nothing else (a light clash 38 ms of sub and a snap +9 dB, a heavy 130-300 ms and +16, the one-inch punch 855 ms and
  // +28); no hit rings (the highs gone in 140-400 ms; the clash a short bright burst, not a bell); a pitched whoosh rising ~200 to 400 Hz
  // in the 150 ms before a heavy, stopped dead at the contact; the score dipping before it (-7 dB, -21 before the one-inch); the crunch
  // centred high, 2-2.5 kHz. Everything lands on the contact: nothing waits for the freeze to end. Classic (A) is untouched (rule 12);
  // the parry's Ashina ring is the parry's (rule 3). CG_DB: the level trim against Classic, measured (the commit has the numbers). No rooftops send:
  // the rooftops' tail held every hit's lows for a second (a light cut measured 0.98 s of lows with it, 0.07 s without)
  const CG_DB = { light: 2.4, heavy: -2.9, fin: -5.4, clash: -7.6, clashH: -6.5, kill: 1.3, body: -4.4 }, CG_K = { lead: 1 };
  function cgBus(pan, drive, db, world = false) { const was = trimDb; trimDb = db; try { return bus2(pan, { drive, space: 0, world, comp: false }); } finally { trimDb = was; } } // (the trim after the drive, which flattens any gain set before it; no compressor: it clamped the snap and, letting go over 90 ms, pumped the held sub up after it)
  const cgOn = () => typeof Variant !== 'undefined' && Variant.is('cgHits', 'B');
  let cgAt = -1, cgW = null; const cgN = { hit: 0, clash: 0, kill: 0, body: 0, dip: 0, lead: 0 }, cgSeen = new WeakSet(), cgDipped = new WeakSet(); // (the attacks already led, kept here: nothing written onto the game's state)
  function cgSub({ t, d, f = 52, gain = 0.6, dest, fall = 1 }) { // the sub, as long as the blow is heavy: a knock dropping to its note in 10 ms, held, gone at d
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 2.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.01); if (fall !== 1) o.frequency.exponentialRampToValueAtTime(f * fall, t + d);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.006); g.gain.setValueAtTime(gain, t + Math.max(0.007, d * 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02); vEnd(t + d); // (no shaper of its own: a saturated sub measured 10 LU louder than the whole Classic hit and swelled for 150 ms; the bus's drive is enough)
  }
  function cgBurst({ t, d = 0.15, gain = 0.4, dest, f = 2300 }) { // a clash's top: a short bright burst, 1 to 18 kHz, no tone in it
    noise({ t, a: 0.0003, d, gain, dest, filter: 'highpass', f: 1000, q: 0.5 });
    noise({ t, a: 0.0003, d: d * 0.5, gain: gain * 0.9, dest, filter: 'bandpass', f, q: 0.9, shaper: hardCurve });
  }
  function cgWhoosh(t, d, k) { // the whoosh leading a heavy: narrow bands of air rising 200 to 400 Hz (and two above it), cut dead at the contact
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(k * CG_K.lead, t + d); g.gain.setValueAtTime(k * CG_K.lead, t + d); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.004); g.connect(out('sfx', 0));
    for (const [m, q, lv] of [[1, 6, 13], [2, 4, 5.5], [5, 1.4, 1.5]]) {
      const s = ctx.createBufferSource(); s.buffer = pink; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(200 * m, t); bp.frequency.exponentialRampToValueAtTime(400 * m, t + d);
      const lg = ctx.createGain(); lg.gain.value = lv; s.connect(bp); bp.connect(lg); lg.connect(g); s.start(t, crand(0, 1.5)); s.stop(t + d + 0.05);
    }
    return g;
  }
  function cgDuck(db, hold) { // the score and the world dip under a heavy on its way in (the music bus and the world bus; never the effects)
    if (!ctx || realSfx) return; if (bakeCap) { bakeCap.unsafe = true; return; } const t = now(), k = Math.pow(10, db / 20);
    for (const p of [world.gain, musicBus && musicBus.gain]) { if (!p) continue; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(k, t + 0.05); p.setValueAtTime(k, t + hold); p.linearRampToValueAtTime(1, t + hold + 0.03); }
  }
  function cgContact(t) { // the blow lands: the whoosh stops dead, the dip comes back up with it
    if (cgW && t - cgW.t < 0.4) { const p = cgW.g.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); } p.linearRampToValueAtTime(0.0001, t + 0.004); cgW = null; }
    if (realSfx || bakeCap) return; for (const p of [world.gain, musicBus && musicBus.gain]) { if (!p || p.value > 0.98) continue; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(1, t + 0.012); }
  }
  function cgLead() { // each frame (guard): a heavy cut on its way in dips the score at once, and its whoosh starts 150 ms before the blade can land
    if (!cgOn() || typeof Player === 'undefined') return;
    for (const P of [Player, typeof Partner !== 'undefined' && Partner]) {
      const at = P && P.state === 'attack' && P.attack, def = at && at.def; if (!def || !def.active || cgSeen.has(at)) continue;
      const pw = def.power || 1, rate = P.hero === 'vee' ? 0.62 : 1, left = Math.max(0, def.active[0] - at.t) / rate; if (pw < 1.5) { cgSeen.add(at); continue; }
      if (!cgDipped.has(at) && left > 0.05) { cgDipped.add(at); cgN.dip++; cgDuck(pw >= 2.2 ? -21 : -7, Math.min(0.6, left + 0.12)); }
      if (left <= 0.15) { cgSeen.add(at); cgN.lead++; const t = now(); cgW = { g: cgWhoosh(t, Math.max(0.08, left + 0.08), pw >= 2.2 ? 0.5 : 0.35), t }; } // (on past the window's start: the blade lands when it reaches them, and the contact cuts it)
    }
  }
  function cgHit({ pan = 0, power = 1, seq = 0, cut = 0 } = {}) { // a blade (or a boot) into a body, by its weight
    const t = now() + seq * 0.014, w = clamp((power - 1) / 1.0, 0, 1), fin = power >= 2.2, g = seq ? 0.55 : 1, v = CUT_VOICE[cut % 5], B = cgBus(pan, 0.8 + 0.6 * w, fin ? CG_DB.fin : CG_DB.light + (CG_DB.heavy - CG_DB.light) * w);
    cgAt = t; cgContact(t); cgN.hit++;
    if (fin) { // the one-inch punch: a 20 ms crack, then a held low tone falling slowly for most of a second, the top emptied
      snap({ t, gain: 2.4 * g, dest: B, bright: 1.6 }); noise({ t, a: 0.0002, d: 0.02, gain: 0.9 * g, dest: B, filter: 'highpass', f: 900, q: 0.5 }); crunch({ t, f: 2200 * v, d: 0.03, gain: 0.45 * g, dest: B });
      modal({ t: t + 0.002, mat: 'body', pitch: crand(0.8, 1), gain: 0.5 * g, dest: B }); cgSub({ t, d: 0.855, f: 150, fall: 0.68, gain: 0.05 * g, dest: B }); cgSub({ t, d: 0.4, f: 46, gain: 0.05 * g, dest: B }); return;
    }
    snap({ t, gain: (0.7 + 1.4 * w) * g, dest: B, bright: 1 + 0.5 * w }); // (the snap's height is the weight: +9 dB over the score for a light cut, +16 for a heavy)
    crunch({ t, f: (2000 + 400 * w) * v, d: 0.035 + 0.06 * w, gain: 0.45 * g, dest: B }); // (the crunch barely moves with weight: +4 to +10)
    modal({ t: t + 0.002, mat: 'body', pitch: crand(0.85, 1.15), gain: 0.35 * g, dest: B }); // flesh, barely ringing
    noise({ t, a: 0.0005, d: 0.14 + 0.05 * w, gain: 0.16 * g, dest: B, filter: 'highpass', f: 3000, q: 0.5 }); // the top, gone in ~150 ms
    cgSub({ t, d: 0.038 + 0.262 * w, f: 54 - 8 * w, gain: (0.16 - 0.1 * w) * g, dest: B }); // (long, not loud: held at full it filled the loudness window and every trim took the snap down with it)
  }
  function cgClash({ pan = 0, heavy = false, n = 0, world = false } = {}) { // steel on steel: a snap, a bright burst, a sub as long as the weight; higher each time they block (they're counting)
    const t = now(), g = 1, B = cgBus(pan, 1, heavy ? CG_DB.clashH : CG_DB.clash, world); cgAt = t; cgContact(t); cgN.clash++;
    snap({ t, gain: (heavy ? 2 : 1.1) * g, dest: B, bright: 1.5 });
    cgBurst({ t, d: heavy ? 0.22 : 0.13, gain: (heavy ? 0.45 : 0.32) * g, dest: B, f: 2300 * Math.pow(1.08, Math.min(6, n)) });
    crunch({ t, f: 2200 * Math.pow(1.08, Math.min(6, n)), d: heavy ? 0.09 : 0.04, gain: 0.3 * g, dest: B });
    cgSub({ t, d: heavy ? 0.25 : 0.038, f: heavy ? 48 : 56, gain: (heavy ? 0.07 : 0.15) * g, dest: B });
  }
  function cgKill({ pan = 0 } = {}) { // a kill in a crowd: a smaller, quicker sound (the dark frame carries it)
    const t = now(), g = 1, B = cgBus(pan, 0.8, CG_DB.kill); cgN.kill++;
    snap({ t, gain: 0.9 * g, dest: B, bright: 1.2 }); crunch({ t, f: 2000, d: 0.03, gain: 0.25 * g, dest: B });
    noise({ t, a: 0.0005, d: 0.17, gain: 0.13 * g, dest: B, filter: 'highpass', f: 3000, q: 0.5 }); cgSub({ t, d: 0.1, f: 48, gain: 0.15 * g, dest: B });
    duckWorld(0.6, 0.03, 0.12);
  }
  function cgBody({ pan = 0, big = false } = {}) { // you, hit: first contact, the fullest of the body hits (sub ~380 ms, every band held), no ear-ring
    const t = now(), g = 1, B = cgBus(pan, 1.2, CG_DB.body); cgContact(t); cgN.body++;
    snap({ t, gain: 1.6 * g, dest: B, bright: 1.3 }); crunch({ t, f: 1600, d: 0.12, gain: 0.45 * g, dest: B }); modal({ t: t + 0.002, mat: 'body', pitch: crand(0.8, 1), gain: 0.6 * g, dest: B });
    noise({ t, a: 0.0005, d: 0.4, gain: 0.1 * g, dest: B, filter: 'highpass', f: 2500, q: 0.5 }); cgSub({ t, d: big ? 0.5 : 0.384, f: 50, gain: 0.07 * g, dest: B });
  }
  const CG_SAY = { hit: cgHit, wheelHit: cgHit };
  const CG_FN = { enemyBlock: (o) => cgClash({ pan: o.pan, n: o.n, world: true }), // (their blade on yours, in the world's bus as Classic's is)
    enemyHit: () => now() - cgAt < 0.06 || (typeof Player !== 'undefined' && Player.state === 'attack') };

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
  // every loop her movement holds, let go: a pause stops the steps that would have (a sprint's charge paused on droned for the whole menu)
  function holdStop() {
    wind(0, false, 0); slideScrape(0); heelScrape(0); rushHum(0); diveDrone(0); lift(0); grappleReel(0); coilStrain(0, 0); for (const k in STRAIN) strainHold(k, 0);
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
    if (drive) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(drive); ws.oversample = '2x'; retire(ws); node.connect(ws); node = ws; }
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
  // (2026-10-13, FB-717, the user: "Yes our new SFX pass was sad and fail, get rid of it": Classic is the only set; an entry's second
  // recipe plays only for the actions that had no classic sound (OWN, below). The New and Deep kit sets went with their Try row)
  // Architecture has its own contact, material and falling-weight voices (CS-192). These also play in Classic.
  // Short middles carry on a phone; cached takes keep a whole facade from building hundreds of live synth chains.
  function townGlass(o) {
    const t=now(),B=bus2(o.pan||0,{world:true,drive:1.2,space:.16});
    snap({t,gain:.7,bright:1.6,dest:B});crunch({t:t+.006,f:3200,d:.035,gain:.4,dest:B});
    for(let i=0;i<7;i++)modal({t:t+.018+i*.033,mat:'katana',pitch:crand(1.4,2.7),gain:.008*(1-i*.09),damp:.08,dest:B});
    grit({t:t+.025,d:.65,n:22,f:6200,q:4,gain:.18,dest:B});
  }
  // a pane cracking under stress, not yet broken (HQ, 2026-10-30: the club's breakout cues the glass to strike, a crack every 1.6 s): a stress
  // tick, then a crackle running along the line, high and dry, and the pane's faint ring; no shards fall (that is the break's, town_glass)
  function clubCrack(o) {
    const t=now(),B=bus2(o.pan||0,{world:true,drive:1,space:.2});
    snap({t,gain:.22,bright:2.4,dest:B});
    for(let i=0,u=.018;i<7;i++,u+=.012+i*.006)crunch({t:t+u,f:crand(4200,6800),d:.009,gain:.16*(1-i*.11),q:2.4,dest:B});
    modal({t:t+.012,mat:'katana',pitch:crand(2.9,3.4),gain:.0045,damp:.06,dest:B});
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
  // ── a phase boss's sounds (boss.js; HQ, 2026-10-28: "Hal's servo whining before each blow"; rule 9, one each, synthesized) ──
  // the tell: a servo winding up under load before each blow, its pitch the move's (o.k 0..1: the slam low, the grab high), gear chatter on it,
  // a pneumatic breath at its top; placed by o.pan
  function bossServo(o = {}) {
    const t = now(), k = o.k ?? 0.5, D = 0.42 + 0.18 * (1 - k), f0 = 240 + 160 * k, B = bus2(o.pan || 0, { drive: 0.5, space: 0.08, world: true });
    tone({ type: 'sawtooth', f: f0, f2: f0 * 4.2, t, a: 0.03, d: D, fEnd: D * 0.95, gain: 0.07, dest: B });
    tone({ type: 'sine', f: f0 * 2, f2: f0 * 8.4, t, a: 0.03, d: D, fEnd: D * 0.95, gain: 0.05, dest: B });
    for (let i = 0; i < 7; i++) noise({ t: t + i * D / 8, a: 0.0005, d: 0.008, gain: 0.05 + 0.02 * i / 7, dest: B, filter: 'bandpass', f: 2600 + i * 220, q: 4 }); // (the gears)
    noise({ buf: pink, t: t + D * 0.82, a: 0.01, d: 0.16, gain: 0.08, dest: B, filter: 'highpass', f: 3000 }); // (the breath at its top)
  }
  // a phase gone: the frame groaning past its limit (a slow metal bend), a vent of steam, a clank as a plate locks in another place
  function bossPhase(o = {}) {
    const t = now(), B = bus2(o.pan || 0, { drive: 1.2, space: 0.25, world: true });
    tone({ type: 'sawtooth', f: 62, f2: 38, t, a: 0.08, d: 1.1, fEnd: 1.0, gain: 0.16, dest: B }); // the groan
    tone({ type: 'triangle', f: 131, f2: 97, t: t + 0.05, a: 0.1, d: 0.9, fEnd: 0.85, gain: 0.07, dest: B });
    noise({ buf: pink, t: t + 0.35, a: 0.02, d: 0.8, gain: 0.12, dest: B, filter: 'bandpass', f: 4200, f2: 2400, q: 0.8 }); // the vent
    modal({ t: t + 0.9, mat: 'plate', pitch: 0.6, gain: 0.08, dest: B, damp: 0.6, verbAmt: 0.3 }); // the clank
  }
  // the charge: the servos all at once and the first heavy stride, the ground taking it
  function bossCharge(o = {}) {
    const t = now(), B = bus2(o.pan || 0, { drive: 0.9, space: 0.12, world: true });
    tone({ type: 'sawtooth', f: 180, f2: 900, t, a: 0.02, d: 0.28, fEnd: 0.26, gain: 0.07, dest: B });
    thump({ t: t + 0.06, f: 70, d: 0.28, gain: 0.3, dest: B }); noise({ t: t + 0.06, a: 0.002, d: 0.18, gain: 0.1, dest: B, filter: 'lowpass', f: 900 });
  }
  // the grab closing: a hydraulic clamp biting shut (the hiss, the bite), the body caught in it
  function bossClamp(o = {}) {
    const t = now(), B = bus2(o.pan || 0, { drive: 0.8, space: 0.06, world: true });
    noise({ buf: pink, t, a: 0.004, d: 0.12, gain: 0.12, dest: B, filter: 'bandpass', f: 5200, f2: 1800, q: 1.2 });
    noise({ t: t + 0.09, a: 0.0008, d: 0.03, gain: 0.3, dest: B, filter: 'bandpass', f: 1600, q: 1.5 }); thump({ t: t + 0.09, f: 95, d: 0.16, gain: 0.25, dest: B });
    modal({ t: t + 0.09, mat: 'plate', pitch: 0.9, gain: 0.05, dest: B, damp: 0.8, verbAmt: 0.05 });
  }
  // ── the drones' (Chapter 3, the roof: drones.js; rule 9, one each) ──
  // the dive's wind-up: four rotors spinning up together (a saw's whine climbing, the blades' beat quickening in a band of air)
  function droneTell(o = {}) {
    const t = now(), D = 0.58, B = bus2(o.pan || 0, { drive: 0.4, space: 0.06, world: true });
    tone({ type: 'sawtooth', f: 150, f2: 620, t, a: 0.05, d: D, fEnd: D, gain: 0.05, dest: B });
    tone({ type: 'square', f: 300, f2: 1240, t, a: 0.05, d: D, fEnd: D, gain: 0.018, dest: B });
    for (let i = 0, tt = 0; i < 14; i++) { tt += 0.07 * (1 - i / 16); noise({ t: t + tt, a: 0.001, d: 0.02, gain: 0.03 + 0.04 * i / 14, dest: B, filter: 'bandpass', f: 1500 + i * 160, q: 3 }); } // (the blade pass)
  }
  // the dive: air torn past at speed, the rotors' pitch dropping as it comes through
  function droneDive(o = {}) {
    const t = now(), B = bus2(o.pan || 0, { drive: 0.3, space: 0.05, world: true });
    noise({ buf: pink, t, a: 0.02, d: 0.34, gain: 0.16, dest: B, filter: 'bandpass', f: 3600, f2: 900, q: 1.4 });
    tone({ type: 'sawtooth', f: 640, f2: 330, t, a: 0.01, d: 0.3, fEnd: 0.3, gain: 0.035, dest: B });
  }
  // cut down: the rotors choking (the whine falling and sputtering out), a short crackle, the hull's knock
  function droneDown(o = {}) {
    const t = now(), B = bus2(o.pan || 0, { drive: 0.9, space: 0.1, world: true });
    tone({ type: 'sawtooth', f: 520, f2: 70, t, a: 0.005, d: 0.55, fEnd: 0.5, gain: 0.06, dest: B });
    for (let i = 0, tt = 0; i < 6; i++) { tt += 0.04 + i * 0.025; noise({ t: t + tt, a: 0.001, d: 0.025, gain: 0.09 - i * 0.012, dest: B, filter: 'bandpass', f: 2200 - i * 220, q: 2 }); } // (the sputter)
    noise({ t, a: 0.0006, d: 0.05, gain: 0.14, dest: B, filter: 'highpass', f: 2600 }); // (the crackle of the cut)
    thump({ t: t + 0.05, f: 140, d: 0.08, gain: 0.08, dest: B }); modal({ t: t + 0.05, mat: 'plate', pitch: 1.6, gain: 0.03, dest: B, damp: 0.9, verbAmt: 0.04 });
  }
  // Noor's whistle to her drones: a courier's two-note code on her wrist, and a third high
  function noorCall(o = {}) {
    const t = now(), B = bus2(o.pan || 0, { drive: 0.1, space: 0.12, world: true });
    tone({ type: 'sine', f: 1450, f2: 2050, t, a: 0.008, d: 0.09, fEnd: 0.07, gain: 0.05, dest: B });
    tone({ type: 'sine', f: 1450, f2: 2050, t: t + 0.13, a: 0.008, d: 0.09, fEnd: 0.07, gain: 0.05, dest: B });
    tone({ type: 'sine', f: 2600, f2: 2900, t: t + 0.27, a: 0.01, d: 0.18, fEnd: 0.15, gain: 0.045, dest: B });
  }
  // ── the club's sounds (CS-035, 00:17; HQ, 2026-10-26: rule 9, synthesized here, one each) ──
  // the motor control letting go (MOTOR OFF: a soft electronic disengage: a relay's tick, a servo winding down, the hum let out) and its
  // return (o.on: the servo spinning up to a clean lock)
  function clubMotor(o = {}) {
    const t = now(), B = bus2(0, { drive: 0.6, space: 0.06 });
    if (o.on) { tone({ type: 'sine', f: 180, f2: 1250, t, a: 0.01, d: 0.32, fEnd: 0.3, gain: 0.16, dest: B }); tone({ type: 'triangle', f: 90, f2: 620, t, a: 0.01, d: 0.3, fEnd: 0.28, gain: 0.08, dest: B });
      for (let i = 0; i < 2; i++) tone({ type: 'square', f: 2200 + i * 700, t: t + 0.3 + i * 0.06, a: 0.002, d: 0.03, gain: 0.03, dest: B }); return; } // (two blips: locked)
    noise({ t, a: 0.0005, d: 0.012, gain: 0.22, dest: B, filter: 'bandpass', f: 3800, q: 2 }); // the relay
    tone({ type: 'sine', f: 1100, f2: 150, t: t + 0.01, a: 0.006, d: 0.5, fEnd: 0.46, gain: 0.15, dest: B }); tone({ type: 'triangle', f: 560, f2: 70, t: t + 0.01, a: 0.006, d: 0.52, fEnd: 0.5, gain: 0.08, dest: B }); // the servo winding down
    noise({ buf: pink, t: t + 0.04, a: 0.06, d: 0.45, gain: 0.05, dest: B, filter: 'lowpass', f: 2400, f2: 400, q: 0.7 }); // the hum let out
  }
  // the club's door reading an implant (step 0, the user: "Keep the scanner"): a fine tick train sweeping down with the line of light down the
  // body, a soft sine falling under it, then two low amber pips for the warning (MOTOR RELEASE · AT YOUR OWN RISK); clean, small, the lens's
  function clubScan() {
    const t = now(), B = bus2(0, { drive: 0, space: 0.05 });
    for (let i = 0; i < 14; i++) tone({ type: 'square', f: 3400 - i * 120, t: t + i * 0.055, a: 0.001, d: 0.012, gain: 0.018, dest: B }); // (the line passing down)
    tone({ type: 'sine', f: 1500, f2: 520, t, a: 0.02, d: 0.8, fEnd: 0.78, gain: 0.05, dest: B });
    for (let i = 0; i < 2; i++) tone({ type: 'triangle', f: 440, t: t + 0.95 + i * 0.16, a: 0.004, d: 0.1, gain: 0.07, dest: B }); // (the warning)
  }
  // the screams, "between pain and fun" (built in the lab first: dev/lab/club_scream.js; HQ's note on the first take, a plateau: "a scream swells,
  // peaks and breaks"; the second take's spectrograms dev/refs/club/2026-10-26_club_scream_lab2_*.png):
  // a voice (a sawtooth, its pitch whooping up then falling away cracking), a rasp (its level fluttering, deepening), four formants from
  // "ah" toward "eh", a breath, the room; every call its own voice (pitch, length, wobble), placed in the room by o.pan
  function clubScream(o = {}) {
    const t = now(), k = o.k ?? 1, D = o.d ?? crand(0.5, 0.9), f0 = o.f ?? crand(620, 980), seed = crand(0, 9), A = 0.06 + 0.06 * (seed / 9), H = 0.15 + 0.15 * ((seed * 3.7) % 1), B = bus2(o.pan || 0, { drive: 0, comp: false, space: 0, world: true }); // (A: the swell, H: the peak held, then the break; no drive: it folds the flutter into a low buzz; no compressor: it flattens the hill; no rooftop room: it outlasts the voice)
    const src = ctx.createOscillator(); src.type = 'sawtooth';
    src.frequency.setValueAtTime(f0 * 0.82, t); src.frequency.linearRampToValueAtTime(f0 * 1.28, t + A + H * 0.4); src.frequency.linearRampToValueAtTime(f0 * 1.15, t + A + H); src.frequency.linearRampToValueAtTime(f0 * 0.68, t + D);
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 6.3; vg.gain.setValueAtTime(f0 * 0.01, t); vg.gain.setValueAtTime(f0 * 0.012, t + A + H); vg.gain.linearRampToValueAtTime(f0 * 0.06, t + D); vib.connect(vg); vg.connect(src.frequency);
    const jit = ctx.createOscillator(), jg = ctx.createGain(); jit.frequency.value = 2.3 + seed % 1.7; jg.gain.value = f0 * 0.05; jit.connect(jg); jg.connect(src.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + A); g.gain.setValueAtTime(1, t + A + H); g.gain.exponentialRampToValueAtTime(0.0001, t + D);
    const rough = ctx.createGain(), am = ctx.createOscillator(), amg = ctx.createGain(); rough.gain.value = 0.62; am.type = 'triangle'; am.frequency.setValueAtTime(68, t); am.frequency.linearRampToValueAtTime(91, t + D); amg.gain.setValueAtTime(0.1, t); amg.gain.setValueAtTime(0.12, t + A + H); amg.gain.linearRampToValueAtTime(0.45, t + D); am.connect(amg); amg.connect(rough.gain);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 450; hp.Q.value = 0.7; src.connect(rough); rough.connect(hp); hp.connect(g);
    const mix = ctx.createGain(); mix.connect(B); for (const [dt, dg] of [[0.019, 0.26], [0.031, 0.19], [0.047, 0.13]]) { const d = ctx.createDelay(0.1), gg = ctx.createGain(); d.delayTime.value = dt; gg.gain.value = dg; mix.connect(d); d.connect(gg); gg.connect(B); } // (its room: early reflections, no longer than the voice)
    const F1 = Math.max(950, f0 * 1.15); // (a screamer tunes the first formant up to the pitch: the voice's loudness the same whatever its pitch)
    for (const [a, b, q, lv] of [[F1, F1 * 0.86, 7, 0.8], [1500, 1900, 9, 0.85], [2900, 2700, 10, 0.6], [3800, 3500, 12, 0.3]]) { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(a * (0.92 + seed * 0.018), t); bp.frequency.linearRampToValueAtTime(b * (0.92 + seed * 0.018), t + D * 0.8); const lg = ctx.createGain(); lg.gain.value = lv * 0.9 * k; g.connect(bp); bp.connect(lg); lg.connect(mix); }
    noise({ buf: pink, t: t + 0.02, a: A, d: D - A, gain: 0.09 * k, dest: mix, filter: 'bandpass', f: 2200, f2: 3000, q: 1.2 });
    for (const n of [src, vib, am, jit]) { n.start(t); n.stop(t + D + 0.05); retire(n); }
  }
  // the 06:17 wave heard from the tunnel's mouth (built in the lab first: dev/lab/wave_scream.js; HQ passed take 5, 2026-11-01, the user's ear the
  // verdict): Sound.say('wave_scream', { d, pan, k }) one ring of the ripple, { bed: true, len, d0, d1 } the town under them
  function waveScream(o = {}) {
  // the 06:17 wave, heard from the tunnel's mouth (the Storyboard: "they stay hidden in the warm dark and listen to the town scream"; HQ, 2026-11-01:
  // "distant and crowd-like (formant voices, filtered and reverbed by distance, the ripple heard in steps from the centre outward), never one
  // clean voice"). One ring of the ripple: a crowd turning at a distance, o.d from 0 (the street outside) to 1 (the town's centre), o.n voices,
  // o.k its level, o.pan where it is. Layers: the voices (club_scream's formant cry, each its own pitch, vowel and length, the farther ring's
  // spread wider in time: a crowd turning, not a chord), the crowd's roar under them (noise through vowel bands, fluttering at a syllable's
  // rate), the low of many bodies moving, and the town's walls answering (late echoes, longer and darker the farther it is). Distance is a
  // lowpass, a level and a wetter, later echo: far is a dull swell, near is a crowd you can pick voices out of.
  // o.bed: instead of a ring, the town under all of them for o.len seconds, a crowd's low roar swelling and brightening from o.d0 (far) to
  // o.d1 (near) as the ripple comes (HQ, take 5: "a low, continuous crowd bed under them that swells as the ripple nears")
  const R = crand, done = retire;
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
  // a body landing on the counter: the wet heavy thud of it, the flesh, the splat, and the bottles going over (glass knocking, one breaking,
  // one rolling off)
  function clubBodyland(o = {}) {
    const t = now(), B = bus2(o.pan || 0, { drive: 2.2, space: 0.22, world: true });
    thump({ t, f: 46, d: 0.5, gain: 0.85, dest: B, click: 0.3 }); modal({ t, mat: 'body', pitch: 0.7, gain: 0.45, dest: B }); crunch({ t, f: 420, d: 0.08, gain: 0.45, dest: B });
    noise({ t: t + 0.008, a: 0.002, d: 0.16, gain: 0.32, dest: B, filter: 'bandpass', f: 1100, f2: 260, q: 1.6 }); noise({ t: t + 0.05, a: 0.004, d: 0.1, gain: 0.14, dest: B, filter: 'bandpass', f: 700, f2: 220, q: 2.2 }); // the wet of it
    for (let i = 0; i < 6; i++) modal({ t: t + 0.03 + i * crand(0.025, 0.06), mat: 'katana', pitch: crand(1.5, 2.6), gain: 0.012, damp: 0.12, dest: B }); // bottles knocked
    snap({ t: t + 0.19, gain: 0.35, bright: 1.5, dest: B }); grit({ t: t + 0.2, d: 0.5, n: 16, f: 6000, q: 4, gain: 0.12, dest: B }); // one breaking
    for (let i = 0; i < 4; i++) modal({ t: t + 0.42 + i * 0.13, mat: 'katana', pitch: 1.9 - i * 0.04, gain: 0.006 * (1 - i * 0.2), damp: 0.1, dest: B }); // one rolling off
  }
  // the turn at 00:17 (the song is the user's: no music of ours): a reversed swell rising into the lights going out, then the floor falling
  // out from under it, a sub dropping away, the room's low air with it
  function clubHorror() {
    const t = now(), B = bus2(0, { drive: 1.2, space: 0.35 });
    noise({ buf: pink, t, a: 0.32, d: 0.04, gain: 0.32, dest: B, filter: 'bandpass', f: 600, f2: 5000, q: 0.9, fTime: 0.34 }); // the swell, played backwards: it builds and cuts
    tone({ type: 'sine', f: 95, f2: 24, t: t + 0.34, a: 0.01, d: 2.4, fEnd: 2.2, gain: 0.9, dest: B }); tone({ type: 'sine', f: 190, f2: 48, t: t + 0.34, a: 0.01, d: 1.6, fEnd: 1.5, gain: 0.32, dest: B }); tone({ type: 'triangle', f: 380, f2: 96, t: t + 0.34, a: 0.01, d: 1.2, fEnd: 1.1, gain: 0.12, dest: B }); // the drop (its upper partials: what a phone's speaker can carry of it)
    noise({ buf: brown, t: t + 0.36, a: 0.2, d: 2.2, gain: 0.22, dest: B, filter: 'lowpass', f: 260, f2: 60, q: 0.7, fTime: 2.2 });
  }
  // a hit from nowhere in the dark: soft and dry, close, no room
  function clubDarkhit(o = {}) { const t = now(), B = bus2(o.pan || 0, { drive: 1.4, space: 0 }); thump({ t, f: 74, d: 0.12, gain: 0.4, dest: B, click: 0.15 }); crunch({ t, f: 520, d: 0.04, gain: 0.34, dest: B }); snap({ t, gain: 0.12, bright: 0.5, dest: B }); modal({ t, mat: 'body', pitch: 1.1, gain: 0.14, dest: B }); } // (the knock and the snap: what a phone can carry of it)
  function shotDouble() { const t = now(), B = bus2(0, { drive: 4.5, space: 0.32 }); snap({ t, gain: 1, dest: B }); snap({ t: t + 0.006, gain: 0.8, dest: B, bright: 0.8 }); crunch({ t, f: 260, d: 0.15, gain: 0.9, dest: B }); thump({ t, f: 40, from: 4.2, d: 0.5, gain: 0.85, dest: B }); sub({ f: 90, f2: 34, t, d: 0.35, gain: 0.35, dest: B }); grit({ t: t + 0.02, d: 0.16, n: 12, f: 2800, q: 4, gain: 0.13, dest: B, settle: false, spread: 0.8 }); slap({ t, src: B, gain: 0.55, times: [0.09, 0.21, 0.42] }); }
  function shotDrum() { const t = now(), B = bus2(0, { drive: 3.5, space: 0.18 }); snap({ t, gain: 0.85, dest: B }); crunch({ t, f: 340, d: 0.07, gain: 0.7, dest: B }); thump({ t, f: 52, from: 3.5, d: 0.2, gain: 0.55, dest: B }); slap({ t, src: B, gain: 0.25, times: [0.07, 0.15] }); }
  function shotHowitzer() { const t = now(), B = bus2(0, { drive: 4, space: 0.3 }); thump({ t, f: 36, from: 4.5, d: 0.5, gain: 0.9, dest: B }); crunch({ t, f: 200, d: 0.14, gain: 0.7, dest: B }); air({ t: t + 0.01, d: 0.14, f0: 300, f1: 1100, gain: 0.2, dest: B }); snap({ t, gain: 0.8, dest: B, bright: 0.7 }); slap({ t, src: B, gain: 0.45, times: [0.1, 0.24] }); }
  // the loaded shot's three rounds (CS-222 (2), heavy.js loadedShot), each its own voice with the shells' weight under it (weigh: the sub's
  // length and the snap's height grow with n): the slug a dense single crack with its round tearing away down the line; the breach the
  // same crack deeper and ripping (its burst at the far end is the 'blast'); the cannon the biggest: a low boom held, the cone's roar and
  // the debris thrown along it
  // the Gigaflare (CS-222 (1), clyde.js GIGA): the bundle pouring out of both arms, a chord of beams held under a crackle for as long as it
  // runs (2 s), and its end: the gold wave, a held boom with the debris thrown, the charge's weight under it (weigh, by its level)
  function gigaFire({ k = 5 } = {}) { const t = now(), B = bus2(0, { drive: 3.5, space: 0.45 }), d = 2.1 * (1 + 0.1 * (k - 5)); snap({ t, gain: 1, dest: B, bright: 1.8 }); thump({ t, f: 34, from: 4.6, d: 0.6, gain: 0.9, dest: B });
    for (const [f, g] of [[98, 0.16], [147, 0.12], [196, 0.1], [294, 0.07]]) tone({ type: 'sawtooth', f, f2: f * 1.04, t, a: 0.05, d, gain: g, dest: B, detune: crand(-8, 8) });
    noise({ t, a: 0.04, d, gain: 0.22, dest: B, filter: 'bandpass', f: 1800, f2: 3400, q: 1.2, fTime: d }); grit({ t: t + 0.05, d: d * 0.9, n: 40, f: 3200, q: 4, gain: 0.12, dest: B, settle: false }); air({ t, d: d, f0: 400, f1: 2600, gain: 0.2, dest: B, cut: false }); }
  function gigaWave({ k = 5 } = {}) { const t = now(), B = bus2(0, { drive: 5.5, space: 0.5 }); hush(0.05); snap({ t, gain: 1, dest: B, bright: 1.6 }); thump({ t, f: 28, from: 5, d: 0.9, gain: 1, dest: B }); sub({ t, f: 70, f2: 24, d: 1.3, gain: 0.95, dest: B }); crunch({ t, f: 180, d: 0.3, gain: 0.7, dest: B }); air({ t: t + 0.02, d: 0.6, f0: 160, f1: 1800, gain: 0.32, dest: B, cut: false }); grit({ t: t + 0.08, d: 1.1, n: 36, f: 2000, q: 3, gain: 0.18, dest: B }); slap({ t, src: B, gain: 0.6, times: [0.14, 0.34, 0.6] }); weigh(k + 3, { gain: 0.3, len: 2 }); }
  function shotSlug({ n = 3 } = {}) { const t = now(), B = bus2(0, { drive: 4.5, space: 0.28 }); thump({ t, f: 38, from: 4.8, d: 0.42, gain: 0.95, dest: B }); snap({ t, gain: 0.95, dest: B, bright: 1.4 }); crunch({ t, f: 1900, d: 0.05, gain: 0.45, dest: B }); air({ t: t + 0.006, d: 0.11, f0: 5200, f1: 900, gain: 0.3, dest: B }); slap({ t, src: B, gain: 0.5, times: [0.09, 0.2] }); weigh(n, { gain: 0.45 }); }
  function shotBreach({ n = 5 } = {}) { const t = now(), B = bus2(0, { drive: 5, space: 0.32 }); thump({ t, f: 32, from: 5.2, d: 0.55, gain: 1, dest: B }); snap({ t, gain: 1, dest: B, bright: 1.2 }); crunch({ t, f: 240, d: 0.18, gain: 0.7, dest: B }); air({ t: t + 0.008, d: 0.22, f0: 2400, f1: 260, gain: 0.34, dest: B }); slap({ t, src: B, gain: 0.55, times: [0.11, 0.26, 0.44] }); weigh(n, { gain: 0.45 }); }
  function shotCannon({ n = 8 } = {}) { const t = now(), B = bus2(0, { drive: 5.5, space: 0.4 }); thump({ t, f: 30, from: 5, d: 0.75, gain: 1, dest: B }); sub({ t, f: 78, f2: 26, d: 0.9, gain: 0.9, dest: B }); snap({ t, gain: 1, dest: B, bright: 1.5 }); crunch({ t, f: 170, d: 0.26, gain: 0.75, dest: B }); air({ t: t + 0.01, d: 0.38, f0: 180, f1: 2600, gain: 0.36, dest: B, cut: false }); grit({ t: t + 0.05, d: 0.7, n: 24, f: 2200, q: 3, gain: 0.16, dest: B }); slap({ t, src: B, gain: 0.6, times: [0.12, 0.3, 0.52] }); weigh(n, { gain: 0.4, len: 1.4 }); }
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
  // the chain running in through the gun while he's reeled (the user, 2026-10-13: "It needs a chain like sound effect and feel"): a few links
  // a tick, each a small plate clink, quicker and brighter the faster he comes (k 0..1); taut: the bite's jolt, the whole chain snapping
  // straight, a dull clank under the links
  function chainRattle(o = {}) {
    const t = now(), k = clamp01(o.k ?? 0.5), B = bus2(o.pan || 0, { drive: 0.6, space: 0.06 });
    const n = o.taut ? 6 : 2 + Math.round(k * 2); for (let i = 0; i < n; i++) modal({ t: t + i * (o.taut ? 0.012 : 0.016) + crand(0, 0.006), mat: 'plate', pitch: (o.taut ? 1.1 : 1.6 + 0.5 * k) + crand(-0.12, 0.12), gain: (o.taut ? 0.03 : 0.012 + 0.01 * k) * crand(0.7, 1), dest: B, damp: 0.35 });
    if (o.taut) { thump({ t, f: 95, d: 0.09, gain: 0.3, dest: B, click: 0.5 }); snap({ t, gain: 0.22, dest: B, bright: 1.2 }); } else if (crand() < 0.5) snap({ t, gain: 0.04 + 0.04 * k, dest: B, bright: 1.8 });
  }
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
  // the weight under his limb's own sound (the user, 2026-10-16: can't tell his parries apart): a medium one, the knock through his body
  // and his feet skidding; a heavy one, lower and longer, the roof under him, a drop you feel
  function pMass(o = {}) { const k = o.k || 0.5, t = now(), B = bus2((o.pan || 0) * 0.5, { drive: 2.5 + k, space: 0.1 + 0.25 * k, world: k > 0.7 }); thump({ t, f: 74 - 30 * k, from: 3 + 2 * k, d: 0.16 + 0.34 * k, gain: 0.35 + 0.45 * k, dest: B }); scuff({ t: t + 0.015, gain: 0.25 + 0.3 * k, dest: B }); if (k > 0.7) { sub({ f: 95, f2: 30, t, d: 0.55, gain: 0.55, dest: B }); crunch({ t: t + 0.01, f: 420, d: 0.12, gain: 0.5, dest: B }); grit({ t: t + 0.03, d: 0.35, n: 12, f: 2200, q: 2.5, gain: 0.1, dest: B, settle: false }); } }
  // the knee: a bone-hard knock, short; the elbow: sharper, a crack on top
  function pKnee(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 3, space: 0.15 }); snap({ t, gain: 1.2, dest: B }); thump({ t, f: 58, d: 0.26, gain: 0.55, dest: B }); modal({ t, mat: 'body', pitch: 0.8, gain: 0.45, dest: B }); crunch({ t, f: 760, d: 0.07, gain: 0.65, dest: B }); }
  function pElbow(o = {}) { const t = now(), B = bus2((o.pan || 0) * 0.6, { drive: 3, space: 0.15 }); snap({ t, gain: 1.4, dest: B, bright: 1.3 }); crunch({ t, f: 1100, d: 0.05, gain: 0.7, dest: B }); thump({ t, f: 64, d: 0.22, gain: 0.45, dest: B }); modal({ t, mat: 'body', pitch: 1.1, gain: 0.38, dest: B }); }
  // the sole: a boot's knock and grit off the roof as it sweeps; the stamp: the heel driven down, the roof under it
  // "Varied and heavy" (Try options → His parries, FB-1019, 2026-10-19, the user: "His is heavy and brutish"): his limb's impact leads, a
  // different one per limb, the ring under it (parry(): shorter, darker). The hand a sharp crack of skin and bone; the fist and the forearm a
  // hard knock with meat behind it; the elbow a short crunch, twice; the knee a deep thud through the bone; the shin and the sole the
  // deepest thud and the roof's grit; the whole arm two big bodies. The blow's weight (k) lengthens the low end and adds the drop you feel
  const BRUTE = { // [snap gain, snap bright, thump f, thump d, thump gain, crunch f, crunch d, crunch gain, modal pitch, modal gain]
    chop: [1.9, 1.9, 96, 0.09, 0.55, 1900, 0.03, 0.6, 1.5, 0.22], fist: [1.4, 1.2, 66, 0.2, 0.85, 720, 0.06, 0.75, 0.95, 0.45], bar: [1.2, 1.1, 70, 0.2, 0.75, 880, 0.055, 0.7, 1.0, 0.45],
    elbow: [1.5, 1.4, 62, 0.16, 0.6, 1250, 0.04, 0.95, 1.15, 0.4], elbowDn: [1.5, 1.4, 62, 0.16, 0.6, 1250, 0.04, 0.95, 1.15, 0.4],
    knee: [1.2, 1, 52, 0.3, 0.95, 640, 0.07, 0.7, 0.75, 0.55], kneeUp: [1.2, 1, 52, 0.3, 0.95, 640, 0.07, 0.7, 0.75, 0.55],
    kick: [1, 0.9, 46, 0.34, 1, 520, 0.06, 0.6, 0.7, 0.45], kickOff: [1, 0.9, 46, 0.34, 1, 520, 0.06, 0.6, 0.7, 0.45], sole: [1, 0.9, 46, 0.34, 1, 520, 0.06, 0.6, 0.7, 0.45],
    arm: [1.1, 1, 44, 0.42, 0.95, 480, 0.1, 0.75, 0.62, 0.55], bigkick: [1, 0.9, 42, 0.44, 1, 460, 0.1, 0.7, 0.6, 0.55],
    catch: [1.3, 1, 48, 0.38, 0.9, 560, 0.09, 0.7, 0.62, 0.5], // the Catch (FB-1035): a boss's blade stopped dead in both hands, the whole body behind it
  };
  const KNOCK = { chop: 1500, fist: 950, bar: 1000, elbow: 1250, elbowDn: 1250, knee: 800, kneeUp: 800, kick: 720, kickOff: 720, sole: 720, arm: 760, bigkick: 700, catch: 720 }, KNOCK_G = 4, KNOCK_K = { elbow: 1.25, elbowDn: 1.25, fist: 1.4, bar: 1.4, arm: 1.4, knee: 1.7, kneeUp: 1.7, kick: 2.2, kickOff: 2.2, sole: 2.2, bigkick: 1.7, catch: 1.6 }; // (the legs' thump is the biggest, and the most a phone drops)
  function pBrute(o = {}) {
    const R = BRUTE[o.limb] || BRUTE.bar, k = o.k || 0, t = now() + (o.at || 0), lim = o.limb, B = bus2((o.pan || 0) * 0.6, { drive: 3 + k, space: 0.1 + 0.15 * k, world: k > 0.7 });
    snap({ t, gain: R[0], dest: B, bright: R[1] + (lim === 'chop' ? 0.12 * ((o.n || 0) % 4) : 0) });
    thump({ t, f: R[2] - 10 * k, from: 3.4, d: R[3] + 0.18 * k, gain: R[4], dest: B, click: 0.6 });
    crunch({ t, f: R[5], d: R[6], gain: R[7], dest: B });
    modal({ t, mat: 'body', pitch: R[8], gain: R[9], dest: B });
    // the knock that carries on a small speaker (HQ, 2026-10-21: a phone lost 5 to 8 LU of the bass-led hit): the same blow in the mids, ~1 kHz
    const kf = KNOCK[lim] || 900, kg = KNOCK_G * (KNOCK_K[lim] || 1), M = bus2((o.pan || 0) * 0.6, { drive: 3, comp: false, space: 0.08 }); // (its own bus: under the thump's bass the compressor swallowed it)
    noise({ t, a: 0.0004, d: 0.09, gain: kg, dest: M, filter: 'bandpass', f: kf, q: 1.1 }); // the knock, then the meat ringing under it (~250 to 450 Hz, the body's own note)
    tone({ type: 'triangle', f: kf * 0.42, f2: kf * 0.26, t, a: 0.001, d: 0.24, gain: kg * 0.35, dest: M }); noise({ buf: brown, t, d: 0.22, gain: kg * 0.8, dest: M, filter: 'bandpass', f: kf * 0.4, q: 0.9 });
    if (lim === 'chop') noise({ t, a: 0.0003, d: 0.025, gain: 0.8, dest: B, filter: 'highpass', f: 3000, q: 0.7 }); // the skin's slap on top
    if (lim === 'elbow' || lim === 'elbowDn') crunch({ t: t + 0.009, f: 640, d: 0.035, gain: 0.6, dest: B }); // the second crunch: the blade bitten down
    if (lim === 'fist' || lim === 'bar' || lim === 'arm' || lim === 'catch') noise({ buf: brown, t, d: 0.1, gain: 0.6, dest: B, filter: 'lowpass', f: 420 }); // the meat behind the bone
    if (lim === 'catch') { crunch({ t: t + 0.006, f: 460, d: 0.14, gain: 0.55, dest: B }); noise({ buf: brown, t: t + 0.02, d: 0.32, gain: 0.45, dest: B, filter: 'lowpass', f: 260 }); } // the Catch's one accent: the blade bitten and held, a longer low rumble under the clamp
    if (['kick', 'kickOff', 'sole', 'bigkick', 'knee', 'kneeUp'].includes(lim)) { sub({ f: 88, f2: 34, t, d: 0.22 + 0.2 * k, gain: 0.45, dest: B }); scuff({ t: t + 0.01, gain: 0.3, dest: B }); }
    if (k > 0) sub({ f: 100, f2: 30, t, d: 0.25 + 0.35 * k, gain: 0.3 + 0.35 * k, dest: B });
    if (k > 0.7) { grit({ t: t + 0.03, d: 0.35, n: 12, f: 2200, q: 2.5, gain: 0.1, dest: B, settle: false }); crunch({ t: t + 0.012, f: 400, d: 0.12, gain: 0.5, dest: B }); }
    cloth({ t: t + 0.008, gain: 0.18, dest: B });
  }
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
  // the finale's slam (CS-222 (4)): the gun swung up and brought down on his shoulder hard: the swing's air, the steel on the pad of his shoulder (a
  // heavy thump and a short plate ring), the cloth; heavier and shorter than the rest's gun on the shoulder, which is set down
  // Sojourn's Power Slide (CS-222 (5), heavy.js powerSlide, Try options): a thruster's push off the heels and the scrape under it; the leap out
  // a shorter, higher thrust with the drop of air; a charge back, a small two-note click from the rig
  function powerSlide() { const t = now(), B = bus2(0, { drive: 2.2, space: 0.15 }); thump({ t, f: 60, from: 3, d: 0.16, gain: 0.5, dest: B }); noise({ t, a: 0.01, d: 0.4, gain: 0.3, dest: B, filter: 'bandpass', f: 380, f2: 1400, q: 1.4, fTime: 0.35 }); air({ t, d: 0.3, f0: 260, f1: 1500, gain: 0.2, dest: B, cut: false }); grit({ t: t + 0.04, d: 0.5, n: 14, f: 2600, q: 3, gain: 0.08, dest: B }); }
  function powerLeap() { const t = now(), B = bus2(0, { drive: 2.2, space: 0.18 }); thump({ t, f: 70, from: 3.4, d: 0.14, gain: 0.45, dest: B }); noise({ t, a: 0.006, d: 0.28, gain: 0.26, dest: B, filter: 'bandpass', f: 600, f2: 2200, q: 1.2, fTime: 0.25 }); air({ t: t + 0.02, d: 0.35, f0: 1400, f1: 300, gain: 0.18, dest: B, cut: false }); }
  function psReady() { const t = now(), B = bus2(0, { drive: 1, space: 0.05 }); tone({ type: 'triangle', f: 1320, t, a: 0.002, d: 0.05, gain: 0.05, dest: B }); tone({ type: 'triangle', f: 1760, t: t + 0.06, a: 0.002, d: 0.07, gain: 0.05, dest: B }); }
  function shoulderSlam() { const t = now(), B = bus2(0, { drive: 1.8, space: 0.12 }); air({ t, d: 0.06, f0: 500, f1: 1800, gain: 0.1, dest: B, cut: false }); thump({ t, f: 72, from: 3, d: 0.16, gain: 0.55, dest: B, click: 0.3 }); crunch({ t, f: 900, d: 0.05, gain: 0.25, dest: B }); modal({ t, mat: 'plate', pitch: 1.05, gain: 0.05, dest: B, damp: 0.25 }); cloth({ t: t + 0.01, gain: 0.3, dest: B }); }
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
    boss_servo: [bossServo, bossServo], boss_phase: [bossPhase, bossPhase], boss_charge: [bossCharge, bossCharge], boss_clamp: [bossClamp, bossClamp], // (a phase boss's: boss.js)
    drone_tell: [droneTell, droneTell], drone_dive: [droneDive, droneDive], drone_down: [droneDown, droneDown], noor_call: [noorCall, noorCall], // (the drones' and Noor's: drones.js, boss.js)
    club_crack: [clubCrack, clubCrack], club_motor: [clubMotor, clubMotor], club_scan: [clubScan, clubScan], club_scream: [clubScream, clubScream], wave_scream: [waveScream, waveScream], club_bodyland: [clubBodyland, clubBodyland], club_horror: [clubHorror, clubHorror], club_darkhit: [clubDarkhit, clubDarkhit], // (the club's, 00:17; the scream's second take passed HQ's ear on its spectrogram, 2026-10-26)
    town_glass: [townGlass,townGlass], town_metal: [townMetal,townMetal], town_stone: [townStone,townStone], town_collapse: [townCollapse,townCollapse], town_pressure: [townPressure,townPressure],
    // movement and the rig
    dash: [() => dashBurst()],
    airDash: [() => airBurst()],
    blink: [() => dashTear()], // gone (the air falls away), and there (a pop)
    follow: [() => dashTear()], // up after them
    finisherStep: [() => dashTear()], // close, quiet: steel whispering
    enemyDash: [() => dashTear()],
    wheelLaunch: [(o) => { gasBurst(1.2 + 0.2 * (o.L || 0)); dashTear(); }],
    wheelCharge: [() => gasBurst(0.5)],
    grappleArc: [() => { flip(); gasBurst(0.7); }],
    grappleHop: [() => flip()],
    grappleLand: [() => flip()],
    wheelKick: [() => { kneeLand(0.8); gasBurst(0.9); }],
    spinCut: [() => { gasBurst(1); cut(3, 1.6); }],
    catchSnap: [() => gasBurst(0.8)], // the rope snaps taut, the body arrives
    podHiss: [() => gasBurst(1.2)],
    // jumps, walls and steps
    doubleJump: [() => flip()], // the air pushed down under you
    wallKickOff: [() => wallKick()],
    vault: [() => wallKick()], // a hand slapped on the ledge, the feet over
    climb: [() => wallKick()],
    wallCatch: [() => wallKick()],
    wallKick: [() => { wallKick(); flip(); }],
    slideJump: [() => flip()],
    wheelSpring: [() => flip()],
    enemyStep: [() => { wallKick(); flip(); }], // a foot on someone
    // swings (the blade through air), each move its own
    swing: [(o) => cut(o.c || 0, o.p || 1)],
    wheelWhir: [() => cut(3, 1.3)],
    wheelAir: [() => cut(3, 1.2)], // cutting air and stone
    plummetStart: [() => cut(4, 1.4)],
    dragDown: [() => cut(4, 1.6)],
    finisherSwing: [() => cut(1, 1.2)], // slow and heavy
    kaguraSwing: [() => swing({ power: 1.6 })], // a burning blade's whoosh
    dragonDive: [() => swing({ power: 2 })],
    chiburi: [() => swing({ power: 0.5 })], // the blade flicked clean: a sharp whip and the drops leaving it
    thunderCharge: [() => thunder({ near: false })], // the sky answering the charge, the blade crackling
    swordFlick: [() => swing({ power: 1.2 })], // out of the ground, flicked clean
    catchSwing: [() => swing({ power: 0.4 })],
    parryRound: [() => swing({ power: 1.4 })], // the blade came round behind
    strainShove: [() => swing({ power: 1.5 })],
    // hits
    hit: [(o) => slashHit(o)],
    wheelHit: [(o) => slashHit(o)],
    beamHit: [() => slashHit({ power: 1.8 })],
    kaguraHit: [(o) => slashHit({ power: o.power || 1.6 })], // a cut that burns
    dragonBurn: [() => slashHit({ power: 2 })],
    // things breaking (CS-121): each material its own; a chip when it holds, the break when it goes
    chip_wood: [(o) => debrisBreak({ pan: o.pan || 0 })],
    chip_clay: [(o) => debrisBreak({ pan: o.pan || 0 })],
    chip_metal: [(o) => debrisBreak({ pan: o.pan || 0 })],
    chip_tile: [(o) => debrisBreak({ pan: o.pan || 0 })],
    chip_stone: [(o) => debrisBreak({ pan: o.pan || 0 })],
    break_wood: [(o) => debrisBreak({ pan: o.pan || 0, heavy: !!o.big })], // splintering: boards cracking one after another, then clattering down
    break_clay: [(o) => debrisBreak({ pan: o.pan || 0, heavy: !!o.big })], // a pot: a bright crack, shards skittering, the soil slumping out
    break_metal: [(o) => debrisBreak({ pan: o.pan || 0, heavy: !!o.big })], // a vent folding: the clang, and the ring off the sheet as it lands
    break_tile: [(o) => debrisBreak({ pan: o.pan || 0, heavy: !!o.big })], // tiles sliding off one by one, each its own clack
    break_stone: [(o) => debrisBreak({ pan: o.pan || 0, heavy: true })], // a pillar: the crack, the slab, rubble pouring
    wallBreak: [(o) => debrisBreak({ pan: o.pan || 0, heavy: true })], // masonry blown out: a crack, the slabs, rubble pouring
    collapse: [(o) => rumble ? rumble({}) : debrisBreak({ heavy: true })], // what's above comes down: a groan, then block after block landing, rubble rolling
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
    shot_double: [shotDouble, shotDouble], shot_drum: [shotDrum, shotDrum], shot_howitzer: [shotHowitzer, shotHowitzer], shotSlug: [shotSlug, shotSlug], gigaFire: [gigaFire, gigaFire], shoulderSlam: [shoulderSlam, shoulderSlam], powerSlide: [powerSlide, powerSlide], powerLeap: [powerLeap, powerLeap], psReady: [psReady, psReady], gigaWave: [gigaWave, gigaWave], shotBreach: [shotBreach, shotBreach], shotCannon: [shotCannon, shotCannon], blastBoost: [blastBoost, blastBoost], blastJump: [blastJump, blastJump], meathook: [meathookSnd, meathookSnd], chainRattle: [chainRattle, chainRattle], hookFire: [hookFire, hookFire], hookDry: [hookDry, hookDry], shellLoad: [shellLoad, shellLoad], shellBack: [shellBack, shellBack], pbCue: [pbCue, pbCue], leapLand: [leapLand, leapLand], spinCock: [spinCock, spinCock], slideLaunch: [slideLaunch, slideLaunch], ramHit: [ramHit, ramHit], bootHit: [bootHit, bootHit], bodyHit: [bodyHit, bodyHit], bodyLand: [bodyLand, bodyLand], bodySplat: [bodySplat, bodySplat], slideHit: [slideHit, slideHit], pChop: [pChop, pChop], pFlick: [pFlick, pFlick], pForearm: [pForearm, pForearm], pArm: [pArm, pArm], pKnee: [pKnee, pKnee], pElbow: [pElbow, pElbow], pKick: [pKick, pKick], pStamp: [pStamp, pStamp], pSlap: [pSlap, pSlap], pPalm: [pPalm, pPalm], pShove: [pShove, pShove], pMass: [pMass, pMass], pBrute: [pBrute, pBrute], neckCrack: [neckCrack, neckCrack], flipCock: [flipCock, flipCock], gunShoulder: [gunShoulder, gunShoulder], shoulderRoll: [shoulderRoll, shoulderRoll], gunTap: [gunTap, gunTap], gunCheck: [gunCheck, gunCheck],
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
    slamAttack: [(o) => groundSlam(o.k || 1)], // the blade into the roof
    plummetLand: [(o) => groundSlam(o.k || 1.3)], // straight down: one hard spike, the debris going up and raining back
    dragLand: [(o) => groundSlam(o.k || 2)], // a body driven into the roof: flesh, then stone, then the roll of rubble
    kneeHurt: [(o) => kneeLand(o.k)], // and the breath knocked out
    wheelLand: [(o) => kneeLand(o.k)],
    catchLand: [() => kneeLand(0.6)],
    // the blade going home: a slide, then the click (steel on the collar); each Counter's end its own
    sheath: [() => sheathClick()],
    // explosions and thunder
    blast: [(o) => explosion({ pan: o.pan || 0, far: false })],
    blastFar: [(o) => explosion({ pan: o.pan || 0, far: true })], // far off: no snap, only the low end and the city answering
    waveDrop: [(o) => explosion({ pan: o.pan || 0, far: false })], // someone arrives hard
    godLanding: [() => explosion({ far: false })],
    lightning: [(o) => thunder({ pan: o.pan || 0, near: true })], // the crack, the air tearing, then the roll
    thunderFar: [() => thunder({ near: false })],
    thunderGod: [() => thunder({ near: true })],
    // charge levels: steel waking up, not a chime (the old ones were tuned bells: the most "Nintendo" of all)
    iaiLevel: [(o) => chargeTick(o.L)],
    rushLevel: [(o) => chargeTick(o.L)], // the rig's pressure topping out
    jumpCharged: [() => chargeTick(1)], // the legs loaded
    wheelLevel: [(o) => chargeTick(o.L)], // the spin winding up a notch
    jumpTier: [(o) => jumpTier(o.tier)], // the roof giving a little more under you
    gatherTier: [(o) => jumpTier(o.tier)], // the Counter's weight settling in
    // the tells: an enemy's blade catching the light, the sky about to strike
    glintEnemy: [(o) => glint(o)], // a ring off real steel, low and long for a heavy one
    glintSky: [(o) => glint(o)], // static gathering up there
    // charge releases
    release: [(o) => iaiRelease(o.L)],
    killLine: [(o) => delayedCut(o.n || 1)], // the cut arriving after the fact, on each of them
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
  // (2026-10-16, Clyde's parry weight, report.mjs sheet: pMass −11.3 dB peak over the forearm's −15.1, so −4 to sit under his limb's sound)
  // CS-234, 2026-10-14: scrape/roll grains measured against the existing chips (-29.3 to -31.2 LUFS); target about -34.5 LUFS, below a collision.
  // (2026-10-26, the club's, report.mjs sound beside their neighbours, bodySplat -16.4, bodyLand -18.5, the soft hit -19.6 LUFS: the body on the
  // counter 2 LU over a splat, the turn the loudest beat, each of four screams under the crowd, the motor quiet, the dark's hits faint)
  // (2026-10-29, the drones', report.mjs sound: the tell -24.7 LUFS beside the servo's -24.0, kept; the dive -31.2 under its own tell, +5;
  // the kill -17.3 with a -1.7 dB peak, over an enemy's hit, -4; Noor's whistle -23.4, -1.5)
  // (2026-10-31, the glass crack, report.mjs sound: -23.3 LUFS against its break's -26.5; -9 sits it about 6 LU under the break, so the break lands)
  const TRIM = { club_crack: -9, drone_dive: 5, drone_down: -4, noor_call: -1.5, boss_servo: -3, boss_phase: -2.2, boss_charge: -4.7, boss_clamp: -2.5, club_bodyland: -4.5, club_horror: -7.8, club_scream: -6.7, wave_scream: -4, club_scan: -6, club_motor: -5, club_darkhit: -6.1, powerSlide: -7, powerLeap: -4.6, shoulderSlam: -6, gigaFire: -6, gigaWave: -3.4, shotSlug: 0.8, shotBreach: 0.6, shotCannon: -1.2, pBrute: 3, pMass: -4, scrape_wood: 6.1, scrape_clay: 5.5, scrape_metal: 9.3, scrape_tile: 6.1, scrape_stone: 4.5, roll_wood: 3.6, roll_clay: -1.6, roll_metal: 8.3, roll_tile: -2.1, roll_stone: 0.2, chainRattle: -4, neckCrack: 1.5, flipCock: -12.5, gunShoulder: -13, shoulderRoll: -17, gunTap: 1, gunCheck: -9, pChop: 9, pFlick: 8, pForearm: -1, pArm: -2, pKnee: 0, pElbow: 1.5, pKick: 0, pStamp: -1.5, pSlap: -3, pPalm: 0.5, pShove: -3, leapLand: -8, pbCue: -6, spinCock: -11.5, shot_double: -3, shot_drum: -6, shot_howitzer: -4, blastBoost: -6, blastJump: -6, meathook: -7, hookFire: -13, hookDry: -10, shellBack: -7, slideLaunch: -7, ramHit: -6, bootHit: -5, bodyHit: -6, bodyLand: -7, bodySplat: -8, slideHit: -6, propLift: -9, propThrow: -8, propKick: -6, propHit: -6, hitTick: 6, headTick: 6, killTick: -3, town_glass: -9, town_metal: -13, town_stone: -18, town_collapse: -8, town_pressure: -10, gunFold: -10.3, sunShot: 1.9, spreeIn: -3.7, spreeDash: -7.4, spreeSpin: -10.4, spreePillar: -2, domeRise: -11.5, domeEnd: -0.2, pistolShot: -5, breakerShot: -4.7, shot_shotgun: -2.5, shot_sniper: -4.6, shot_akimbo: -5, cannonFire: -2.7, reloadOut: -16, reloadIn: -15, reloadPerfect: -9.5, reloadJam: -14, dryFire: 9.5, breakerCharge: -14, shotgunPump: -15.4, sniperBolt: -15.3, transform: -6.7, cannonCharge: -8.7, shotHit: -1.2, shotWall: -7.7, ricochet: -5.7, whipHit: -2.6, kickHit: -1, gunWhip: -2.3, gunKick: 3.5, wallBreak: -6, collapse: -4, chip_wood: -9, chip_clay: -11, chip_metal: -12, chip_tile: -8, chip_stone: -13, break_wood: -8, break_clay: -9, break_metal: -13, break_tile: -13, break_stone: -10, slamAttack: 3, plummetLand: 3, dragLand: 2, dash: -10.0, airDash: -19.5, blink: -15.2, follow: -9.7, finisherStep: -8.3, enemyDash: -2.3, wheelLaunch: -11.0, wheelCharge: -17.5, grappleArc: -9.5, grappleHop: -5.7, grappleLand: -8.8, wheelKick: -10.9, spinCut: -16.5, catchSnap: -20.6, podHiss: -18.9, doubleJump: -1.4, wallKickOff: -4.8, vault: -9.7, climb: -7.2, wallCatch: -7.5, wallKick: -3.5, slideJump: -4.8, wheelSpring: -5.8, enemyStep: -7.3, swing: -22.2, wheelWhir: 7.9, wheelAir: -5.6, plummetStart: -0.4, dragDown: 0.8, finisherSwing: -24, kaguraSwing: -18.8, dragonDive: -19.8, chiburi: -8.1, thunderCharge: -8.6, swordFlick: -22.1, catchSwing: -9.7, parryRound: -10.8, strainShove: -21.4, hit: -4.3, wheelHit: 12, beamHit: -7.7, kaguraHit: -7.1, dragonBurn: -8.4, kneeHurt: -12.4, wheelLand: -13.7, catchLand: -11.3, sheath: -14.2, blast: -6.4, blastFar: -3.1, waveDrop: -5.9, godLanding: -6.7, lightning: -6.9, thunderFar: -10.1, thunderGod: -5.4, iaiLevel: -17.8, rushLevel: -12.6, jumpCharged: -14.8, wheelLevel: -12.5, jumpTier: -12.9, gatherTier: -17.4, glintEnemy: -11.1, glintSky: -12.6, release: -5.0, killLine: -12.9 };
  let trimDb = 0;
  // wetK: how much of the space the new sounds get (the user, 2026-10-02: "they have too much reverb/echo"): Settings → Audio → "Echo"
  // scales the rooftop send, the slaps and the hall sends of every new sound (default 30% of the first pass). The old sounds and
  // level 3's (approved as they are) play at 1.
  // Clyde's gun had no sounds before the new set, so it keeps its own in both (the classic stand-in was a distant enemy's shot)
  const OWN = new Set(['club_scan', 'club_crack', 'drone_tell', 'drone_dive', 'drone_down', 'noor_call', 'boss_servo', 'boss_phase', 'boss_charge', 'boss_clamp', 'club_motor', 'club_scream', 'wave_scream', 'club_bodyland', 'club_horror', 'club_darkhit', 'powerSlide', 'powerLeap', 'psReady', 'shoulderSlam', 'gigaFire', 'gigaWave', 'shotSlug', 'shotBreach', 'shotCannon', 'scrape_wood','scrape_clay','scrape_metal','scrape_tile','scrape_stone','roll_wood','roll_clay','roll_metal','roll_tile','roll_stone','chainRattle', 'neckCrack', 'flipCock', 'gunShoulder', 'shoulderRoll', 'gunTap', 'gunCheck', 'pChop', 'pFlick', 'pForearm', 'pArm', 'pKnee', 'pElbow', 'pKick', 'pStamp', 'pSlap', 'pPalm', 'pShove', 'pMass', 'pBrute', 'leapLand', 'pbCue', 'spinCock', 'shot_double', 'shot_drum', 'shot_howitzer', 'blastBoost', 'blastJump', 'meathook', 'hookFire', 'hookDry', 'shellLoad', 'shellBack', 'slideLaunch', 'ramHit', 'bootHit', 'bodyHit', 'bodyLand', 'bodySplat', 'slideHit', 'propLift', 'propThrow', 'propKick', 'propHit', 'hitTick', 'headTick', 'killTick', 'town_glass','town_metal','town_stone','town_collapse','town_pressure','pistolShot', 'breakerShot', 'breakerCharge', 'shotHit', 'shotWall', 'ricochet', 'dryFire', 'reloadOut', 'reloadIn', 'reloadPerfect', 'reloadJam', 'gunWhip', 'whipHit', 'gunKick', 'kickHit', 'transform', 'shot_shotgun', 'shotgunPump', 'shot_sniper', 'sniperBolt', 'shot_akimbo', 'cannonCharge', 'cannonFire', 'gunFold', 'sunShot', 'spreeIn', 'spreeDash', 'spreeSpin', 'spreePillar', 'domeRise', 'domeEnd']);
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
  // (2026-12-09: the main thread's share, timed and in slices. What a take costs here, its making and its trimming, is counted in bakeMs
  // (bakeStats().ms, which Stutter's "sound baked" tag reads): it was the render's whole wall time, seconds of the audio thread's own work,
  // and the tag blamed a bake for any long frame that followed one. The trimming of the six takes, one unbroken 60 ms of the main thread
  // on an RTX 4090 PC, is now a capture a task: the same arithmetic in the same order, so the same takes to the sample (dev/tools/bake-same.mjs))
  const bakeYield = () => new Promise((r) => setTimeout(r, 0));
  const bakeLog = []; // (the last 200 slices of the main thread's bake work: [when it ended, ms], dev/tools/perf-play.mjs reads them)
  const bakeSlice = (t0) => { const t = performance.now(), ms = t - t0; bakeMs += ms; bakeLog.push([t, ms]); if (bakeLog.length > 200) bakeLog.shift(); };
  function bakeOne(key, make) {
    const sr = ctx.sampleRate, L = Math.round(SPAN * sr), off = new OfflineAudioContext(PARTS * 2, L * TAKES, sr), mg = off.createChannelMerger(PARTS * 2), lc = ctx; mg.connect(off.destination);
    const capt = (i) => { const g = off.createGain(), sp = off.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; g.connect(sp); sp.connect(mg, 0, i * 2); sp.connect(mg, 1, i * 2 + 1); return g; };
    const C = { sfx: capt(0), world: capt(1), roof: capt(2), verb: capt(3), slap: capt(4), unsafe: false, threw: false }, B = baked.get(key);
    const take = () => { // one take, now, on the offline graph, rolling its own dice (a bake runs whenever the render pauses: it
      // mustn't draw from the game's random numbers, or the headless check's repeat runs would differ by how fast the machine is)
      const t0 = performance.now(), live = { ctx, sfx, world, verbSend, force, trimDb, wetK }, st = window.setTimeout, mr = Math.random;
      ctx = off; sfx = C.sfx; world = C.world; verbSend = C.verb; force = true; bakeCap = C; wetK = 1; Math.random = bakeRnd; window.setTimeout = () => { C.unsafe = true; return 0; }; // a sound that schedules more later can't be baked
      try { make(); } catch (e) { C.threw = true; } finally { ({ ctx, sfx, world, verbSend, force, trimDb, wetK } = live); bakeCap = null; window.setTimeout = st; Math.random = mr; bakeSlice(t0); }
    };
    take();
    for (let k = 1; k < TAKES; k++) off.suspend((k * L) / sr).then(() => { take(); off.resume(); });
    // a take's capture trimmed to its sound: undefined when nothing went this way, null when this sound can't be baked (it plays live)
    const scan = (buf, k, p) => {
      const a = buf.getChannelData(p * 2).subarray(k * L, (k + 1) * L), b = buf.getChannelData(p * 2 + 1).subarray(k * L, (k + 1) * L);
      let last = -1, peak = 0; for (let i = 0; i < L; i++) { const v = Math.max(Math.abs(a[i]), Math.abs(b[i])); if (!(v < 50)) return null; if (v > peak) peak = v; if (v > 3e-5) last = i; }
      if (peak < 1e-4) return undefined; // nothing went this way
      if (last > L - sr * 0.05) return null; // still ringing at the end of its stretch: too long to bake
      const n = last + Math.round(sr * 0.01), ab = lc.createBuffer(2, n, sr); ab.copyToChannel(a.slice(0, n), 0); ab.copyToChannel(b.slice(0, n), 1);
      return { p, buf: ab };
    };
    // a send that's only the dry sound turned down (the new set's room, an old sound's single verb) keeps a level, not a copy
    const sends = (parts) => {
      const dry = parts.filter((q) => q.p < 2);
      if (dry.length === 1) for (const w of parts) {
        if (w.p !== 2 && w.p !== 3) continue; let xy = 0, xx = 0, yy = 0; const d0 = dry[0].buf, n = Math.min(d0.length, w.buf.length);
        for (let c = 0; c < 2; c++) { const x = d0.getChannelData(c), y = w.buf.getChannelData(c); for (let i = 0; i < n; i++) { xy += x[i] * y[i]; xx += x[i] * x[i]; yy += y[i] * y[i]; } }
        const k = xy / (xx || 1), res = yy - 2 * k * xy + k * k * xx; // what's left of the send after taking k times the dry away
        if (yy > 0 && res / yy < 1e-4 && w.buf.length <= d0.length + 8) { w.k = k; w.buf = null; }
      }
    };
    return off.startRendering().then(async (buf) => {
      if (C.threw || C.unsafe) { B.state = 'live'; return; }
      const list = [];
      for (let k = 0; k < TAKES; k++) {
        const parts = []; let dur = 0;
        for (let p = 0; p < PARTS; p++) {
          const t0 = performance.now(), q = scan(buf, k, p); bakeSlice(t0);
          if (q === null) { B.state = 'live'; return; }
          if (!q) continue;
          parts.push(q); dur = Math.max(dur, q.buf.length / sr);
          await bakeYield(); // (a capture a task: the frames go on between them)
        }
        const t0 = performance.now(); sends(parts); bakeSlice(t0);
        if (parts.length) list.push({ parts, dur });
      }
      if (!list.length) { B.state = 'live'; return; }
      B.takes = list; B.state = 'ready'; bakes++;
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
    vEnd(v.end); let vs = voices.get(name); if (!vs) voices.set(name, (vs = []));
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
  // ── Vee's own sounds (CS-207, the motion pass; js/deep-vee.js, on js/deepkit.js): each rendered once into a few takes (in a worker, or in
  // idle moments), played as a buffer at a level matched to its nearest kin. (The deep kit's takes for the fight's own sounds, take B and
  // the 19 more, went with the SFX pass: the user, 2026-10-13, "get rid of it")
  const DEEP = {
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
    vKneel: { own: 'vee_kneel', vs: [{ o: {}, n: 2 }], pick: () => 0, ref: () => 0.004, k: () => 1 }, // (Chapter 6's end: her knee down with him, 2026-11-04)
    vDrop: { own: 'vee_drop', vs: [{ o: {}, n: 2 }], pick: () => 0, ref: () => 0.004, k: () => 1 }, // (Chapter 6's end: her blade let go on the stone, 2026-11-04)
    vNoto: { own: 'vee_noto', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.003, k: (o) => (o.soft ? 0.6 : 1) }, // (the seat's click, FB-1222: under vSheathe's level; Step 2: the calm sheathe's seat too, an idle one softer)
    // Step 2, the calm draw and sheathe (veemove.js VCX, deep-vee.js): the kiri's detent, the slide out, the slide home; around the heel's level
    vDrawLock: { own: 'vee_drawLock', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0028, k: (o) => (o.soft ? 0.6 : 1) },
    vDrawSlide: { own: 'vee_drawSlide', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0038, k: (o) => (o.soft ? 0.5 : 1) },
    vSheatheSlide: { own: 'vee_sheatheSlide', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.003, k: (o) => (o.soft ? 0.5 : 1) },
    // Beat 1, her walk's contacts (veemove.js walkFoley): rank 3 by name (step*, sheath*), under the draw's and the noto's levels
    stepHeel: { own: 'vee_heel', vs: [{ o: {}, n: 4 }], pick: () => 0, ref: () => 0.0036, k: (o) => clamp(Number.isFinite(o.k) ? o.k : 1, 0.2, 1.2) },
    stepFore: { own: 'vee_fore', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.002, k: (o) => clamp(Number.isFinite(o.k) ? o.k : 1, 0.2, 1.2) },
    stepCloth: { own: 'vee_cloth', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0012, k: (o) => clamp(Number.isFinite(o.k) ? o.k : 1, 0.1, 1) },
    stepHeelRun: { own: 'vee_heelRun', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0043, k: (o) => clamp(Number.isFinite(o.k) ? o.k : 1, 0.2, 1.2) },
    // (2026-12-10, the director: "during ultra speed her footsteps go quieter than louder": past the sprint the strike rose 1.4 dB and stopped
    // while the rush's beds rose ~3, so in the live mix an ultra strike stood ~6 dB over the bed, as a sprint's did (dev/tools/vee-steps-live.mjs).
    // Past the sprint's 10.5 m/s (o.sp, vee-gait.js walkFoley) it grows with her speed, no ceiling, and gets heavier, not sharper (round 2, Neon's
    // listen: round 1's +4/octave read as closer stiletto clicks): +2.2 dB at 15 m/s, +4.2 at 22, +5.6 at 30, +6.5 at 36; played lower (-10% at
    // 25 m/s, -16% from 33) and ±2.5% a step, six takes, so 300 steps a minute never repeat; and tilted heavier (stepW). At or under 10.5 as before)
    stepHeelSprint: { own: 'vee_heelSprint', vs: [{ o: {}, n: 6 }], pick: () => 0, ref: () => 0.0052, k: (o) => clamp(Number.isFinite(o.k) ? o.k : 1, 0.25, 1.25) * (o.sp > 10.5 ? Math.pow(10, 2.7 * Math.log2(1 + (o.sp - 10.5) / 6) / 20) : 1),
      rate: (o) => (o.sp > 10.5 ? Math.max(0.84, 1 - 0.007 * (o.sp - 10.5)) * (o.jit ??= 1 + crand(-0.025, 0.025)) : 1), fx: (o, g) => stepW(o, g) },
    stepClothRun: { own: 'vee_clothRun', vs: [{ o: {}, n: 3 }], pick: () => 0, ref: () => 0.0015, k: (o) => clamp(Number.isFinite(o.k) ? o.k : 1, 0.1, 1) },
    sheathSettle: { own: 'vee_settle', vs: [{ o: {}, n: 2 }], pick: () => 0, ref: () => 0.0016, k: (o) => clamp(Number.isFinite(o.k) ? o.k : 1, 0.1, 1) },
    bladeDrag: { own: 'vee_drag', vs: [{ o: {}, n: 1 }], pick: () => 0, ref: () => 0.014, loop: true }, // (held by dragTick, never played by deepPlay)
  };
  let deepOff = false; const deepTakes = new Map(), deepLast = new Map(), deepN = {}, deepWant = new Set(), deepVoices = new Map(), deepLastT = new Map(); let deepQ = [], deepBusy = false;
  // Vee's own are rendered ahead (her motion pass is live since 2026-10-17)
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
    if (!ctx || ctx instanceof OfflineAudioContext || typeof Deep === 'undefined') return;
    for (const [name, D] of Object.entries(DEEP)) { const s = 'own';
      D.vs.forEach((V, vi) => { for (let i = 0; i < V.n; i++) { const key = `${s}|${name}|${vi}`; if (!deepTakes.has(key)) deepTakes.set(key, []); if (deepTakes.get(key).length + deepQ.filter((j) => j.key === key).length + (deepPend.get(key) || 0) < V.n) deepQ.push({ key, recipe: D.own, o: V.o, take: i }); } }); }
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
  // the weight under a strike past the sprint (stepHeelSprint): the same take tilted, its body up (+3 dB under 180 Hz at 10.5 m/s to +6 at 36)
  // and its click down (-2 dB over 2.6 kHz to -3.5), faded in over 10.5-13.5 m/s. (A dry 105 -> 48 Hz sub under it was the other way: at
  // 30 m/s it peaked 3 dB higher for the same click, -35 dB over 2 kHz either way; the tilt adds no layer)
  function stepW(o, g) {
    const v = o.sp || 0; if (!(v > 10.5)) return g; const r = clamp01((v - 10.5) / 3), w = clamp01((v - 10.5) / 25.5);
    const ls = ctx.createBiquadFilter(), hs = ctx.createBiquadFilter(); ls.type = 'lowshelf'; ls.frequency.value = 180; ls.gain.value = (3 + 3 * w) * r; hs.type = 'highshelf'; hs.frequency.value = 2600; hs.gain.value = -(2 + 1.5 * w) * r;
    g.connect(ls); ls.connect(hs); return hs;
  }
  // play one in place of today's sound; false when the option is off or its takes aren't ready (today's plays instead)
  function deepPlay(name, o = {}) {
    const D = DEEP[name]; if (!D || D.loop) return false; const set = 'own'; if (bakeCap || !ctx || (ctx instanceof OfflineAudioContext && !deepOff)) return false; // (deepOff: a dev render, dev/tools/vee-steps.mjs, plays her own takes too)
    const vi = D.pick(o), T = deepTakes.get(`${set}|${name}|${vi}`); if (!T || !T.length) { if (D.own) deepWant.add(name); deepPrepare(); return false; }
    { const t0 = now(), V = (deepVoices.get(name) || []).filter((e) => e > t0), R = (deepLastT.get(name) || []).filter((s) => t0 - s < 0.04); if (V.length >= 6 || R.length >= 3) return true; R.push(t0); deepLastT.set(name, R); deepVoices.set(name, V); } // (three of a name in any 40 ms: a wheel through three at once is three sounds)
    const key = `${set}|${name}|${vi}`; let i = Math.floor(crand(0, T.length)); if (T.length > 1 && i === deepLast.get(key)) i = (i + 1) % T.length; deepLast.set(key, i); // (never the same take twice running)
    const tk = T[i], src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = tk.b; if (D.rate) src.playbackRate.value = D.rate(o); g.gain.value = D.ref(vi) / Math.max(1e-6, tk.loud) * (D.k ? D.k(o) : 1);
    const dst = out(D.world ? 'world' : 'sfx', o.pan || 0), at = now() + (D.at ? D.at(o) : 0); src.connect(g); (D.fx ? D.fx(o, g) || g : g).connect(dst); src.start(at); // (fx: a sound's own shaping on its way out, stepW) deepVoices.get(name).push(now() + tk.b.duration / (D.rate ? D.rate(o) : 1)); deepN[name] = (deepN[name] || 0) + 1;
    { const L = (deepSrc.get(name) || []).filter((v) => v.end > now()); L.push({ src, g, end: now() + tk.b.duration }); deepSrc.set(name, L); } return true;
  }
  // a deep sound of a name let go at once (a 6 ms fade): Vee's sheathe slide, when a press cuts the sheathe before its seat (veemove.js cutTr)
  const deepSrc = new Map(), deepCutN = {};
  function deepCut(name) {
    if (!ctx) return 0; const t = now(), L = (deepSrc.get(name) || []).filter((v) => v.end > t); deepSrc.set(name, []);
    for (const v of L) { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.006); v.src.stop(t + 0.04); } catch (e) { /* already stopped */ } }
    deepCutN[name] = (deepCutN[name] || 0) + L.length; return L.length;
  }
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
    if (!ok()) return; if (name === 'swing' && o.air && !realSfx) return; if (CLUB_SLICE && CLUB_SAY[name] && CLUB_SAY[name](o)) return; if (CG_SAY[name] && cgOn()) return CG_SAY[name](o); if (name === 'bladeDrag') return dragTick(o); if (deepPlay(name, o)) return; const e = SFX[name]; if (!e) return; const classic = !OWN.has(name);
    if (name in HOT && !baking()) return hot(name, classic ? 'c' : 'n', o, HOT[name]);
    if (classic) return e[0](o);
    trimDb = TRIM[name] || 0; wetK = Settings.get('sfxSpace'); try { e[1](o); } finally { trimDb = 0; wetK = 1; }
  }
  // the plain calls a fight makes many times a second (the enemy's own hit, death, block, swing), through the same door
  const HOT_FN = { enemyHit: 0, enemyDeath: 0, enemyBlock: (o) => ({ n: Math.min(6, o.n || 0) }), enemySwing: (o) => ({ heavy: !!o.heavy }) };
  const HOT_FN_SRC = {};
  function hotFn(name, fn) { HOT_FN_SRC[name] = fn; const norm = HOT_FN[name]; return function (o = {}) { if (!ok()) return; if (CG_FN[name] && cgOn() && CG_FN[name](o || {}) !== false) return; if (deepPlay(name, o || {})) return; if (baking()) return fn(o); return hot(name, 'f', o || {}, norm); }; }
  // Baked ahead (Clyde chosen, a fight starting), so even the first shots are cheap. Resolves when the queue is empty.
  function prebake(names) {
    if (!ctx || ctx instanceof OfflineAudioContext || Settings.get('bakeSfx') === false) return Promise.resolve();
    for (const n of names) {
      if (n in HOT && SFX[n]) { const set = !OWN.has(n) ? 'c' : 'n'; entry(n, set, HOT[n] ? HOT[n]({}, set) : {}); }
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
  function _cutting(v) { cutting = v; }
  function _sweep() { if (ctx) sweep(ctx, ctx.currentTime); } // (what guard() does each frame live, for an offline render's timeline)
  function setMuted(m) { muted = m; if (master) master.gain.value = m || away ? 0 : Settings.get('volume'); }
  function setVolume(v) { Settings.set('volume', v); if (master && !muted && !away) master.gain.value = v; }

  // The building blocks, for the Sound Lab (dev/lab/sound.js): it runs a copy of any sound, or a new one, against these
  // so what it makes pastes straight into this file. Read-only; nothing here changes a sound (Q44).
  const _kit = {
    now, out, env, tone, noise, ring, sub, crack, chirp, tail, crackle, flange, jet, swell, explode, scrape, steelRing, cut, distCurve, makeNoise, bus, modal, thump, snap, crunch, grit, air, slap, roar, MAT, bus2, roof, swish, cloth, gas, scuff, vary, SFX,
    get ok() { return ok; }, get ctx() { return ctx; }, get white() { return white; }, get pink() { return pink; }, get brown() { return brown; },
    get hardCurve() { return hardCurve; }, get softCurve() { return softCurve; }, get sfx() { return sfx; }, get world() { return world; }, get verbSend() { return verbSend; },
    RING_R, RING_A, RING_D, CUTS, CUT_VOICE, BPM, cgWhoosh, cgSub,
  };
  // ── The club slice's combat cues (Track 4, 2026-11-28; dev/sound/club-sfx.py, every layer made there: no samples, no paid service) ──
  // Named cues over the sample bank's club_* takes (audio/sfx/, js/samples.js: never the same take twice running), each scaled by what
  // the call says and played through the mix like any recorded take; the parry and the blast dip the music (duckMix) on their frame.
  // New names only: every existing name plays as it did. Under ?slice=club the parries (parry, parryMedium, parryHeavy) and
  // say('cannonFire') play the club's takes in their place once those have loaded (the old synthesis until then).
  //   cutterParry({ pan, weight, tier })  the Long Cutter's deflect. weight 0..1 (the Weight built, normalised by the caller) or a
  //                                       streak tier (0..8): picks club_parry_1/2/3 and, within it, lower and louder as it grows
  //   cutterSlash({ pan, power })  cutterDive({ pan })  bulkheadCleave({ pan, power })  bulkheadRam({ pan })  breachBlast({ pan, k })
  //   meathookFire({ pan })  meathookReel({ pan })  takenSurge({ pan })  takenDown({ pan })
  // Every cue takes { delay } (s) and { db }. A take's hit is not always at its start (the dive's fall comes first, 0.5 s; the ram's grind,
  // 1.05 s; the slash's shear, 0.16 s): Samples.onset(name) says how far in, for a caller that wants the hit on a frame.
  // Each returns true when it played (false: the bank hasn't loaded yet, or no context).
  const CLUB_SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);
  function clubPlay(n, o, rate = 1, db = 0) {
    if (!ok() || typeof Samples === 'undefined' || !Samples.ready(n)) return false; const r = rate * (o.rate || 1);
    Samples.play(n, { pan: o.pan || 0, rate: Math.abs(r - 1) > 0.001 ? r : undefined, db: db + (o.db || 0), delay: o.delay || 0 }); return true;
  }
  const clubW = (o) => Math.max(0, Math.min(1.2, o.weight != null && typeof o.weight === 'number' ? o.weight : { light: 0.15, medium: 0.5, heavy: 0.85 }[o.weight] ?? (o.tier ? o.tier / 8 : 0.15)));
  const CLUB = {
    cutterParry(o = {}) { const w = clubW(o), n = w < 0.34 ? 1 : w < 0.67 ? 2 : 3, x = Math.min(1, w); if (!clubPlay('club_parry_' + n, o, 1.05 - 0.1 * x, -1.5 + 3 * x)) return false; duckMix('parry'); return true; },
    cutterSlash: (o = {}) => clubPlay('club_cutter_slash', o, 1.03 - 0.03 * Math.min(2, o.power || 1), 0),
    cutterDive: (o = {}) => { if (!clubPlay('club_cutter_dive', o)) return false; duckMix('hit'); return true; },
    bulkheadCleave: (o = {}) => clubPlay('club_bulk_cleave', o, 1.02 - 0.02 * Math.min(2, o.power || 1), 0),
    bulkheadRam: (o = {}) => clubPlay('club_bulk_ram', o),
    breachBlast(o = {}) { const k = Math.max(0, Math.min(1, o.k ?? 0.6)); if (!clubPlay('club_breach_blast', o, 1.04 - 0.08 * k, -2 + 2 * k)) return false; duckMix('parry'); return true; },
    meathookFire: (o = {}) => clubPlay('club_hook_fire', o),
    meathookReel: (o = {}) => clubPlay('club_hook_reel', o),
    takenSurge: (o = {}) => clubPlay('club_taken_surge', o, 0.97 + 0.06 * Math.random()),
    takenDown: (o = {}) => clubPlay('club_taken_down', o, 0.95 + 0.1 * Math.random()),
    // the music's dip on a frame the caller names (the slice's Counters: each of the four nukes dips it as a Counter does, deeper as it is
    // heavier, e the Counter's size); '_' keeps it out of the mix's voices (it makes no sound)
    _clubDuck: (kind = 'counter', e = 1) => { duckMix(DUCK[kind] ? kind : 'counter', e); return true; },
  };
  const CLUB_SAY = { cannonFire: (o) => CLUB.breachBlast(o) }; // (the slice's names through say: the club's take in the old one's place)
  let musicBus = null;
  function musicIn() { if (!ctx || ctx instanceof OfflineAudioContext) return null; if (!musicBus) { musicBus = ctx.createGain(); musicBus.connect(bed); } return musicBus; }
  const api = {
    get ctx() { return ctx; }, musicIn,
    // (for the UI session's js/uisound.js, 2026-10-10: its sounds through the same master, volume, mute and duck; and the combat pulse's
    // clock for a HUD that breathes on the beat, visual only, never input)
    // any deep recipe's take, rendered in the worker (or here, if there's none): resolves { b: AudioBuffer, loud } (the UI session's sounds)
    renderTake: (recipe, take = 0, o = {}) => new Promise((res, rej) => { if (!ctx || typeof Deep === 'undefined' || !Deep.DEFS[recipe]) return rej(new Error('no such take: ' + recipe));
      if (!deepRender(recipe, take, o, res, () => rej(new Error('render failed: ' + recipe)))) { const c = Deep.render(recipe, take, o, ctx.sampleRate); res({ b: Deep.toBuffer(ctx, c), loud: Deep.loudK(c.L, c.R) }); } }),
    uiOut: () => (ctx ? out('sfx', 0) : null), sfxOut: (bus, pan) => (ctx ? out(bus, pan) : null), /* (a recorded take's way into the mix: samples.js) */ pulseClock: () => ({ beat: BEAT, step: stepN, at: nextStep, tier: pulseTier }),
    init, _cutting, _sweep, LIFE, deepPrepare, deepCut, get deepCuts() { return { ...deepCutN }; }, set _deepOffline(v) { deepOff = !!v; deepVoices.clear(); deepLastT.clear(); }, get deepStats() { let ready = 0; for (const T of deepTakes.values()) ready += T.length; return { ready, queued: deepQ.length + [...deepPend.values()].reduce((a, b) => a + b, 0), worker: !!deepW, played: { ...deepN } }; }, _force, _measure, _render, _renderTimeline, _kit, get DEEP() { return DEEP; }, bakeStats, _bakeList, _takes, _bakeSlices: () => bakeLog.slice(), prebake, GUN_SOUNDS, FIGHT_SOUNDS, setPulse, get started() { return started; }, get muted() { return muted; }, setMuted, setVolume, now,
    muffle, unmuffle, hush, tickAmbience, setAmbienceLevel, get Ambience() { return Ambience; }, taiko, restoreMix, guard, get restores() { return restores; }, get toCut() { return toCut.filter((e) => e[2] === ctx).length; }, get cuts() { return cutN; }, get stalls() { return stalls; }, get heals() { return heals; }, _healMaster: () => healMaster(),
    parry, whiff, rust, block, swing, bladeAir, slashHit, chargeTick, iaiRelease, delayedCut, mercyCut, mercyRelease, mercyFall, brutalTear, wheelGround, waveRoll,
    hurt, breakCharge, death, glint, enemySwing: hotFn('enemySwing', enemySwing), gunshot, barrageCharge, reflect, enemyHit: hotFn('enemyHit', enemyHit), stagger, enemyDeath: hotFn('enemyDeath', enemyDeath),
    thunderWarn, thunder, explosion, whistle, debrisBreak, rumble, beamCharge, beamFire, fireball,
    step, jump, land, dash, flip, wallKick, dodgeRead, flowEnd,
    wind, rushLaunch, rushBurn, rushLost, rushHum, rushBreak, rushGear, rushTear, jumpTier, jumpLaunch, dashTear, slideStart, slideScrape, heelScrape, brakeBite, pivotPlant, pivotLaunch, coilStrain, coilFull, coilRelease, airSnap, jumpPush, driveKick, diveSwell, slam, jet, chirp, flange, explode, diveDrone,
    parryMedium, parryHeavy, ricochet, cleave, beamGrind, beamTick, zap, cleaveGround, starSwing, starBlast, thunderHum, thunderclap, thunderRoll, sheathClick, flashTick, cut, groundSlam, bladeBeam, setAmbience, mendTick, partner, partnerDown, inStep, handoff, handCatch, coverBreak, stepChain, oneCounter, pierceTell, boltAction, enemyBlock: hotFn('enemyBlock', enemyBlock), deflected, guardCounter, abilityOpen, abilityTick, abilityBegin, abilityPour, abilityHeal, abilityRevive, abilityShield, abilityLance, abilityLaunch, abilitySurge, airLunge, flyerDown, grappleReel, titleCut, kneeLand, postureBreak, killConfirm, lastKill, dropBoom, gasBurst, lift, sonicBoom, cloudPass, apex, grappleMiss, grappleStow, grappleDry, lockOn, lockSwitch, yank, finisherBeat, finisherKill, reviveUp, merged, bossFelled, jackpot, sniperShot, emberFall, coverClang,
    starChord, starHum, kaguraSlash, dragonCoil, kaguraSun2, dragon2, dragonCrash2, flameBed, dip, starCommand, starIgnite, starPillar, starWhistle, starBeam, starShimmer, grappleFire, grappleAttach, grappleRelease, grappleFail, diveStart, diveImpact, waveBoom,
    gatherStart, gatherTick, gatherStop, beatFist, beatFlare, beatFlareEnd, beatCatch, releaseLevel, release, releaseSlash, tierUp, waveStart, ui,
    cycleEngine, cycleBoost, cycleLand, cycleBump, cycleCrash, // (the cycle's: cycle.js)
    elimBlink, elimCut, elimRaise, elimSlam, elimBuild, elimRush, elimCue, strain, strainHold, holdStop, streakStatic, streakVoid, streakHalo, lightSpray, lightTag, chainLeg,
    say, timeCatch, _air: () => (airV && airV.c === ctx ? { on: airV.on, level: airV.g.gain._glide || 0 } : null), get SFX() { return SFX; }, get cgStats() { return { ...cgN }; }, // (how many Combat Gods hits played, for dev/checks.js)
    get mixStats() { return { ...voxN, ducks: { ...voxN.ducks }, peakRank: voxN.peakRank.slice(), alive: ctx ? vlist().length : 0, limits: { rank: VLIM.slice(), total: VTOT } }; }, _mixReset: () => { Object.assign(voxN, { made: 0, stolen: 0, refused: 0, peak: 0, peakRank: [0, 0, 0, 0], ducks: { parry: 0, counter: 0, hit: 0 } }); }, rankOf, weightOf, _duckTrace, _charged: (L) => { charged = { L, t: now() }; }, _mixTotal: (n) => { const w = VTOT; if (n) VTOT = n; return w; }, // (the checks and the Lab: a charge gathered to L, for the landing that spends it)
  };
  // every call from outside a voice of the mix (its rank, its limit, its ducks, its weight); the held beds and the controls pass straight through
  // the club slice's cues (above) as Sound's own names, and under the slice the parries through the Long Cutter's (the old one's call, its
  // arguments and its duck kept whenever the club's take can't play)
  Object.assign(api, CLUB);
  if (CLUB_SLICE) for (const [k, w] of [['parry', null], ['parryMedium', 0.5], ['parryHeavy', 0.85]]) {
    const f = api[k]; api[k] = function (o = {}) { const p = o || {}; if (CLUB.cutterParry({ pan: p.pan || 0, weight: w ?? clubW(p) })) return; return f.apply(this, arguments); };
  }
  for (const k of Object.keys(api)) { const d = Object.getOwnPropertyDescriptor(api, k); if (d && typeof d.value === 'function' && !k.startsWith('_') && k !== 'rankOf' && k !== 'weightOf') api[k] = voiced(k, d.value); }
  return api;
})();
