// node dev/order-probe.mjs "<target>" back1,back2,...: for each, one fresh page runs the `back` checks before the target, then the target
import { open } from './headless.mjs';
const target = process.argv[2], backs = process.argv[3].split(',').map(Number), SKIP = new Set(['bench', 'shot', 'perf', 'pencil']);
const load = (p) => p.evaluate(async () => { await import('/dev/drive.js'); await import('/dev/checks.js?v=' + Date.now()); });
const H0 = await open({ seed: 1, w: 960, h: 540 }); await load(H0.page); const names = (await H0.page.evaluate(() => window.__checks.map((c) => c.name))); await H0.close();
const ti = names.indexOf(target); if (ti < 0) throw new Error('no ' + target);
await Promise.all(backs.map(async (b) => { const H = await open({ seed: 1, w: 960, h: 540 }); try { await load(H.page);
  const run = names.slice(Math.max(0, ti - b), ti).filter((n) => !SKIP.has(n));
  for (const n of run) await H.page.evaluate(async (n) => { try { await window.__runCheck(n, false); } catch (e) {} }, n);
  const r = await H.page.evaluate(async (n) => window.__runCheck(n, false), target);
  console.log(`back ${b} (from "${run[0]}"): ${r.ok} ${String(r.detail).slice(0, 220)}`); } catch (e) { console.log(`back ${b}: threw ${String(e.message).split('\n')[0]}`); } finally { await H.close(); } }));
process.exit(0);
