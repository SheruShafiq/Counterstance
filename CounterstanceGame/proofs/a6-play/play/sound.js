// Proof A6: the exchange's sounds. Two sets, N switches between them:
//   'fal'  recorded-sounding takes made by a sound model (ElevenLabs sound effects through fal; tools/sfx_fal.py made them and
//          cut them into ./sfx/). Two to four takes of each, one picked at each play and its pitch nudged, so no two are alike.
//   'made' the first draft, made in the browser from noise and tones (no files). The user: "Not a fan of the sfx u make".
// Until the takes have loaded, or for a sound with no take, the made one plays. M mutes. Sound starts at the first key or click
// (browsers ask for that).
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.held = []; this.set = 'fal'; this.takes = {}; this.last = {}; this.loaded = false; }
  async load() {                                                       // the takes, once the browser lets sound start
    try {
      const book = await (await fetch('./sfx/sfx.json')).json();
      await Promise.all(Object.entries(book).map(async ([name, files]) => {
        this.takes[name] = await Promise.all(files.map(async (f) => this.ctx.decodeAudioData(await (await fetch('./sfx/' + f)).arrayBuffer())));
      }));
      this.loaded = true;
    } catch (e) { console.warn('sounds: the takes did not load, the made ones play', e); }
  }
  // Play a take of a sound: a different one from last time, its pitch a little off. Gives back its volume node, or null when
  // this set is not in use or has no such sound (then the caller makes the sound itself).
  take(name, gain = 1, { rate = 1, vary = 0.05, delay = 0, fit = 0 } = {}) {
    const all = this.set === 'fal' && this.takes[name];
    if (!all || !all.length) return null;
    let i = Math.floor(Math.random() * all.length);
    if (all.length > 1 && i === this.last[name]) i = (i + 1) % all.length;
    this.last[name] = i;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = all[i];
    s.playbackRate.value = (fit ? Math.max(0.6, Math.min(1.4, all[i].duration / fit)) : rate) * (1 + (Math.random() * 2 - 1) * vary);   // fit: stretched to last that long
    g.gain.value = gain;
    s.connect(g); g.connect(this.out);
    s.start(c.currentTime + delay);
    return g;
  }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.out = c.createGain(); this.out.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.2;
    this.out.connect(comp); comp.connect(c.destination);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.load();
  }
  mute(on) { this.muted = on; if (this.out) this.out.gain.value = on ? 0 : 0.9; }
  // --- parts -------------------------------------------------------------------------------------------------------------
  env(g, t, pts) { g.gain.setValueAtTime(0.0001, t); for (const [dt, v] of pts) g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0001), t + dt); }
  noise(t, dur, type, f0, f1, q, pts) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(g, t, pts);
    s.connect(f); f.connect(g); g.connect(this.out);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return g;
  }
  tone(t, dur, type, f0, f1, pts, detune = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    this.env(g, t, pts);
    o.connect(g); g.connect(this.out);
    o.start(t); o.stop(t + dur + 0.05);
    return g;
  }
  get ok() { return this.ctx && !this.muted; }
  // --- the sounds --------------------------------------------------------------------------------------------------------
  whoosh(k = 1) {                                                      // the blade through air: a swept band and a thin high edge
    if (!this.ok || this.take('whoosh', 0.55 * k, { rate: k > 1 ? 0.92 : 1.04 })) return;
    const t = this.ctx.currentTime, p = 0.9 + Math.random() * 0.25;
    this.noise(t, 0.2, 'bandpass', 500 * p, 3600 * p, 1.4, [[0.05, 0.5 * k], [0.2, 0.001]]);
    this.noise(t + 0.02, 0.14, 'highpass', 5200, 7800, 0.7, [[0.04, 0.16 * k], [0.14, 0.001]]);
  }
  hit(k = 1) {                                                         // a cut landing: a low knock, a crack, cloth and flesh, a short ring of steel
    if (!this.ok || this.take('hit', 0.95 * k, { rate: k > 1 ? 0.94 : 1 })) return;
    const t = this.ctx.currentTime;
    this.tone(t, 0.16, 'sine', 120, 42, [[0.004, 0.9 * k], [0.16, 0.001]]);
    this.noise(t, 0.05, 'highpass', 1800, 2600, 0.7, [[0.002, 0.7 * k], [0.05, 0.001]]);
    this.noise(t + 0.005, 0.12, 'lowpass', 1100, 420, 0.9, [[0.006, 0.6 * k], [0.12, 0.001]]);
    for (const [f, a] of [[2140, 0.07], [3310, 0.05], [4730, 0.03]]) this.tone(t, 0.4, 'sine', f, f * 0.995, [[0.003, a * k], [0.4, 0.0005]], Math.random() * 20 - 10);
  }
  // the rest of her ground string: each has takes of its own; without them, the nearest of the others
  stab(k = 1) { if (this.ok && !this.take('stab', 0.85 * k)) this.hit(k); }             // the thrust going in
  spin(k = 1) { if (this.ok && !this.take('spin', 0.7 * k, { vary: 0.03 })) this.whoosh(1.4 * k); }   // the wheel: one long sweep round her
  blast(k = 1) { if (!this.ok || this.take('blast', 0.9 * k)) return; this.slam(k); }   // Clyde's gun
  slam(k = 1) { if (!this.ok || this.take('slam', 0.8 * k)) return; this.thud(0.7 * k); this.step(1.2); }   // the falling cut meeting the floor
  skid(k = 1) { if (this.ok && !this.take('skid', 0.4 * k)) this.noise(this.ctx.currentTime, 0.3, 'bandpass', 1300, 500, 0.8, [[0.02, 0.22 * k], [0.3, 0.001]]); }
  clang() {                                                            // his sword hitting the floor
    if (!this.ok || this.take('clang', 0.6)) return;
    const t = this.ctx.currentTime;
    for (const [f, a] of [[1730, 0.09], [2870, 0.07], [4410, 0.05], [6120, 0.03]]) this.tone(t, 0.7, 'triangle', f, f * 0.99, [[0.002, a], [0.7, 0.0005]], Math.random() * 30 - 15);
    this.noise(t, 0.04, 'highpass', 3000, 5000, 0.7, [[0.002, 0.3], [0.04, 0.001]]);
  }
  coil() {                                                             // she gathers: a low tone climbing and the air drawing in, cut dead at the strike
    if (!this.ok) return;
    const g = this.take('coil', 0.55, { fit: 0.6, vary: 0 });
    if (g) { this.held.push(g); return; }
    const t = this.ctx.currentTime;
    this.held.push(this.tone(t, 0.6, 'sawtooth', 62, 124, [[0.3, 0.10], [0.6, 0.16]]));
    this.held.push(this.noise(t, 0.6, 'bandpass', 300, 2400, 2.5, [[0.35, 0.10], [0.6, 0.30]]));
  }
  strike() {                                                           // the cut nobody sees: everything stops, one high clean note of steel over a falling low end
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    for (const g of this.held) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); }
    this.held = [];
    if (this.take('strike', 0.9, { vary: 0.02 })) return;
    this.noise(t, 0.03, 'highpass', 4000, 9000, 0.7, [[0.001, 0.8], [0.03, 0.001]]);
    for (const [f, a] of [[3120, 0.12], [4400, 0.09], [6230, 0.06], [8810, 0.03]]) this.tone(t, 1.3, 'sine', f, f * 0.998, [[0.002, a], [1.3, 0.0003]], Math.random() * 12 - 6);
    this.tone(t, 0.7, 'sine', 170, 28, [[0.004, 0.9], [0.7, 0.001]]);
  }
  tick(k) {                                                            // a graphic frame turning over: a dry click, its pitch by the frame
    if (!this.ok || this.take('tick', 0.4, { rate: 0.9 + 0.14 * (k % 3), vary: 0.02 })) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.022, 'bandpass', 1500 + 900 * (k % 3), 1500 + 900 * (k % 3), 3, [[0.001, 0.5], [0.022, 0.001]]);
    this.tone(t, 0.05, 'sine', 90 + 30 * (k % 2), 50, [[0.002, 0.5], [0.05, 0.001]]);
  }
  red() {                                                              // the red hold: a low breath under it, swelling
    if (!this.ok || this.take('red', 0.7, { fit: 0.4, vary: 0 })) return;
    const t = this.ctx.currentTime;
    this.tone(t, 0.36, 'sine', 55, 49, [[0.05, 0.5], [0.3, 0.6], [0.36, 0.001]]);
    this.noise(t, 0.36, 'lowpass', 200, 900, 0.8, [[0.3, 0.2], [0.36, 0.001]]);
  }
  release() {                                                          // the world comes back: the wet burst, the spatter, and later the weight of him
    if (!this.ok || this.take('release', 0.8, { delay: 0.05 })) return;
    const t = this.ctx.currentTime;
    this.noise(t + 0.05, 0.5, 'lowpass', 1500, 260, 1.2, [[0.02, 0.7], [0.5, 0.001]]);
    this.noise(t + 0.05, 0.25, 'bandpass', 2600, 1400, 2, [[0.01, 0.25], [0.25, 0.001]]);
    for (let k = 0; k < 9; k++) this.noise(t + 0.2 + k * 0.05 + Math.random() * 0.04, 0.02, 'bandpass', 900 + Math.random() * 1600, 800, 2, [[0.002, 0.12], [0.02, 0.001]]);
  }
  // --- the rest of her movement: each has takes of its own; without them, the nearest of the made sounds ------------------
  clash() {                                                            // blade on blade: a parry
    if (!this.ok || this.take('clash', 0.95, { vary: 0.04 })) return;
    const t = this.ctx.currentTime;
    for (const [f, a] of [[2390, 0.12], [3580, 0.09], [5120, 0.06]]) this.tone(t, 0.5, 'triangle', f, f * 0.995, [[0.002, a], [0.5, 0.0005]]);
    this.noise(t, 0.04, 'highpass', 3500, 6000, 0.7, [[0.002, 0.5], [0.04, 0.001]]);
  }
  glint() { if (this.ok && !this.take('glint', 0.5, { vary: 0.03 })) this.tone(this.ctx.currentTime, 0.16, 'sine', 3200, 3900, [[0.01, 0.12], [0.16, 0.001]]); }   // the warning before his cut
  jump() { if (this.ok && !this.take('jump', 0.7)) this.push(1.1); }
  airJump() { if (this.ok && !this.take('airjump', 0.65)) this.push(0.8); }
  land(k = 1) { if (!this.ok || this.take('land', Math.min(1, 0.75 * k))) return; this.thud(0.55 * k); this.step(1.2); }
  dash() { if (!this.ok || this.take('dashgo', 0.7)) return; this.push(1.2); this.whoosh(0.7); }
  rush() { if (!this.ok || this.take('rush', 0.9)) return; this.push(1.3); this.whoosh(1.1); }
  slide(k) {                                                           // the scrape of a slide: a bed that is there only while she slides, louder the faster
    if (!this.ctx) return;
    const taken = this.set === 'fal' && this.takes.slide && this.takes.slide.length;
    if (!this.slideG) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter();
      this.slideG = c.createGain(); this.slideG.gain.value = 0;
      s.buffer = this.noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.6;
      s.connect(f); f.connect(this.slideG); this.slideG.connect(this.out); s.start();
    }
    if (taken && !this.slideT) {
      const c = this.ctx, s = c.createBufferSource();
      this.slideT = c.createGain(); this.slideT.gain.value = 0;
      s.buffer = this.takes.slide[0]; s.loop = true;
      s.connect(this.slideT); this.slideT.connect(this.out); s.start();
    }
    const on = this.muted ? 0 : k;
    this.slideG.gain.setTargetAtTime(taken ? 0 : 0.16 * on, this.ctx.currentTime, 0.05);
    if (this.slideT) this.slideT.gain.setTargetAtTime(taken ? 0.7 * on : 0, this.ctx.currentTime, 0.05);
  }
  step(k = 1, fast = false) {                                          // a foot coming down at a run: the weight, the sole on the grit
    if (!this.ok) return;
    const now = this.ctx.currentTime;
    if (now - (this.stepAt || 0) < 0.085) return;                      // feet that come down faster than that are one blur of sound: let some go
    this.stepAt = now;
    if (fast && this.take('stepfast', 0.36 * k * (0.85 + Math.random() * 0.3), { vary: 0.08 })) return;
    if (this.take('step', 0.42 * k * (0.85 + Math.random() * 0.3), { vary: 0.08 })) return;
    const t = this.ctx.currentTime, p = 0.9 + Math.random() * 0.2;
    this.tone(t, 0.07, 'sine', 105 * p, 52, [[0.004, 0.34 * k], [0.07, 0.001]]);
    this.noise(t, 0.06, 'bandpass', 1500 * p, 600, 1.1, [[0.003, 0.2 * k], [0.06, 0.001]]);
    this.noise(t + 0.012, 0.04, 'highpass', 4200, 5200, 0.7, [[0.004, 0.045 * k], [0.04, 0.001]]);
  }
  push(k = 1) {                                                        // driving off from a stand: the sole biting, cloth snapping, a low shove
    if (!this.ok || this.take('push', 0.5 * k)) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.14, 'bandpass', 500, 1900, 1.2, [[0.03, 0.34 * k], [0.14, 0.001]]);
    this.tone(t, 0.12, 'sine', 90, 44, [[0.006, 0.5 * k], [0.12, 0.001]]);
    this.noise(t + 0.03, 0.1, 'highpass', 3600, 6000, 0.7, [[0.02, 0.07 * k], [0.1, 0.001]]);
  }
  air(k) {                                                             // the air past her at a run: a bed under the footfalls, there only while she moves
    if (!this.ctx) return;
    if (!this.airG) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter();
      this.airG = c.createGain(); this.airG.gain.value = 0;
      s.buffer = this.noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.5;
      s.connect(f); f.connect(this.airG); this.airG.connect(this.out); s.start();
    }
    const taken = this.set === 'fal' && this.takes.air && this.takes.air.length;
    if (taken && !this.airT) {                                         // the recorded bed: one take, going round
      const c = this.ctx, s = c.createBufferSource();
      this.airT = c.createGain(); this.airT.gain.value = 0;
      s.buffer = this.takes.air[0]; s.loop = true;
      s.connect(this.airT); this.airT.connect(this.out); s.start();
    }
    this.airG.gain.setTargetAtTime(taken ? 0 : 0.05 * k * k, this.ctx.currentTime, 0.08);
    if (this.airT) this.airT.gain.setTargetAtTime(taken ? 0.5 * k * k : 0, this.ctx.currentTime, 0.08);
  }
  thud(k = 1) {                                                        // a body, or a head, meeting the floor
    if (!this.ok || this.take('thud', 0.85 * k, { rate: k < 0.8 ? 1.25 : 0.95 })) return;
    const t = this.ctx.currentTime;
    this.tone(t, 0.2, 'sine', 78, 36, [[0.006, 0.8 * k], [0.2, 0.001]]);
    this.noise(t, 0.09, 'lowpass', 500, 180, 0.8, [[0.004, 0.4 * k], [0.09, 0.001]]);
  }
}
