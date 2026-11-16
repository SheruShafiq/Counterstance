// node dev/rep.mjs "<check name>" N W: one page check N times, each on a fresh page, W at a time
import { open } from './headless.mjs';
const [name, N = 10, W = 6] = [process.argv[2], +process.argv[3] || 10, +process.argv[4] || 6];
const out = []; let next = 0;
await Promise.all(Array.from({ length: W }, async () => { while (next < N) { const k = next++; let H = null;
  try { H = await open({ seed: 1, w: 960, h: 540 }); await H.page.evaluate(async () => { await import('/dev/drive.js'); await import('/dev/checks.js?v=' + Date.now()); });
    const r = await H.page.evaluate(async (n) => window.__runCheck(n, false), name); out.push({ k, ok: r.ok, d: String(r.detail).slice(0, 400) }); }
  catch (e) { out.push({ k, ok: false, d: 'threw ' + String(e.message).split('\n')[0] }); } finally { if (H) await H.close().catch(() => {}); }
  process.stderr.write(`${out.length}/${N} ${out[out.length - 1].ok}\n`); } }));
for (const o of out) console.log(o.ok, o.d);
process.exit(0);
