// Dev-only: the baked takes (js/audio.js bakeOne) checked sample for sample against the trimming as it was before 2026-12-09.
//   node dev/tools/bake-same.mjs
// A bake's takes draw on the page's own noise buffers, so two page loads never bake the same takes: the check is made in one page.
// Each bake's rendered captures are kept as the render returns them; the old trimming (copied below from the commit before the change,
// unaltered) is run on that same buffer, and its takes compared with the ones the game kept: every part, every sample, every send's level.
import { open } from '../headless.mjs';

const H = await open({ path: '/#playground/1', seed: 1, w: 960, h: 540, gpu: true });
const { page } = H;
await page.waitForFunction(() => Game.state === 'play' && !Loading.busy && Sound.bakeStats().queued === 0, null, { timeout: 180000 });
const res = await page.evaluate(async () => {
  const caps = [], sr0 = OfflineAudioContext.prototype.startRendering;
  OfflineAudioContext.prototype.startRendering = function () { const p = sr0.call(this); if (this.length && p && p.then) { const ch = this.destination.channelCount; p.then((b) => { if (b.numberOfChannels === 10) caps.push(b); }); } return p; };
  const before = new Set(Sound._bakeList().map((r) => r[0]));
  await Sound.prebake([...Sound.GUN_SOUNDS, 'chip_wood', 'chip_clay', 'chip_metal', 'break_stone', 'break_metal', 'scrape_wood', 'scrape_metal', 'roll_wood', 'roll_stone', 'town_glass', 'town_metal']);
  await new Promise((r) => setTimeout(r, 200));
  OfflineAudioContext.prototype.startRendering = sr0;
  const keys = Sound._bakeList().map((r) => [r[0], r[1]]).filter(([k]) => !before.has(k));
  // ── the old trimming, verbatim from js/audio.js before 2026-12-09 (B.state writes turned into returns) ──
  const ctx = Sound.ctx, sr = ctx.sampleRate, SPAN = 1.5, TAKES = 6, PARTS = 5, L = Math.round(SPAN * sr);
  const old = (buf) => {
    const list = [];
    for (let k = 0; k < TAKES; k++) {
      const parts = []; let dur = 0;
      for (let p = 0; p < PARTS; p++) {
        const a = buf.getChannelData(p * 2).subarray(k * L, (k + 1) * L), b = buf.getChannelData(p * 2 + 1).subarray(k * L, (k + 1) * L);
        let last = -1, peak = 0; for (let i = 0; i < L; i++) { const v = Math.max(Math.abs(a[i]), Math.abs(b[i])); if (!(v < 50)) { return 'live'; } if (v > peak) peak = v; if (v > 3e-5) last = i; }
        if (peak < 1e-4) continue; // nothing went this way
        if (last > L - sr * 0.05) { return 'live'; } // still ringing at the end of its stretch: too long to bake
        const n = last + Math.round(sr * 0.01), ab = ctx.createBuffer(2, n, sr); ab.copyToChannel(a.slice(0, n), 0); ab.copyToChannel(b.slice(0, n), 1);
        parts.push({ p, buf: ab }); dur = Math.max(dur, n / sr);
      }
      // a send that's only the dry sound turned down (the new set's room, an old sound's single verb) keeps a level, not a copy
      const dry = parts.filter((q) => q.p < 2);
      if (dry.length === 1) for (const w of parts) {
        if (w.p !== 2 && w.p !== 3) continue; let xy = 0, xx = 0, yy = 0; const d0 = dry[0].buf, n = Math.min(d0.length, w.buf.length);
        for (let c = 0; c < 2; c++) { const x = d0.getChannelData(c), y = w.buf.getChannelData(c); for (let i = 0; i < n; i++) { xy += x[i] * y[i]; xx += x[i] * x[i]; yy += y[i] * y[i]; } }
        const k = xy / (xx || 1), res = yy - 2 * k * xy + k * k * xx; // what's left of the send after taking k times the dry away
        if (yy > 0 && res / yy < 1e-4 && w.buf.length <= d0.length + 8) { w.k = k; w.buf = null; }
      }
      if (parts.length) list.push({ parts, dur });
    }
    if (!list.length) return 'live';
    return list;
  };
  const same = (A, B) => { if (A.length !== B.length) return 'takes ' + A.length + ' vs ' + B.length;
    for (let t = 0; t < A.length; t++) { const a = A[t], b = B[t]; if (a.dur !== b.dur || a.parts.length !== b.parts.length) return 'take ' + t + ' shape';
      for (let q = 0; q < a.parts.length; q++) { const x = a.parts[q], y = b.parts[q]; if (x.p !== y.p || x.k !== y.k || !!x.buf !== !!y.buf) return 'take ' + t + ' part ' + q;
        if (x.buf) { if (x.buf.length !== y.buf.length) return 'take ' + t + ' part ' + q + ' length'; for (let c = 0; c < 2; c++) { const u = x.buf.getChannelData(c), v = y.buf.getChannelData(c); for (let i = 0; i < u.length; i++) if (!Object.is(u[i], v[i])) return `take ${t} part ${q} ch ${c} sample ${i}`; } } } }
    return null; };
  const rows = []; let samples = 0;
  keys.forEach(([key, state], i) => { const buf = caps[i]; if (!buf) { rows.push({ key, state, verdict: 'no capture' }); return; }
    const o = old(buf), T = Sound._takes(key);
    if (o === 'live' || state !== 'ready') { rows.push({ key, state, verdict: (o === 'live') === (state === 'live') ? 'same (live)' : 'DIFFERENT: old ' + (o === 'live' ? 'live' : 'ready') }); return; }
    const d = same(o, T); for (const t of T) for (const p of t.parts) if (p.buf) samples += p.buf.length * 2;
    rows.push({ key, state, takes: T.length, verdict: d ? 'DIFFERENT: ' + d : 'identical' }); });
  return { captured: caps.length, bakes: keys.length, samples, rows };
});
await H.close();
console.table(res.rows);
const bad = res.rows.filter((r) => !/^identical|^same/.test(r.verdict));
console.log(`${res.bakes} bakes, ${res.captured} renders captured, ${res.samples} samples compared: ${bad.length ? bad.length + ' DIFFERENT' : 'all identical to the old trimming'}`);
process.exit(bad.length ? 1 : 0);
