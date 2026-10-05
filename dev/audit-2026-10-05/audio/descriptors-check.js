// Audit experiment (audio): does the Lab's checklist describe what an ear would? Compare its unweighted numbers with
// perceptual ones: the onset of the part above 2 kHz (where a "snap" lives) at 1 ms resolution, and K-weighted loudness
// (ITU BS.1770 momentary max, 400 ms) full range and through a crude phone model (high-pass 200 Hz, 4th order).
const AA = await import('/dev/lab/audio-analysis.js');
Sound.init();
const sounds = {
  parry: () => Sound.parry({}),
  parryHeavy: () => Sound.parryHeavy({}),
  hitClassicP2: () => Sound.slashHit({ power: 2 }),
  hitNewP2: () => { Settings.v.classicSfx = false; try { Sound.say('hit', { power: 2 }); } finally { Settings.v.classicSfx = true; } },
  hitNewP1: () => { Settings.v.classicSfx = false; try { Sound.say('hit', { power: 1 }); } finally { Settings.v.classicSfx = true; } },
  groundSlam: () => Sound.groundSlam(1),
  elimCut: () => Sound.elimCut(0, { n: 1 }),
  elimSlam: () => Sound.elimSlam(3),
  step: () => Sound.step(0, 0.5),
};
async function filt(buf, chain) { // run a buffer through biquads offline
  const c = new OfflineAudioContext(buf.numberOfChannels, buf.length, buf.sampleRate), s = c.createBufferSource(); s.buffer = buf; let n = s;
  for (const [type, f, q, g] of chain) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (g != null) b.gain.value = g; n.connect(b); n = b; }
  n.connect(c.destination); s.start(); return c.startRendering();
}
const K_W = [['highshelf', 1681.97, null, 4], ['highpass', 38.13, 0.5003]];
const PHONE = [['highpass', 200, 0.707], ['highpass', 200, 0.707]];
function momentaryMax(buf) { // LUFS, 400 ms windows, 10 ms steps, channels summed
  const sr = buf.sampleRate, W = Math.round(0.4 * sr), H = Math.round(0.01 * sr), ch = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i)); let best = 0;
  const sq = new Float64Array(buf.length + 1); for (let i = 0; i < buf.length; i++) { let s = 0; for (const d of ch) s += d[i] * d[i]; sq[i + 1] = sq[i] + s; }
  for (let a = 0; a + W <= buf.length; a += H) best = Math.max(best, (sq[a + W] - sq[a]) / W); return -0.691 + 10 * Math.log10(best + 1e-12);
}
function onset1ms(buf) { // ms from the first sample over -40 dB of the peak to within 3 dB of the peak (1 ms RMS windows) of a mono mix
  const sr = buf.sampleRate, d0 = buf.getChannelData(0), d1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : d0, w = Math.round(sr * 0.001), n = Math.floor(d0.length / w), e = new Float64Array(n);
  for (let k = 0; k < n; k++) { let s = 0; for (let i = k * w; i < (k + 1) * w; i++) { const v = (d0[i] + d1[i]) / 2; s += v * v; } e[k] = Math.sqrt(s / w); }
  let pk = 0, pkAt = 0; for (let k = 0; k < n; k++) if (e[k] > pk) { pk = e[k]; pkAt = k; }
  let st = 0; while (st < n && e[st] < pk * 0.01) st++; let r = st; while (r < n && e[r] < pk * 0.708) r++; return { riseMs: r - st, peakAtMs: pkAt - st };
}
const out = {};
for (const [name, fn] of Object.entries(sounds)) {
  const buf = await Sound._render(fn, 2.6), m = AA.analyse(buf).m;
  const hi = await filt(buf, [['highpass', 2000, 0.707], ['highpass', 2000, 0.707]]), kw = await filt(buf, K_W), kwPhone = await filt(await filt(buf, PHONE), K_W);
  const oHi = onset1ms(hi), oAll = onset1ms(buf);
  out[name] = { lab_attackMs: m.attackMs, lab_label: m.attackMs <= 10 ? 'sharp' : m.attackMs <= 40 ? 'soft' : 'swell', rise1ms_broadband: oAll.riseMs, rise1ms_above2k: oHi.riseMs, lab_loudest400dB: +m.loudest400Db.toFixed(1), LUFS_momMax: +momentaryMax(kw).toFixed(1), LUFS_phone: +momentaryMax(kwPhone).toFixed(1), phoneLossLU: +(momentaryMax(kw) - momentaryMax(kwPhone)).toFixed(1), lab_phoneLossDb: +m.phoneLossDb.toFixed(1), sub_low_pct: Math.round((m.bands.sub + m.bands.low) * 100) };
}
return out;
