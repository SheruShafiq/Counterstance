// Dev-only: ten sounds rendered offline through the whole chain (Sound._render), their levels and a hash of every sample, to show a change
// left them as they were (2026-12-09, the sound-bake fix). Math.random is seeded before each, so a sound renders the same in any page.
//   node dev/tools/sound-same.mjs scratch/perf/s3/sounds-before.json      (then again after the change, and)
//   node dev/tools/sound-same.mjs --cmp scratch/perf/s3/sounds-before.json scratch/perf/s3/sounds-after.json
// The game's cached takes are off for the run (Settings bakeSfx false): a cached take draws on the page's own noise, which no two loads
// share; dev/tools/bake-same.mjs checks the cached takes themselves, in one page.
import { open } from '../headless.mjs';
import fs from 'fs';

if (process.argv[2] === '--cmp') {
  const [a, b] = process.argv.slice(3).map((f) => JSON.parse(fs.readFileSync(f, 'utf8'))); let bad = 0;
  // (the levels are the test: two loads of unchanged code render some sounds a few float bits apart (the hash), never a level apart)
  const rows = Object.keys(a).map((k) => { const same = a[k].rms === b[k].rms && a[k].peak === b[k].peak; if (!same) bad++; return { sound: k, rmsBefore: a[k].rms, rmsAfter: b[k].rms, peakBefore: a[k].peak, peakAfter: b[k].peak, levels: same ? 'identical' : 'DIFFERENT', samples: a[k].hash === b[k].hash ? 'identical' : 'last bits' }; });
  console.table(rows); console.log(bad ? bad + ' DIFFERENT' : 'all ' + rows.length + ' at identical RMS and peak'); process.exit(bad ? 1 : 0);
}
const H = await open({ path: '/#playground/1', seed: 1, w: 960, h: 540, gpu: true });
const { page } = H;
await page.waitForFunction(() => Game.state === 'play' && !Loading.busy && Sound.bakeStats().queued === 0, null, { timeout: 180000 });
const out = await page.evaluate(async () => {
  Settings.set('bakeSfx', false);
  const S = Sound, list = {
    jumpCharged: () => S.say('jumpCharged'), heelDragGrain: () => S.heelScrape(8, 1, 1, 0, 1), dash: () => S.dash(), landing: () => S.land(true, 8), footstep: () => S.step(0),
    jumpLaunch: () => S.jumpLaunch(1, 1), dashTear: () => S.dashTear(1), enemyHit: () => S.enemyHit({}), enemyStep: () => S.say('enemyStep', {}), chipStone: () => S.say('chip_stone', {}),
  };
  const res = {}, mr = Math.random;
  for (const [k, fn] of Object.entries(list)) {
    let s = 12345; const seed = () => { s = 12345; Math.random = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; };
    seed(); // (the render's own noise buffers, made before its await; then again at the sound, the live frames having drawn on it meanwhile)
    try { const b = await S._render(() => { seed(); fn(); }, 2); let h = 0x811c9dc5, peak = 0, sum = 0, n = 0;
      for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c), u = new Uint32Array(d.slice().buffer); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += d[i] * d[i]; n++; h ^= u[i]; h = Math.imul(h, 16777619) >>> 0; } }
      res[k] = { rms: +(20 * Math.log10(Math.sqrt(sum / n) + 1e-12)).toFixed(4), peak: +(20 * Math.log10(peak + 1e-12)).toFixed(4), hash: h.toString(16) };
    } finally { Math.random = mr; }
  }
  return res;
});
await H.close();
fs.writeFileSync(process.argv[2] || 'scratch/perf/s3/sounds.json', JSON.stringify(out, null, 1)); console.log(out);
