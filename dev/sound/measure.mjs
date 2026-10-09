// Dev-only (CS-228): render the deep kit's sounds in node and report what can be judged without ears. Not shipped.
//   node dev/sound/measure.mjs                       every sound in every recipe file: a line each
//   node dev/sound/measure.mjs a_swing b_hit --png   those, with spectrograms in dev/shots/deep/ (and WAVs, always)
//   node dev/sound/measure.mjs a_swing --takes 4     the variation between takes
// The numbers: `tones` is the share of what the ear hears (above 150 Hz, A-weighted roughly) in the six strongest peaks: a beep is
// ~100%, noise a few %, a real struck blade 60-90% (rings are tones; a blade that rings is fine, a hit that's only tones isn't).
// `slide`: octaves the strongest tone travels (over 1 with high `tones` is the "poom"/"pew"). `layers`: how many distinct bands carry
// energy at some moment (a rough count of what's going on). `phone`: dB a phone speaker loses (below ~200 Hz gone).
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url), HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..'), OUT = path.join(ROOT, 'dev', 'shots', 'deep');
globalThis.Deep = require('../../js/deepkit.js');
const FILES = { a: 'deep-a.js', b: 'deep-b.js' }, loaded = {};
for (const [k, f] of Object.entries(FILES)) { const p = path.join(ROOT, 'js', f); if (!fs.existsSync(p)) continue; const before = new Set(Object.keys(Deep.DEFS)); require(p); loaded[k] = Object.keys(Deep.DEFS).filter((n) => !before.has(n)); }
const args = process.argv.slice(2), png = args.includes('--png'), ti = args.indexOf('--takes'), takes = ti >= 0 ? +args[ti + 1] : 1;
const want = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--takes');
const list = want.length ? want : Object.values(loaded).flat();
fs.mkdirSync(OUT, { recursive: true });

