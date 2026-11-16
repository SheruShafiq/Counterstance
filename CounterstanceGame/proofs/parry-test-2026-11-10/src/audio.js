import { G } from './g.js';

// Everything you hear is synthesised here: no samples, no voices.
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
// the parry climbs this scale, one step per blow caught in a row
const PARRY = [76, 79, 81, 84, 86, 88, 91, 93, 96, 98, 100, 103];

const TRACKS = {
  // warm: the dance
  club: {
    bpm: 118, chords: [[53, 57, 60, 64], [55, 59, 62, 65], [57, 60, 64, 67], [52, 55, 59, 62]], bass: [41, 43, 45, 40],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...xx', bassPat: 'x.xx..x.x.xx..x.', arp: 'x..x..x.x..x.x..', pad: 0.05, arpVol: 0.05, bassVol: 0.16, drum: 1, warm: 1,
  },
  // the turned
  fight: {
    bpm: 148, chords: [[50, 53, 57], [50, 53, 57], [46, 50, 53], [48, 52, 55]], bass: [38, 38, 34, 36],
    kick: 'x..x..x.x..x..x.', clap: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xx', bassPat: 'xxxxxxxxxxxxxxxx', arp: '..x..x..x.x..x..', pad: 0.03, arpVol: 0.035, bassVol: 0.17, drum: 1,
  },
  // bosses
  duel: {
    bpm: 160, chords: [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 47, 50]], bass: [36, 32, 34, 31],
    kick: 'x...x..xx...x.x.', clap: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx', bassPat: 'x.xxx.xxx.xxx.xx', arp: 'x.x.x.x.x.x.x.x.', pad: 0.035, arpVol: 0.03, bassVol: 0.17, drum: 1,
  },
  // the town at night
  town: {
    bpm: 66, chords: [[57, 60, 64, 71], [53, 57, 60, 67], [50, 57, 60, 65], [52, 55, 59, 64]], bass: [33, 29, 26, 28],
    kick: '................', clap: '................', hat: '................', bassPat: 'x...............', arp: '....x.....x.....', pad: 0.06, arpVol: 0.03, bassVol: 0.08, drum: 0, slow: 1,
  },
  // the vow
  vow: {
    bpm: 72, chords: [[53, 57, 60, 64], [48, 52, 55, 60], [50, 53, 57, 60], [46, 50, 53, 58]], bass: [41, 36, 38, 34],
    kick: '................', clap: '................', hat: '................', bassPat: 'x...............', arp: 'x.x.x.x.x.x.x.x.', pad: 0.035, arpVol: 0.05, bassVol: 0.07, drum: 0, slow: 1, bell: 1,
  },
  // after
  grief: {
    bpm: 59, chords: [[53, 57, 60, 64], [55, 59, 62, 65], [57, 60, 64, 67], [52, 55, 59, 62]], bass: [41, 43, 45, 40],
    kick: '................', clap: '................', hat: '................', bassPat: 'x...............', arp: 'x.......x.......', pad: 0.055, arpVol: 0.06, bassVol: 0.06, drum: 0, slow: 1, bell: 1,
  },
  chapel: {
    bpm: 54, chords: [[38, 45, 50, 53], [38, 45, 50, 53], [36, 43, 48, 51], [38, 45, 50, 53]], bass: [26, 26, 24, 26],
    kick: 'x.......x.......', clap: '................', hat: '................', bassPat: 'x...............', arp: '................', pad: 0.07, arpVol: 0, bassVol: 0.1, drum: 0.6, slow: 1,
  },
};

