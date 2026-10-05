// Audit experiment (audio): turn the user's "too old timey nintendo cartooney" complaint (RESEARCH "Punchy sound": an audible,
// followable pitch slide reads as "bwow"/"pew") into an automatic lint. For every action in the SFX registry, both sets:
// render offline, track the strongest tonal peak (30 Hz - 3 kHz) frame by frame, and report the longest continuous glide.
// A slide is "followable" here if it moves >= 7 semitones over >= 40 ms while tonal (peak >= 12 dB over its neighbourhood).
const AA = await import('/dev/lab/audio-analysis.js');
Sound.init();
const SX = Sound._kit.SFX, names = ARGS.only ? String(ARGS.only).split(',') : Object.keys(SX);
const prm = { L: 2, k: 0.6, tier: 2, n: 2, power: 1.6, c: 1, p: 1.2, pan: 0 }; // the Lab's own "Compare" arguments
function glides(buf) {
  const A = AA.analyse(buf, { N: 4096, hop: 512 }), binHz = A.sr / A.N, b0 = Math.ceil(30 / binHz), b1 = Math.floor(3000 / binHz), fe = [];
  let emax = 0; for (let f = 0; f < A.frames; f++) { let s = 0; for (let b = 1; b < A.bins; b++) s += A.spec[f * A.bins + b]; fe.push(s); emax = Math.max(emax, s); }
  const track = [];
  for (let f = 0; f < A.frames; f++) {
    if (fe[f] < emax * 1e-3) { track.push(null); continue; } // within 30 dB of the loudest frame
    let pb = b0, pv = 0; for (let b = b0; b <= b1; b++) { const v = A.spec[f * A.bins + b]; if (v > pv) { pv = v; pb = b; } }
    let s = 0, n = 0; const lo = Math.max(1, Math.floor(pb / 2)), hi = Math.min(A.bins - 1, pb * 2); for (let b = lo; b <= hi; b++) if (Math.abs(b - pb) > 2) { s += A.spec[f * A.bins + b]; n++; }
    const ton = 10 * Math.log10(pv / (s / Math.max(1, n) + 1e-20));
    const a = A.spec[f * A.bins + pb - 1] || 0, c = A.spec[f * A.bins + pb + 1] || 0, den = a - 2 * pv + c, off = den ? 0.5 * (a - c) / den : 0; // parabolic peak
    track.push(ton >= 12 ? (pb + off) * binHz : null);
  }
  let best = { st: 0, ms: 0, from: 0, to: 0 }, cur = null; const hopMs = A.hop / A.sr * 1000;
  for (let f = 0; f <= track.length; f++) {
    const v = f < track.length ? track[f] : null;
    if (v && cur && Math.abs(12 * Math.log2(v / cur.last)) < 4) { cur.last = v; cur.n++; cur.lo = Math.min(cur.lo, v); cur.hi = Math.max(cur.hi, v); continue; }
    if (cur && cur.n >= 2) { const st = 12 * Math.log2(cur.hi / cur.lo), ms = cur.n * hopMs; if (st * Math.min(1, ms / 40) > best.st * Math.min(1, best.ms / 40)) best = { st: +st.toFixed(1), ms: Math.round(ms), from: Math.round(cur.first), to: Math.round(cur.last) }; }
    cur = v ? { first: v, last: v, lo: v, hi: v, n: 1 } : null;
  }
  return best;
}
const rows = [];
for (const set of ['classic', 'new']) for (const n of names) {
  const buf = await Sound._render(() => { const c0 = Settings.v.classicSfx; Settings.v.classicSfx = set === 'classic'; try { Sound.say(n, prm); } finally { Settings.v.classicSfx = c0; } }, 2.6);
  const g = glides(buf); rows.push({ set, n, ...g, slide: g.st >= 7 && g.ms >= 40 });
}
const by = (s) => rows.filter((r) => r.set === s);
const flagged = (s) => by(s).filter((r) => r.slide);
return { actions: names.length, classicSlides: flagged('classic').length, newSlides: flagged('new').length,
  classicWorst: flagged('classic').sort((a, b) => b.st - a.st).slice(0, 14).map((r) => `${r.n}: ${r.st} st over ${r.ms} ms (${r.from}->${r.to} Hz)`),
  newFlagged: flagged('new').sort((a, b) => b.st - a.st).slice(0, 14).map((r) => `${r.n}: ${r.st} st over ${r.ms} ms (${r.from}->${r.to} Hz)`),
  shown: ARGS.only ? rows : undefined };
