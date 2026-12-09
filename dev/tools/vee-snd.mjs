// A vee-capture take's sound as a WAV: every Sound.* call the take logged, replayed at its frame's time through the game's own graph rendered
// offline (Sound._renderTimeline), plus its level per frame (RMS and peak, dBFS) as JSON. One fresh page per take (the beds keep their nodes).
//   node dev/tools/vee-snd.mjs <capture dir> <take,take,...> [--out dir] [--lead 0.1] [--tail 1.5]
//   --release: only the calls on the take-off frame (the first 'cjump:@release' or 'jump:@launch' cue), its one-shots without the beds
// Output: <out>/<take>.wav, <take>.level.json (default <capture dir>/snd). Its own files are served as the capture's were only if you pass
// MINEDIR=<dir> (any js/<f>.js there replaces the tree's: the take's audio.js), else the working tree's.
import { open, ROOT } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; }, pos = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const DIR = path.resolve(ROOT, pos[0]), TAKES = pos[1].split(','), OUT = path.resolve(ROOT, opt('--out', path.join(pos[0], 'snd'))), LEAD = +opt('--lead', 0.1), TAIL = +opt('--tail', 1.5);
fs.mkdirSync(OUT, { recursive: true });
const wav = (L, R, rate) => { const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); } return b; };
for (const take of TAKES) {
  const frames = JSON.parse(fs.readFileSync(path.join(DIR, 'log', take + '.json'), 'utf8')).frames, rel = argv.includes('--release') ? frames.findIndex((s) => (s.cue || []).some((c) => c === 'cjump:@release' || c === 'jump:@launch')) : -1, calls = frames.map((s, f) => [f, rel < 0 ? s.snd || [] : f === rel ? s.snd || [] : []]);
  const run = await open({ path: '/#playground/1', w: 640, h: 360, gpu: true, wait: true, seed: 77 });
  try {
    if (process.env.MINEDIR) { await run.page.route((u) => fs.existsSync(path.resolve(ROOT, process.env.MINEDIR, new URL(u).pathname.slice(1))) && /\.js$/.test(new URL(u).pathname), (r) => r.fulfill({ body: fs.readFileSync(path.resolve(ROOT, process.env.MINEDIR, new URL(r.request().url()).pathname.slice(1))), contentType: 'text/javascript' })); await run.page.reload(); }
    await run.page.waitForFunction(() => typeof Sound !== 'undefined' && Sound._renderTimeline && typeof Menu !== 'undefined' && Menu.ready, null, { timeout: 120000 });
    const r = await run.page.evaluate(async ({ calls, LEAD, TAIL }) => {
      const ev = []; for (const [f, L] of calls) for (const [k, a] of L) if (typeof Sound[k] === 'function') ev.push([LEAD + f / 60, () => Sound[k](...a)]);
      const secs = LEAD + calls.length / 60 + TAIL, o = await Sound._renderTimeline(ev, secs), b = o.buf, L = b.getChannelData(0), R = b.getChannelData(1), hop = b.sampleRate / 60, lv = [];
      for (let i = 0; i * hop < L.length; i++) { let s = 0, p = 0; const a = Math.floor(i * hop), e = Math.min(L.length, Math.floor((i + 1) * hop)); for (let j = a; j < e; j++) { const v = Math.max(Math.abs(L[j]), Math.abs(R[j])); s += (L[j] * L[j] + R[j] * R[j]) / 2; if (v > p) p = v; } lv.push([+(10 * Math.log10(s / Math.max(1, e - a) + 1e-12)).toFixed(1), +(20 * Math.log10(p + 1e-9)).toFixed(1)]); }
      return { rate: b.sampleRate, L: Array.from(L), R: Array.from(R), lv, made: o.made, threw: o.threw, peak: o.peak };
    }, { calls, LEAD, TAIL });
    fs.writeFileSync(path.join(OUT, take + '.wav'), wav(r.L, r.R, r.rate));
    fs.writeFileSync(path.join(OUT, take + '.level.json'), JSON.stringify({ take, lead: LEAD, fps: 60, note: 'per 1/60 s: [RMS dBFS, peak dBFS]; frame f of the take at index f + lead*60', level: r.lv }));
    console.log(take, 'calls', r.made, 'threw', r.threw, 'peak', r.peak, 'dBFS');
  } finally { await run.close(); }
}
