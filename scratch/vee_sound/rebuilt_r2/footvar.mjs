// the fast footfall's takes, round 1 (HEAD's deep-vee.js, saved as _deep-vee_r1.js) against round 2: per take level, centroid, the
// 180-400 Hz share and the spread between takes (mean pairwise log-spectral distance, dB): node scratch/vee_sound/rebuilt_r2/footvar.mjs
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const SR = 48000, N = 4096;
function spec(x) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < Math.min(N, x.length); i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), xr = re[i + k + len / 2] * c - im[i + k + len / 2] * s, xi = re[i + k + len / 2] * s + im[i + k + len / 2] * c; re[i + k + len / 2] = re[i + k] - xr; im[i + k + len / 2] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi; } }
  const P = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) P[i] = re[i] * re[i] + im[i] * im[i]; return P; }
function stats(file, sets) { delete require.cache[require.resolve('../../../js/deepkit.js')]; globalThis.Deep = require('../../../js/deepkit.js'); require(file);
  const rows = []; for (const [o, n] of sets) for (let t = 0; t < n; t++) { const c = Deep.render('vee_rushFoot', t, o, SR), m = c.L.map((v, i) => (v + c.R[i]) / 2), P = spec(m);
    let tot = 0, cen = 0, box = 0; const band = []; for (let i = 1; i < N / 2; i++) { const f = i * SR / N; if (f < 80 || f > 8000) continue; tot += P[i]; cen += P[i] * f; if (f > 180 && f < 400) box += P[i]; }
    for (let b = 0; b < 24; b++) { const f0 = 80 * Math.pow(100, b / 24), f1 = 80 * Math.pow(100, (b + 1) / 24); let e = 0; for (let i = 1; i < N / 2; i++) { const f = i * SR / N; if (f >= f0 && f < f1) e += P[i]; } band.push(10 * Math.log10(e / tot + 1e-12)); }
    rows.push({ cen: cen / tot, box: box / tot, band }); }
  let d = 0, k = 0; for (let a = 0; a < rows.length; a++) for (let b = a + 1; b < rows.length; b++) { let s = 0; for (let i = 0; i < 24; i++) s += (rows[a].band[i] - rows[b].band[i]) ** 2; d += Math.sqrt(s / 24); k++; }
  const cs = rows.map((r) => r.cen), mean = cs.reduce((a, b) => a + b) / cs.length, sd = Math.sqrt(cs.map((c) => (c - mean) ** 2).reduce((a, b) => a + b) / cs.length);
  return `${rows.length} takes: 180-400 Hz share ${(100 * rows.reduce((a, r) => a + r.box, 0) / rows.length).toFixed(1)}%, centroid ${mean.toFixed(0)} Hz sd ${sd.toFixed(0)}, take-to-take spectral distance ${(d / k).toFixed(1)} dB`; }
console.log('round 1:', stats('./_deep-vee_r1.js', [[{}, 8]]));
console.log('round 2:', stats('../../../js/deep-vee.js', [[{ a: 0 }, 8], [{ a: 1 }, 8]]));
