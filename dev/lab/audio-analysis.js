// Dev-only: measure and draw a sound (the Lab's Sound tab, and dev/lab/report.mjs). Not shipped.
// The research's "production rule for SFX spectrograms" (GPT_ACTION_DIRECTION_RESEARCH.md §27), asked of every sound:
// is the onset visible, are the layers apart in frequency, does the low end match the event's size, how long is the tail,
// does the spectrum change over time (bright first, lows last)? Plus what a phone or laptop speaker keeps (CS-112).
// Nothing here listens: it describes. The ear is the user's.

const BANDS = [['sub', 20, 60], ['low', 60, 250], ['low-mid', 250, 1000], ['mid', 1000, 4000], ['high', 4000, 22050]];
const db = (x) => 20 * Math.log10(x + 1e-12);

// an in-place radix-2 FFT (re, im of length n, a power of two)
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}

// mono mix of an AudioBuffer (or { sampleRate, channels: [Float32Array...] })
function mono(buf) {
  const chs = buf.getChannelData ? Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)) : buf.channels;
  const out = new Float32Array(chs[0].length); for (const c of chs) for (let i = 0; i < out.length; i++) out[i] += c[i] / chs.length; return out;
}

// ── The ear's numbers (2026-10-05, CS-194). The first version measured unweighted energy in 5 ms and 46 ms windows: it called
// the approved parry a "soft onset (20 ms)" though its contact rises in ~1 ms, and overstated what a phone loses by 30-90%.
// Loudness here is BS.1770 (the K-weighting every streaming service and console uses: two filters, a shelf that hears the
// presence region as the ear does and a high-pass under 40 Hz), in LUFS; the onset is read at 1 ms. Formulas: pyloudnorm.
function biquad(x, [b0, b1, b2, a0, a1, a2]) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
const shelf = (sr, G, Q, fc) => { const A = Math.pow(10, G / 40), w = 2 * Math.PI * fc / sr, al = Math.sin(w) / (2 * Q), c = Math.cos(w), r = 2 * Math.sqrt(A) * al;
  return [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r), (A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]; };
const highpass = (sr, Q, fc) => { const w = 2 * Math.PI * fc / sr, al = Math.sin(w) / (2 * Q), c = Math.cos(w); return [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al]; };
const kWeight = (x, sr) => biquad(biquad(x, shelf(sr, 3.99984385397, 0.7071752369554193, 1681.9744509555319)), highpass(sr, 0.5003270373253953, 38.13547087613982));
// a phone speaker, crudely: nothing much under ~200 Hz (a 4th-order high-pass). A model, not a measurement of an iPhone.
const phone = (x, sr) => biquad(biquad(x, highpass(sr, 0.7071, 200)), highpass(sr, 0.7071, 200));
// the loudest 400 ms window (momentary loudness, LUFS) of a signal given per channel
function lufsMax(chs, sr) { const w = Math.round(0.4 * sr), hop = Math.round(0.1 * sr), L = chs[0].length; let best = -Infinity;
  for (let a = 0; a + w <= Math.max(L, w); a += hop) { let s = 0; for (const c of chs) { let q = 0; for (let i = a; i < Math.min(L, a + w); i++) q += c[i] * c[i]; s += q / w; } best = Math.max(best, -0.691 + 10 * Math.log10(s + 1e-12)); }
  return best; }