export class Audio {
  constructor() { this.ctx = null; this.track = null; this.bpm = 120; this.trackStart = 0; this.step = 0; this.nextT = 0; this.muffle = 0; this.vol = 1; this.musVol = 0; this.trackName = null; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C();
    this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 5; this.comp.attack.value = 0.003; this.comp.release.value = 0.16;
    this.master = c.createGain(); this.master.gain.value = 0.8;
    this.comp.connect(this.master); this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.comp);
    this.mus = c.createGain(); this.mus.gain.value = 0.0;
    this.musLP = c.createBiquadFilter(); this.musLP.type = 'lowpass'; this.musLP.frequency.value = 18000;
    this.mus.connect(this.musLP); this.musLP.connect(this.comp);
    // a second of noise, reused by everything percussive
    const n = c.sampleRate, buf = c.createBuffer(1, n, n), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    // cheap room: a feedback delay for bells and tinks
    this.echo = c.createDelay(0.5); this.echo.delayTime.value = 0.19;
    const fb = c.createGain(); fb.gain.value = 0.32; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    this.echo.connect(lp); lp.connect(fb); fb.connect(this.echo);
    const wet = c.createGain(); wet.gain.value = 0.3; this.echo.connect(wet); wet.connect(this.comp);
  }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }

  // ---- primitives ----
  tone(f0, f1, dur, vol, type = 'sine', t = this.now, dest = this.sfx, attack = 0.002) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(Math.max(1, f0), t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
    return g;
  }
  noise(dur, vol, type = 'bandpass', f0 = 2000, f1 = f0, q = 1, t = this.now, dest = this.sfx, attack = 0.002) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
    return g;
  }

  // ---- sound effects ----
  play(name, o = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    let dest = this.sfx, v = (o.vol === undefined ? 1 : o.vol);
    if (o.at && G.camera) {
      const p = G.camera.position, dx = o.at[0] - p.x, dy = o.at[1] - p.y, dz = o.at[2] - p.z, d = Math.hypot(dx, dy, dz);
      v *= 1 / (1 + (d / 14) * (d / 14));
      if (v < 0.02) return;
      if (c.createStereoPanner && G.cam) {
        const pan = c.createStereoPanner(), r = G.cam.right;
        pan.pan.value = Math.max(-0.8, Math.min(0.8, (dx * r.x + dz * r.z) / (d + 4)));
        pan.connect(this.sfx); dest = pan;
      }
    }
    const T = (f0, f1, d, vol, type, dt = 0, a) => this.tone(f0, f1, d, vol * v, type, t + dt, dest, a);
    const N = (d, vol, type, f0, f1, q, dt = 0, a) => this.noise(d, vol * v, type, f0, f1, q, t + dt, dest, a);
    switch (name) {
      case 'parry': {
        const f = midi(PARRY[Math.min(o.n || 0, PARRY.length - 1)]) * (o.pitch || 1);
        const g1 = T(f, f, 0.42, 0.34, 'sine'); T(f * 2.76, f * 2.76, 0.22, 0.16, 'sine'); T(f * 5.4, f * 5.4, 0.1, 0.09, 'sine');
        T(f * 0.5, f * 0.5, 0.2, 0.12, 'triangle');
        N(0.05, 0.5, 'highpass', 5200, 5200, 0.7); T(110, 46, 0.11, 0.5, 'sine');
        g1.connect(this.echo);
        // the room holds its breath
        const m = this.mus.gain; m.cancelScheduledValues(t); m.setValueAtTime(this.musVol * 0.25, t); m.linearRampToValueAtTime(this.musVol, t + 0.22);
        break;
      }
      case 'catch': { const f = midi(PARRY[Math.min(o.n || 0, PARRY.length - 1)] - 12); const g = T(f, f, 0.5, 0.24, 'sine'); T(f * 2, f * 2, 0.3, 0.1, 'triangle'); T(f * 3, f * 3, 0.16, 0.05, 'sine'); g.connect(this.echo); N(0.03, 0.12, 'highpass', 4000, 4000, 0.7); break; }
      case 'tele': T(1760, 1760, 0.16, 0.1, 'sine'); T(2637, 2637, 0.1, 0.06, 'sine'); break;
      case 'slash': N(0.16, 0.42, 'bandpass', 4200, 700, 1.4); N(0.05, 0.2, 'highpass', 7000, 7000, 0.5); break;
      case 'whiff': N(0.13, 0.2, 'bandpass', 2600, 600, 1.2); break;
      case 'hit': N(0.09, 0.6, 'lowpass', 1800, 300, 0.8); T(150, 48, 0.13, 0.6, 'sine'); N(0.04, 0.25, 'highpass', 3000, 3000, 0.6); break;
      case 'sever': N(0.14, 0.5, 'bandpass', 1500, 500, 1.2); T(420, 70, 0.14, 0.3, 'sawtooth'); T(90, 40, 0.16, 0.5, 'sine'); break;
      case 'head': T(84, 30, 0.42, 0.9, 'sine'); N(0.3, 0.5, 'lowpass', 2400, 200, 0.8); T(1320, 1300, 0.6, 0.12, 'sine').connect(this.echo); T(1980, 1960, 0.4, 0.07, 'sine'); break;
      case 'shot': N(0.3, 1.0, 'lowpass', 5200, 260, 0.6); T(120, 30, 0.26, 1.0, 'sine'); N(0.035, 0.7, 'highpass', 2600, 2600, 0.6); N(0.5, 0.14, 'bandpass', 900, 300, 0.8, 0.05); break;
      case 'pump': N(0.035, 0.34, 'bandpass', 2200, 2200, 3); N(0.04, 0.4, 'bandpass', 1500, 1500, 3, 0.09); break;
      case 'jump': T(280, 520, 0.09, 0.1, 'sine'); N(0.08, 0.1, 'bandpass', 900, 1800, 1); break;
      case 'jump2': T(420, 840, 0.1, 0.13, 'sine'); N(0.14, 0.2, 'bandpass', 1200, 3200, 1.2); break;
      case 'paid': { const f = midi(PARRY[Math.min(o.n || 0, 8)]); T(f / 2, f, 0.12, 0.2, 'triangle'); T(f, f, 0.3, 0.16, 'sine', 0.05).connect(this.echo); N(0.2, 0.34, 'bandpass', 900, 4200, 1.2); T(90, 40, 0.14, 0.5, 'sine'); break; }
      case 'land': T(110, 42, 0.12, 0.5 * (o.hard || 1), 'sine'); N(0.08, 0.22, 'lowpass', 900, 300, 0.7); break;
      case 'step': N(0.03, 0.05, 'lowpass', 700, 400, 0.7); break;
      case 'slide': N(0.5, 0.2, 'bandpass', 1400, 500, 0.8, 0, 0.03); break;
      case 'wall': N(0.05, 0.12, 'bandpass', 1100, 700, 1.4); break;
      case 'hook': T(240, 1500, 0.13, 0.12, 'sawtooth'); N(0.13, 0.2, 'bandpass', 1500, 5200, 2); break;
      case 'hookhit': T(1900, 1700, 0.09, 0.16, 'square'); N(0.03, 0.3, 'highpass', 4000, 4000, 0.7); break;
      case 'dive': T(1500, 260, 0.5, 0.07, 'sine', 0, 0.05); N(0.5, 0.1, 'bandpass', 3000, 700, 1.4, 0, 0.1); break;
      case 'slam': T(95, 26, 0.6, 1.0, 'sine'); N(0.5, 0.75, 'lowpass', 2600, 110, 0.7); N(0.06, 0.4, 'highpass', 3000, 3000, 0.6); break;
      case 'hurt': T(170, 50, 0.3, 0.6, 'sawtooth'); N(0.22, 0.5, 'lowpass', 1300, 200, 0.8); T(60, 30, 0.34, 0.7, 'sine'); break;
      case 'mend': T(660, 660, 0.3, 0.14, 'sine'); T(990, 990, 0.36, 0.12, 'sine', 0.08).connect(this.echo); N(0.1, 0.07, 'highpass', 6000, 6000, 0.5); break;
      case 'charge': N(0.22, 0.3, 'bandpass', 400, 5200, 2, 0, 0.18); T(110, 440, 0.22, 0.16, 'sawtooth', 0, 0.16); break;
      case 'counter': T(70, 24, 0.9, 1.0, 'sine'); N(0.6, 0.6, 'lowpass', 6000, 160, 0.6);
        for (const n of [57, 64, 69, 76]) T(midi(n), midi(n), 0.9, 0.09, 'sawtooth');
        T(midi(88), midi(88), 1.2, 0.1, 'sine').connect(this.echo); break;
      case 'swap': N(0.16, 0.3, 'bandpass', 600, 4200, 1.6); N(0.16, 0.3, 'bandpass', 4200, 600, 1.6, 0.03); T(520, 1040, 0.1, 0.1, 'triangle'); break;
      case 'break': N(0.2, 0.6, 'bandpass', 900, 300, 0.7); for (let i = 0; i < 4; i++) N(0.03, 0.26, 'bandpass', 700 + Math.random() * 1600, 500, 3, 0.03 + Math.random() * 0.2); T(100, 50, 0.1, 0.34, 'sine'); break;
      case 'glass': N(0.14, 0.4, 'highpass', 3600, 3600, 0.7); for (let i = 0; i < 6; i++) T(2600 + Math.random() * 4200, 2400, 0.08 + Math.random() * 0.1, 0.06, 'sine', Math.random() * 0.22); break;
      case 'turn': for (const d of [0, 7, -5]) T(midi(69 + d), midi(57 + d), 1.6, 0.06, 'sine', 0, 0.2); T(55, 28, 1.8, 0.5, 'sine', 0, 0.1); break;
      case 'tick': T(1250, 1250, 0.025, 0.1, 'square'); break;
      case 'type': T(1900 + Math.random() * 500, 1900, 0.012, 0.022, 'square'); break;
      case 'ui': T(880, 880, 0.07, 0.07, 'sine'); T(1320, 1320, 0.1, 0.05, 'sine', 0.05); break;
      case 'big': T(58, 22, 2.2, 1.0, 'sine'); N(1.6, 0.4, 'lowpass', 900, 60, 0.7); T(29, 20, 2.6, 0.7, 'sine'); break;
      case 'heart': T(62, 38, 0.2, 0.5 * (o.amt || 1), 'sine'); T(54, 34, 0.24, 0.4 * (o.amt || 1), 'sine', 0.2); break;
      case 'bolt': T(1100, 260, 0.14, 0.15, 'square'); N(0.08, 0.16, 'bandpass', 3000, 900, 2); break;
      case 'door': T(90, 60, 0.4, 0.3, 'sine'); N(0.4, 0.14, 'lowpass', 500, 200, 0.7); break;
      case 'flat': T(440, 440, 1.6, 0.1, 'sine', 0, 0.01); break;
      case 'white': N(3.5, 0.9, 'lowpass', 200, 9000, 0.5, 0, 2.6); T(40, 110, 3.5, 0.6, 'sine', 0, 2.6); break;
      default: break;
    }
  }

  // ---- music ----
  music(name, vol = 0.5, fade = 0.8) {
    if (!this.ctx) { this.pending = [name, vol]; return; }
    const t = this.now;
    this.musVol = name ? vol : 0;
    this.mus.gain.cancelScheduledValues(t);
    this.mus.gain.setValueAtTime(this.mus.gain.value, t);
    this.mus.gain.linearRampToValueAtTime(this.musVol, t + fade);
    if (name === this.trackName) return;
    this.trackName = name;
    this.track = name ? TRACKS[name] : null;
    if (this.track) { this.bpm = this.track.bpm; this.step = 0; this.nextT = t + 0.06; this.trackStart = this.nextT; }
  }
  // 0 = clear, 1 = heard through a wall
  setMuffle(m, time = 0.4) { if (!this.ctx) return; this.musLP.frequency.cancelScheduledValues(this.now); this.musLP.frequency.setTargetAtTime(18000 * Math.pow(0.012, m), this.now, time / 3); }
  // position in beats since the track began, and seconds until the next beat
  beat() { return this.ctx && this.track ? (this.now - this.trackStart) * this.bpm / 60 : G.time * 2; }
  toBeat() { const b = this.beat(); return (Math.ceil(b + 1e-4) - b) * 60 / this.bpm; }

  update() {
    if (!this.ctx) return;
    if (this.pending && this.ctx.state === 'running') { const p = this.pending; this.pending = null; this.music(p[0], p[1]); }
    const tr = this.track; if (!tr) return;
    const sd = 60 / tr.bpm / 4;
    if (this.nextT < this.now - 0.3) { this.nextT = this.now + 0.05; }      // tab was asleep
    while (this.nextT < this.now + 0.12) { this._tick(tr, this.step, this.nextT, sd); this.step++; this.nextT += sd; }
  }
  _tick(tr, step, t, sd) {
    const s = step % 16, bar = Math.floor(step / 16) % tr.chords.length, ch = tr.chords[bar], M = this.mus;
    if (tr.drum) {
      if (tr.kick[s] === 'x') { this.tone(150, 42, 0.2, 0.6 * tr.drum, 'sine', t, M); this.noise(0.02, 0.1 * tr.drum, 'highpass', 3000, 3000, 0.5, t, M); }
      if (tr.clap[s] === 'x') { this.noise(0.11, 0.24 * tr.drum, 'bandpass', 1700, 1300, 1.2, t, M); this.noise(0.05, 0.14 * tr.drum, 'highpass', 5000, 5000, 0.6, t + 0.012, M); }
      if (tr.hat[s] === 'x') this.noise(s % 4 === 2 ? 0.07 : 0.03, 0.055 * tr.drum, 'highpass', 8200, 8200, 0.6, t, M);
    }
    if (tr.bassPat[s] === 'x') {
      const f = midi(tr.bass[bar]), dur = tr.slow ? sd * 15 : sd * 0.95;
      const g = this.ctx.createGain(), lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = tr.slow ? 240 : 520; g.gain.value = 1; lp.connect(g); g.connect(M);
      this.tone(f, f, dur, tr.bassVol, tr.slow ? 'triangle' : 'sawtooth', t, lp, tr.slow ? 0.3 : 0.004);
      this.tone(f / 2, f / 2, dur, tr.bassVol * 0.8, 'sine', t, M, tr.slow ? 0.3 : 0.004);
    }
    if (s === 0 && tr.pad) {
      const dur = sd * 16.4;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = tr.warm ? 1500 : 900; lp.connect(M);
      for (const n of ch) { const f = midi(n); this.tone(f * 1.003, f * 1.003, dur, tr.pad, 'sawtooth', t, lp, dur * 0.3); this.tone(f * 0.997, f * 0.997, dur, tr.pad, 'triangle', t, lp, dur * 0.3); }
    }
    if (tr.arpVol && tr.arp[s] === 'x') {
      const n = ch[(step * 3 + (step >> 2)) % ch.length] + (tr.bell ? 12 : s % 8 < 4 ? 12 : 24), f = midi(n);
      const g = this.tone(f, f, tr.bell ? 1.4 : 0.22, tr.arpVol, tr.bell ? 'sine' : 'triangle', t, M);
      if (tr.bell) { this.tone(f * 2, f * 2, 0.5, tr.arpVol * 0.3, 'sine', t, M); g.connect(this.echo); }
    }
  }
}