function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const h = i + k + len / 2, vr = re[h] * cr - im[h] * ci, vi = re[h] * ci + im[h] * cr; re[h] = re[i + k] - vr; im[h] = im[i + k] - vi; re[i + k] += vr; im[i + k] += vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
export function analyse(L, R, sr) {
  const n = L.length, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = (L[i] + R[i]) * 0.5;
  let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
  const Nf = 4096, hop = 512, win = Float32Array.from({ length: Nf }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (Nf - 1))), b0 = Math.ceil(150 * Nf / sr), frames = [];
  for (let o = 0; o + Nf <= n; o += hop) { const re = new Float64Array(Nf), im = new Float64Array(Nf); for (let i = 0; i < Nf; i++) re[i] = x[o + i] * win[i]; fft(re, im);
    const p = new Float64Array(Nf / 2), raw = new Float64Array(Nf / 2); let e = 0, er = 0, cs = 0, lo = 0; for (let b = 1; b < Nf / 2; b++) { const hz = b * sr / Nf, pw = re[b] * re[b] + im[b] * im[b]; raw[b] = pw; er += pw; if (hz < 200) lo += pw; if (b < b0) continue; const wA = hz < 1000 ? hz / 1000 : hz < 5000 ? 1 : 5000 / hz; p[b] = pw * wA * wA; e += p[b]; cs += p[b] * hz; }
    frames.push({ p, raw, e, er, lo, cent: e ? cs / e : 0 }); }
  const maxE = Math.max(...frames.map((f) => f.e)); let tonE = 0, totE = 0, er = 0, lo = 0; const peaks = []; let layers = 0;
  for (const f of frames) { er += f.er; lo += f.lo; if (f.e < maxE * 1e-3) continue; const pkb = []; for (let b = b0 + 2; b < Nf / 2 - 3; b++) if (f.p[b] > f.p[b - 1] && f.p[b] >= f.p[b + 1]) pkb.push(b); pkb.sort((a, b) => f.p[b] - f.p[a]);
    const used = new Set(); let s = 0; for (const b of pkb.slice(0, 6)) for (let d = -2; d <= 2; d++) if (!used.has(b + d)) { used.add(b + d); s += f.p[b + d]; } tonE += s; totE += f.e; peaks.push(pkb[0] * sr / Nf);
    // bands (third-octave-ish, 150 Hz to 16 kHz) holding at least 3% of this frame's energy
    let c = 0; for (let lo2 = 150; lo2 < 16000; lo2 *= 1.41) { let s2 = 0; for (let b = Math.ceil(lo2 * Nf / sr); b < Math.min(Nf / 2, lo2 * 1.41 * Nf / sr); b++) s2 += f.p[b]; if (s2 > f.e * 0.03) c++; } layers = Math.max(layers, c); }
  const slide = peaks.length > 2 ? Math.log2(Math.max(...peaks) / Math.max(150, Math.min(...peaks))) : 0;
  const env = []; const w5 = Math.round(sr * 0.005); for (let i = 0; i < n; i += w5) { let s = 0; for (let j = i; j < Math.min(n, i + w5); j++) s += x[j] * x[j]; env.push(Math.sqrt(s / w5)); }
  const ep = Math.max(...env); let st = 0; while (env[st] < ep * 0.01) st++; let end = env.length - 1; while (end > st && env[end] < ep * 0.003) end--;
  const live = frames.filter((f) => f.e > maxE * 1e-3), cent = live.length ? [live[0].cent, live[live.length - 1].cent] : [0, 0];
  return { peakDb: 20 * Math.log10(pk + 1e-9), tones: totE ? tonE / totE : 0, slide, layers, lengthS: (end - st) * 0.005, centStart: cent[0], centEnd: cent[1], phoneDb: -10 * Math.log10(1 - lo / Math.max(1e-12, er)), frames, sr, Nf, hop };
}
function wav(file, L, R, sr) { const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4); } fs.writeFileSync(file, b); }
async function spectrogram(file, A, label) { // log frequency 40 Hz-18 kHz, 80 dB range, dark to amber; through the harness's browser
  const { renderHTML } = await import(path.join(ROOT, 'dev', 'headless.mjs')); const W = Math.min(1400, Math.max(400, A.frames.length * 2)), H = 360, cols = [];
  let mx = 0; for (const f of A.frames) for (const v of f.raw) mx = Math.max(mx, v);
  for (let c = 0; c < W; c++) { const f = A.frames[Math.floor(c / W * A.frames.length)], col = []; for (let r = 0; r < H; r++) { const hz = 40 * Math.pow(18000 / 40, 1 - r / H), b = Math.round(hz * A.Nf / A.sr); col.push(Math.max(0, Math.min(1, 1 + 10 * Math.log10((f.raw[b] + 1e-20) / mx) / 80))); } cols.push(col); }
  const html = `<body style="margin:0;background:#000;color:#ccc;font:12px monospace"><div style="padding:4px 8px">${label}</div><canvas id=c width=${W} height=${H}></canvas><script>const C=${JSON.stringify(cols.map((c) => c.map((v) => Math.round(v * 99))))},x=c.getContext('2d'),im=x.createImageData(${W},${H});const ramp=v=>{v/=99;const s=[[0,[5,4,7]],[.35,[48,14,60]],[.6,[170,30,40]],[.82,[255,138,58]],[1,[255,240,200]]];for(let i=1;i<s.length;i++)if(v<=s[i][0]){const[a,ca]=s[i-1],[b,cb]=s[i],u=(v-a)/(b-a);return ca.map((c,j)=>c+(cb[j]-c)*u)}return s[4][1]};for(let cc=0;cc<${W};cc++)for(let r=0;r<${H};r++){const k=(r*${W}+cc)*4,[R,G,B]=ramp(C[cc][r]);im.data[k]=R;im.data[k+1]=G;im.data[k+2]=B;im.data[k+3]=255}x.putImageData(im,0,0)</script></body>`;
  await renderHTML(html, file, { w: W, h: H + 24 }); }
const f1 = (v) => v.toFixed(1), pc = (v) => Math.round(v * 100) + '%';
for (const name of list) { if (!Deep.DEFS[name]) { console.log(`${name}: no such sound (have: ${Object.keys(Deep.DEFS).join(', ')})`); continue; }
  const rows = [];
  for (let k = 0; k < takes; k++) { const t0 = performance.now(), c = Deep.render(name, k), ms = performance.now() - t0, A = analyse(c.L, c.R, Deep.SR);
    wav(path.join(OUT, `${name}_${k}.wav`), c.L, c.R, Deep.SR); if (png && k === 0) await spectrogram(path.join(OUT, `${name}.png`), A, `${name} · tones ${pc(A.tones)} · ${f1(A.lengthS)} s`);
    rows.push(`${name.padEnd(16)} take ${k} · tones ${pc(A.tones).padStart(4)} · slide ${f1(A.slide)} oct · layers ${String(A.layers).padStart(2)} · ${f1(A.lengthS)} s · bright ${Math.round(A.centStart)}→${Math.round(A.centEnd)} Hz · phone −${f1(A.phoneDb)} dB · peak ${f1(A.peakDb)} · ${Math.round(ms)} ms to render`); }
  console.log(rows.join('\n')); }
console.log(`(WAVs${png ? ' and spectrograms' : ''} in dev/shots/deep/)`);
