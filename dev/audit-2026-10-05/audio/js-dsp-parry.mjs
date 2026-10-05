// Audit experiment (audio): the parry's dry layers as plain per-sample JS (what an AudioWorklet voice engine would run),
// rendered in Node with no browser, to measure how many candidate renders a fitting loop could do outside OfflineAudioContext.
// Layers mirror Sound.parry (light, tier 0): 8 steel partials (RING_R/A/D, sag 1.5%), the contact noise (bandpass 4.3 kHz),
// the shing (bandpass sweeping 1.5 -> 7.2 kHz), the mass tone (165 -> 58 Hz), 9 spark ticks. No reverb, no master chain.
import { analyse } from '/Users/sheru/Documents/DEV_Personal/Counterstance/dev/lab/audio-analysis.js';
const SR = 44100, SECS = 2.6, N = Math.ceil(SR * SECS);
const RING_R = [1, 1.412, 1.847, 2.36, 3.09, 4.02, 5.31, 6.84], RING_A = [0.30, 0.24, 0.19, 0.15, 0.11, 0.085, 0.06, 0.04], RING_D = [1.75, 1.42, 1.15, 0.92, 0.7, 0.52, 0.36, 0.25];
let seed = 5; const rnd = () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function bp(f, q) { const w = 2 * Math.PI * f / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + a; return [a / a0, 0, -a / a0, -2 * c / a0, (1 - a) / a0]; }
function render(p) {
  const out = new Float32Array(N), L = 1.6, f0 = 2040;
  for (let i = 0; i < 8; i++) { // partials: exp decay to -80 dB over dl, pitch sagging 1.5%
    const dl = RING_D[i] * p.ringLen, A = RING_A[i] * 0.62 * L * p.ringAmp * Math.pow(p.tilt, i), f = f0 * RING_R[i] * (1 + (rnd() - 0.5) * 0.012), k = Math.log(1e-4 / A) / dl, n = Math.min(N, Math.ceil(dl * SR));
    let ph = 0; for (let s = 0; s < n; s++) { const t = s / SR; ph += 2 * Math.PI * f * Math.pow(0.985, t / dl) / SR; out[s] += A * Math.exp(k * t) * Math.min(1, t / 0.0016) * Math.sin(ph); }
  }
  const noiseBand = (t0, a, d, g, fA, fB, q, fT) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0, c = bp(fA, q); const s0 = Math.round(t0 * SR), n = Math.ceil((a + d) * SR);
    for (let s = 0; s < n && s0 + s < N; s++) { const t = s / SR; if (fB && (s & 31) === 0) c = bp(fA * Math.pow(fB / fA, Math.min(1, t / fT)), q);
      const env = t < a ? t / a : Math.exp(Math.log(1e-4) * (t - a) / d), x = rnd() * 2 - 1, y = c[0] * x + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[s0 + s] += g * env * y; } };
  noiseBand(0, 0.0012, 0.055, 0.47 * L * p.contactG, 4300 * p.contactF, 0, 0.85, 0);
  noiseBand(0.004, 0.012, 0.16, 0.17 * L * p.shingG, 1500, 7200, 4.2, 0.13);
  { let ph = 0; const n = Math.ceil(0.152 * SR); for (let s = 0; s < n; s++) { const t = s / SR, f = 165 * Math.pow(58 / 165, Math.min(1, t / 0.11)); ph += 2 * Math.PI * f / SR; out[s] += 0.3 * L * p.massG * (t < 0.002 ? t / 0.002 : Math.exp(Math.log(1e-4 / 0.48) * (t - 0.002) / 0.15)) * Math.sin(ph); } }
  for (let i = 0; i < 9; i++) noiseBand(0.14 + rnd() * 0.71, 0.0005, 0.002 + rnd() * 0.004, 0.012 + rnd() * 0.033, 3500 + rnd() * 5500, 0, 0.7, 0);
  return out;
}
const P0 = { tilt: 1, ringLen: 1, ringAmp: 1, contactG: 1, contactF: 1, shingG: 1, massG: 1 };
const wrap = (x) => ({ sampleRate: SR, numberOfChannels: 1, channels: [x] });
let t0 = performance.now(); for (let k = 0; k < 20; k++) render(P0); const tR = (performance.now() - t0) / 20;
t0 = performance.now(); for (let k = 0; k < 20; k++) analyse(wrap(render(P0))); const tRA = (performance.now() - t0) / 20;
const m = analyse(wrap(render(P0))).m;
console.log(JSON.stringify({ renderMs: +tR.toFixed(2), renderPlusAnalyseMs: +tRA.toFixed(2), rendersPerMinOneCore: Math.round(60000 / tRA), parryDry: { centroidEarlyHz: Math.round(m.centroidEarlyHz), lengthS: +m.lengthS.toFixed(2), peakDb: +m.peakDb.toFixed(1), bands: Object.fromEntries(Object.entries(m.bands).map(([k, v]) => [k, +(v * 100).toFixed(1)])) } }));