export function ear(buf) {
  const sr = buf.sampleRate, chs = buf.getChannelData ? Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)) : buf.channels, x = mono(buf);
  const lufs = lufsMax(chs.map((c) => kWeight(c, sr)), sr), lufsPhone = lufsMax(chs.map((c) => kWeight(phone(c, sr), sr)), sr);
  // the start at 1 ms: a hit is a click (how fast it rises, how loud it is against the whole) and what follows (how long until the
  // loudest). The approved parry: a click that rises in ~2 ms, 15 dB under its loudest, then the ring swells for ~90 ms.
  const w1 = Math.max(1, Math.round(sr * 0.001)), e = []; for (let a = 0; a < x.length; a += w1) { let s = 0; for (let i = a; i < Math.min(x.length, a + w1); i++) s += x[i] * x[i]; e.push(10 * Math.log10(s / w1 + 1e-12)); }
  const pkDb = Math.max(...e), lo = Math.max(0, e.findIndex((v) => v > pkDb - 40)), early = e.slice(lo, lo + 6), clickDb = Math.max(...early);
  let hi = lo; while (hi < lo + 6 && e[hi] < clickDb - 3) hi++;
  const loudestMs = e.indexOf(pkDb) - lo;
  // the brightness of the first 20 ms (where a hit's punch lives), 256-point FFT
  const N = 256, re = new Float64Array(N), im = new Float64Array(N), o = lo * w1; let cs = 0, ps = 0;
  for (let k = 0; k < 4; k++) { for (let i = 0; i < N; i++) { re[i] = (x[o + k * 128 + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1))); im[i] = 0; } fft(re, im);
    for (let b = 1; b < N / 2; b++) { const p = re[b] * re[b] + im[b] * im[b]; ps += p; cs += p * b * sr / N; } }
  return { lufs, lufsPhone, phoneLossLU: lufs - lufsPhone, clickRiseMs: hi - lo + 1, clickUnderDb: pkDb - clickDb, loudestAfterMs: loudestMs, onsetAtMs: lo, centroid20msHz: ps ? cs / ps : 0 };
}

export function analyse(buf, { N = 2048, hop = 256 } = {}) {
  const sr = buf.sampleRate, x = mono(buf), L = x.length;
  // levels and the envelope (5 ms RMS windows)
  let peak = 0; for (let i = 0; i < L; i++) peak = Math.max(peak, Math.abs(x[i]));
  const w5 = Math.round(sr * 0.005), env = new Float32Array(Math.ceil(L / w5));
  for (let k = 0; k < env.length; k++) { let s = 0; const a = k * w5, b = Math.min(L, a + w5); for (let i = a; i < b; i++) s += x[i] * x[i]; env[k] = Math.sqrt(s / Math.max(1, b - a)); }
  let envPk = 0, envPkAt = 0; for (let k = 0; k < env.length; k++) if (env[k] > envPk) { envPk = env[k]; envPkAt = k; }
  const thr = (dbRel) => envPk * Math.pow(10, dbRel / 20);
  let start = 0; while (start < env.length && env[start] < thr(-40)) start++;
  let rise = start; while (rise < env.length && env[rise] < thr(-10)) rise++; // the attack: onset to within 10 dB of the peak (a ring that builds after a sharp click still reads as sharp)
  let end = env.length - 1; while (end > start && env[end] < thr(-50)) end--;
  let loud = 0, loudN = 0; for (let k = start; k <= end; k++) { loud += env[k] * env[k]; loudN++; }
  // the loudest 400 ms (a stand-in for short-term loudness)
  const w400 = Math.round(0.4 / 0.005); let best = 0, run = 0;
  for (let k = 0; k < env.length; k++) { run += env[k] * env[k]; if (k >= w400) run -= env[k - w400] * env[k - w400]; best = Math.max(best, run); }
  // the spectrogram
  const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const frames = Math.max(1, Math.floor((L - N) / hop) + 1), bins = N / 2, spec = new Float32Array(frames * bins);
  const re = new Float64Array(N), im = new Float64Array(N), band = new Float64Array(BANDS.length), cent = new Float32Array(frames);
  const binHz = sr / N; let total = 0, above90 = 0, above200 = 0;
  for (let f = 0; f < frames; f++) {
    const o = f * hop; for (let i = 0; i < N; i++) { re[i] = (x[o + i] || 0) * win[i]; im[i] = 0; } fft(re, im);
    let cs = 0, ps = 0;
    for (let b = 1; b < bins; b++) { const p = re[b] * re[b] + im[b] * im[b], hz = b * binHz; spec[f * bins + b] = p; ps += p; cs += p * hz; total += p;
      if (hz >= 90) above90 += p; if (hz >= 200) above200 += p; for (let j = 0; j < BANDS.length; j++) if (hz >= BANDS[j][1] && hz < BANDS[j][2]) { band[j] += p; break; } }
    cent[f] = ps > 0 ? cs / ps : 0;
  }
  // brightness early vs late (the first 60 ms after the onset, the last third of the sound)
  const fAt = (sec) => Math.max(0, Math.min(frames - 1, Math.round((sec * sr) / hop)));
  const onsetS = start * 0.005, endS = end * 0.005;
  const avg = (a, b) => { let s = 0, n = 0; for (let f = fAt(a); f <= fAt(b); f++) { s += cent[f]; n++; } return n ? s / n : 0; };
  const early = avg(onsetS, onsetS + 0.06), late = avg(onsetS + (endS - onsetS) * 0.66, endS);
  // how long the lows and the highs last after the peak (lows should outlast highs on a big hit)
  const bandLife = (lo, hi) => { const b0 = Math.floor(lo / binHz), b1 = Math.min(bins - 1, Math.ceil(hi / binHz)); const e = []; let pk = 0;
    for (let f = 0; f < frames; f++) { let s = 0; for (let b = b0; b <= b1; b++) s += spec[f * bins + b]; e.push(s); pk = Math.max(pk, s); }
    let last = 0; for (let f = 0; f < frames; f++) if (e[f] > pk * 1e-4) last = f; return (last * hop) / sr - onsetS; };
  const m = {
    sampleRate: sr, seconds: L / sr, peakDb: db(peak), rmsDb: db(Math.sqrt(loud / Math.max(1, loudN))), loudest400Db: db(Math.sqrt(best / w400)),
    onsetMs: onsetS * 1000, attackMs: (rise - start) * 5, peakAtMs: (envPkAt - start) * 5, lengthS: endS - onsetS,
    bands: Object.fromEntries(BANDS.map(([n], j) => [n, total ? band[j] / total : 0])),
    centroidEarlyHz: early, centroidLateHz: late, lowsLastS: bandLife(20, 250), highsLastS: bandLife(4000, 20000),
    laptopLossDb: total ? -db(Math.sqrt(above90 / total)) : 0, phoneLossDb: total ? -db(Math.sqrt(above200 / total)) : 0,
    ...ear(buf),
  };
  return { m, spec, frames, bins, hop, N, sr, env, peak };
}

