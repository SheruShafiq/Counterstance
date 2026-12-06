// which frequencies make a recipe's take read as a clean tone (measure.mjs's own rule, frame by frame)
import { analyse } from '../../../dev/sound/measure.mjs';
const D = globalThis.Deep, [name, take, oj] = process.argv.slice(2), c = D.render(name, +take, oj ? JSON.parse(oj) : {}, 48000), A = analyse(c.L, c.R, 48000);
const { frames, sr, Nf, hop } = A, maxE = Math.max(...frames.map((f) => f.e)), c0 = Math.ceil(200 * Nf / sr), c1 = Math.floor(10000 * Nf / sr), out = [];
frames.forEach((f, i) => { if (f.e < maxE * 1e-3) return; let tot = 0, qb = c0; for (let b = c0; b <= c1; b++) { tot += f.raw[b]; if (f.raw[b] > f.raw[qb]) qb = b; }
  const lm = qb > c0 + 2 && f.raw[qb] > (f.raw[qb - 3] || 0) * 2 && f.raw[qb] > (f.raw[qb + 3] || 0) * 2; let s5 = 0; for (let d = -8; d <= 8; d++) s5 += f.raw[qb + d] || 0;
  out.push(`${(i * hop / sr * 1000).toFixed(0)}ms:${Math.round(qb * sr / Nf)}Hz ${(s5 / tot * 100).toFixed(0)}%${lm && s5 / tot > 0.4 ? '*' : ''} e${(10 * Math.log10(f.e / maxE)).toFixed(0)}`); });
console.log(name, take, 'clean', (A.clean * 100).toFixed(0) + '%'); console.log(out.join('  '));
