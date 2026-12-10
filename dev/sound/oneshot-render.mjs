// One-shot sounds alone, rendered offline through the game's own graph and master (Sound._renderTimeline) on a fresh page on the RTX 4090,
// WAV (+ MP3) each; measure with dev/sound/dash-metrics.py --oneshot. (2026-12-10)
//   node dev/sound/oneshot-render.mjs --out dir [--base dir] [--seed n] [--raw] name=expr [name=expr ...]
//   e.g. node dev/sound/oneshot-render.mjs --out scratch/x kick_walk="Sound.driveKick(0.45)" kick_dash="Sound.driveKick(1)"
// --base dir: any js/<f>.js under dir replaces the tree's (a before). --seed: Math.random seeded (default: unseeded, as a session plays).
// --raw: also a _raw.wav without the master's compressor and limiter.
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

if (SOFTWARE) throw Error('the real GPU only');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; };
const OUT = path.resolve(ROOT, opt('--out', 'scratch/oneshot')), BASE = opt('--base', null), SEED = opt('--seed', null), RAW = argv.includes('--raw');
const CALLS = argv.filter((a, i) => /^[\w.-]+=/.test(a) && !(i && /^--(out|base|seed)$/.test(argv[i - 1]))).map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]);
fs.mkdirSync(OUT, { recursive: true });
const wav = (file, L, R, rate) => {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
  fs.writeFileSync(file, b);
  if (!/_raw\.wav$/.test(file)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-codec:a', 'libmp3lame', '-b:a', '192k', file.replace(/\.wav$/, '.mp3')]);
};
const run = await open({ path: '/#playground/1', w: 640, h: 360, gpu: true, wait: false });
try {
  const page = run.page;
  if (BASE) {
    const mine = (u) => { const p = path.resolve(ROOT, BASE, new URL(u).pathname.slice(1)); return /\.js$/.test(p) && fs.existsSync(p) ? p : null; };
    await page.context().route((u) => !!mine(u), (r) => r.fulfill({ body: fs.readFileSync(mine(r.request().url())), contentType: 'text/javascript', headers: { 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cache-Control': 'no-store' } }));
    await page.reload();
  }
  await page.waitForFunction(() => typeof Sound !== 'undefined' && Sound._renderTimeline && typeof Menu !== 'undefined' && Menu.ready, null, { timeout: 120000 });
  for (const [name, expr] of CALLS) for (const raw of RAW ? [false, true] : [false]) {
    const r = await page.evaluate(async ({ expr, seed, raw }) => {
      Settings.set('bakeSfx', false);
      if (seed != null) { let s = +seed; Math.random = () => (s = (s * 48271) % 2147483647) / 2147483647; }
      const o = await Sound._renderTimeline([[0.25, () => (0, eval)(expr)]], 1.2, { raw }), b = o.buf;
      return { rate: b.sampleRate, L: Array.from(b.getChannelData(0)), R: Array.from(b.getChannelData(1)), made: o.made, threw: o.threw, peak: o.peak };
    }, { expr, seed: SEED, raw });
    wav(path.join(OUT, name + (raw ? '_raw' : '') + '.wav'), r.L, r.R, r.rate);
    console.log(`${name}${raw ? ' raw' : ''}: ${expr} made ${r.made} threw ${r.threw} peak ${r.peak} dBFS`);
  }
} finally { await run.close(); }