// the checklist, in plain words
export function describe(m) {
  const pct = (v) => Math.round(v * 100) + '%', L = [];
  L.push(`${m.peakDb.toFixed(1)} dB peak · ${m.rmsDb.toFixed(1)} dB average · loudest 400 ms ${m.loudest400Db.toFixed(1)} dB`);
  L.push(`loudness ${m.lufs.toFixed(1)} LUFS (the loudest 400 ms, K-weighted: how loud it sounds) · on a phone ${m.lufsPhone.toFixed(1)} LUFS (${m.phoneLossLU.toFixed(1)} LU quieter${m.phoneLossLU > 6 ? ': mostly bass, it shrinks on a phone' : ''})`);
  L.push(`length ${m.lengthS.toFixed(2)} s (to 50 dB down) · the start (1 ms steps): ${m.clickRiseMs <= 3 ? (m.clickUnderDb <= 6 ? `a sharp hit, full level in ${m.clickRiseMs} ms` : `a sharp click (${m.clickRiseMs} ms) ${m.clickUnderDb.toFixed(0)} dB under its loudest, then it builds for ${m.loudestAfterMs} ms`) : `no sharp start: it swells in over ${m.loudestAfterMs} ms`} · the first 20 ms are ${Math.round(m.centroid20msHz)} Hz bright`);
  L.push(`energy: sub ${pct(m.bands.sub)} · low ${pct(m.bands.low)} · low-mid ${pct(m.bands['low-mid'])} · mid ${pct(m.bands.mid)} · high ${pct(m.bands.high)}`);
  L.push(`brightness ${Math.round(m.centroidEarlyHz)} Hz at the start → ${Math.round(m.centroidLateHz)} Hz at the end ${m.centroidLateHz < m.centroidEarlyHz * 0.7 ? '(darkens: highs die first)' : m.centroidLateHz > m.centroidEarlyHz * 1.3 ? '(brightens)' : '(stays the same)'}`);
  L.push(`lows last ${m.lowsLastS.toFixed(2)} s, highs ${m.highsLastS.toFixed(2)} s ${m.lowsLastS > m.highsLastS ? '(lows outlast highs)' : '(highs outlast lows)'}`);
  L.push(`a laptop speaker loses ~${m.laptopLossDb.toFixed(1)} dB of its energy (unweighted: the loudness line above is what the ear hears)`);
  return L.join('\n');
}

