// (From scratch/vee_moves/jumps/aw.mjs.) node dev/sound/aweight.mjs prints the curve at the octave bands
// A-weighting (IEC 61672 analog prototype, bilinear transform), normalised to 0 dB at 1 kHz; aWeight(L, rate) -> Float64Array
function polyMul(a, b) { const r = new Array(a.length + b.length - 1).fill(0); for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j]; return r; }
export function aCoeffs(rate) {
  const f1 = 20.598997, f2 = 107.65265, f3 = 737.86223, f4 = 12194.217, K = 2 * rate; // bilinear s = K (1 - z^-1) / (1 + z^-1)
  const pole = (f) => { const p = 2 * Math.PI * f; return [K + p, -K + p]; }; // (s + p) -> (K + p) + (p - K) z^-1, times (1 + z^-1) factored later
  let den = [1]; for (const f of [f1, f1, f4, f4, f2, f3]) den = polyMul(den, pole(f));
  let num = [1]; for (let i = 0; i < 4; i++) num = polyMul(num, [K, -K]); for (let i = 0; i < 2; i++) num = polyMul(num, [1, 1]); // s^4 and the two extra (1+z^-1)
  const a0 = den[0]; den = den.map((x) => x / a0); num = num.map((x) => x / a0);
  const H = (f) => { const w = 2 * Math.PI * f / rate; let nr = 0, ni = 0, dr = 0, di = 0; for (let k = 0; k < num.length; k++) { nr += num[k] * Math.cos(w * k); ni -= num[k] * Math.sin(w * k); } for (let k = 0; k < den.length; k++) { dr += den[k] * Math.cos(w * k); di -= den[k] * Math.sin(w * k); } return Math.hypot(nr, ni) / Math.hypot(dr, di); };
  const g = 1 / H(1000); return { b: num.map((x) => x * g), a: den, H: (f) => H(f) * g };
}
export function aWeight(L, rate) { const { b, a } = aCoeffs(rate), y = new Float64Array(L.length), n = b.length;
  for (let i = 0; i < L.length; i++) { let v = 0; for (let k = 0; k < n; k++) { if (i - k < 0) break; v += b[k] * L[i - k]; if (k) v -= a[k] * y[i - k]; } y[i] = v; } return y; }
if (process.argv[1] && process.argv[1].endsWith('aweight.mjs')) { const c = aCoeffs(48000); for (const f of [31.5, 63, 125, 250, 1000, 2000, 4000, 8000, 16000]) console.log(f, (20 * Math.log10(c.H(f))).toFixed(1)); }
