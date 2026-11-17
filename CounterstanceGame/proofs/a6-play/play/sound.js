// Proof A6: the exchange's sounds, made in the browser (no files). A first draft, layered: every sound is two to four parts
// (air, body, steel, low end) so a cut is not one beep. M mutes. Sound starts at the first key or click (browsers ask for that).
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.held = []; }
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
    if (!this.ok) return;
    const t = this.ctx.currentTime, p = 0.9 + Math.random() * 0.25;
    this.noise(t, 0.2, 'bandpass', 500 * p, 3600 * p, 1.4, [[0.05, 0.5 * k], [0.2, 0.001]]);
    this.noise(t + 0.02, 0.14, 'highpass', 5200, 7800, 0.7, [[0.04, 0.16 * k], [0.14, 0.001]]);
  }
  hit(k = 1) {                                                         // a cut landing: a low knock, a crack, cloth and flesh, a short ring of steel
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.tone(t, 0.16, 'sine', 120, 42, [[0.004, 0.9 * k], [0.16, 0.001]]);
    this.noise(t, 0.05, 'highpass', 1800, 2600, 0.7, [[0.002, 0.7 * k], [0.05, 0.001]]);
    this.noise(t + 0.005, 0.12, 'lowpass', 1100, 420, 0.9, [[0.006, 0.6 * k], [0.12, 0.001]]);
    for (const [f, a] of [[2140, 0.07], [3310, 0.05], [4730, 0.03]]) this.tone(t, 0.4, 'sine', f, f * 0.995, [[0.003, a * k], [0.4, 0.0005]], Math.random() * 20 - 10);
  }
  skid(k = 1) { if (this.ok) this.noise(this.ctx.currentTime, 0.3, 'bandpass', 1300, 500, 0.8, [[0.02, 0.22 * k], [0.3, 0.001]]); }
  clang() {                                                            // his sword hitting the floor
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    for (const [f, a] of [[1730, 0.09], [2870, 0.07], [4410, 0.05], [6120, 0.03]]) this.tone(t, 0.7, 'triangle', f, f * 0.99, [[0.002, a], [0.7, 0.0005]], Math.random() * 30 - 15);
    this.noise(t, 0.04, 'highpass', 3000, 5000, 0.7, [[0.002, 0.3], [0.04, 0.001]]);
  }
  coil() {                                                             // she gathers: a low tone climbing and the air drawing in, cut dead at the strike
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.held.push(this.tone(t, 0.6, 'sawtooth', 62, 124, [[0.3, 0.10], [0.6, 0.16]]));
    this.held.push(this.noise(t, 0.6, 'bandpass', 300, 2400, 2.5, [[0.35, 0.10], [0.6, 0.30]]));
  }
  strike() {                                                           // the cut nobody sees: everything stops, one high clean note of steel over a falling low end
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    for (const g of this.held) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); }
    this.held = [];
    this.noise(t, 0.03, 'highpass', 4000, 9000, 0.7, [[0.001, 0.8], [0.03, 0.001]]);
    for (const [f, a] of [[3120, 0.12], [4400, 0.09], [6230, 0.06], [8810, 0.03]]) this.tone(t, 1.3, 'sine', f, f * 0.998, [[0.002, a], [1.3, 0.0003]], Math.random() * 12 - 6);
    this.tone(t, 0.7, 'sine', 170, 28, [[0.004, 0.9], [0.7, 0.001]]);
  }
  tick(k) {                                                            // a graphic frame turning over: a dry click, its pitch by the frame
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.022, 'bandpass', 1500 + 900 * (k % 3), 1500 + 900 * (k % 3), 3, [[0.001, 0.5], [0.022, 0.001]]);
    this.tone(t, 0.05, 'sine', 90 + 30 * (k % 2), 50, [[0.002, 0.5], [0.05, 0.001]]);
  }
  red() {                                                              // the red hold: a low breath under it, swelling
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.tone(t, 0.36, 'sine', 55, 49, [[0.05, 0.5], [0.3, 0.6], [0.36, 0.001]]);
    this.noise(t, 0.36, 'lowpass', 200, 900, 0.8, [[0.3, 0.2], [0.36, 0.001]]);
  }
  release() {                                                          // the world comes back: the wet burst, the spatter, and later the weight of him
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.noise(t + 0.05, 0.5, 'lowpass', 1500, 260, 1.2, [[0.02, 0.7], [0.5, 0.001]]);
    this.noise(t + 0.05, 0.25, 'bandpass', 2600, 1400, 2, [[0.01, 0.25], [0.25, 0.001]]);
    for (let k = 0; k < 9; k++) this.noise(t + 0.2 + k * 0.05 + Math.random() * 0.04, 0.02, 'bandpass', 900 + Math.random() * 1600, 800, 2, [[0.002, 0.12], [0.02, 0.001]]);
  }
  step(k = 1) {                                                        // a foot coming down at a run: the weight, the sole on the grit
    if (!this.ok) return;
    const t = this.ctx.currentTime, p = 0.9 + Math.random() * 0.2;
    this.tone(t, 0.07, 'sine', 105 * p, 52, [[0.004, 0.34 * k], [0.07, 0.001]]);
    this.noise(t, 0.06, 'bandpass', 1500 * p, 600, 1.1, [[0.003, 0.2 * k], [0.06, 0.001]]);
    this.noise(t + 0.012, 0.04, 'highpass', 4200, 5200, 0.7, [[0.004, 0.045 * k], [0.04, 0.001]]);
  }
  push(k = 1) {                                                        // driving off from a stand: the sole biting, cloth snapping, a low shove
    if (!this.ok) return;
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
    this.airG.gain.setTargetAtTime(0.05 * k * k, this.ctx.currentTime, 0.08);
  }
  thud(k = 1) {                                                        // a body, or a head, meeting the floor
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.tone(t, 0.2, 'sine', 78, 36, [[0.006, 0.8 * k], [0.2, 0.001]]);
    this.noise(t, 0.09, 'lowpass', 500, 180, 0.8, [[0.004, 0.4 * k], [0.09, 0.001]]);
  }
}