// draw: the envelope strip on top, then the spectrogram (log frequency, 30 Hz to 18 kHz), dark to amber
const ramp = (v) => { // 0..1 → black, deep violet, red, amber, near-white
  const st = [[0, [5, 4, 7]], [0.35, [48, 14, 60]], [0.6, [170, 30, 40]], [0.82, [255, 138, 58]], [1, [255, 240, 200]]];
  for (let i = 1; i < st.length; i++) if (v <= st[i][0]) { const [a, ca] = st[i - 1], [b, cb] = st[i], u = (v - a) / (b - a); return ca.map((c, j) => Math.round(c + (cb[j] - c) * u)); }
  return st[st.length - 1][1];
};
export function draw(canvas, A, { label = '', range = 80, secs = null } = {}) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, top = 34, Hs = H - top - 14;
  g.fillStyle = '#050407'; g.fillRect(0, 0, W, H);
  const dur = secs || A.m.seconds, fToX = (f) => ((f * A.hop) / A.sr / dur) * W;
  // envelope (dB, -60..0 relative to the peak)
  g.strokeStyle = '#ffd27a'; g.beginPath();
  for (let k = 0; k < A.env.length; k++) { const x = (k * 0.005 / dur) * W, v = Math.max(0, 1 + db(A.env[k] / (A.peak + 1e-9)) / 60), y = top - 2 - v * (top - 6); k ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  let mx = 0; for (let i = 0; i < A.spec.length; i++) mx = Math.max(mx, A.spec[i]);
  const img = g.createImageData(W, Hs), lo = Math.log(30), hi = Math.log(18000), binHz = A.sr / A.N;
  for (let px = 0; px < W; px++) {
    const f = Math.min(A.frames - 1, Math.floor((px / W) * dur * A.sr / A.hop)); if ((f * A.hop) / A.sr > A.m.seconds) continue;
    for (let py = 0; py < Hs; py++) {
      const hz = Math.exp(hi - (py / Hs) * (hi - lo)), b = Math.min(A.bins - 1, Math.max(1, Math.round(hz / binHz)));
      const v = Math.max(0, 1 + (10 * Math.log10(A.spec[f * A.bins + b] / mx + 1e-14)) / range), c = ramp(v), o = (py * W + px) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, top);
  g.font = '10px Consolas, monospace'; g.fillStyle = 'rgba(232,224,216,0.7)';
  for (const hz of [50, 100, 250, 1000, 4000, 10000]) { const y = top + ((hi - Math.log(hz)) / (hi - lo)) * Hs; g.fillRect(0, y, 4, 1); g.fillText(hz >= 1000 ? hz / 1000 + 'k' : String(hz), 6, y + 3); }
  for (let s = 0; s <= dur; s += dur > 4 ? 1 : dur > 1.5 ? 0.5 : 0.1) { const x = (s / dur) * W; g.fillRect(x, H - 12, 1, 4); g.fillText(s.toFixed(1), x + 2, H - 2); }
  g.fillStyle = '#e8e0d8'; g.fillText(label, 6, 11);
}
