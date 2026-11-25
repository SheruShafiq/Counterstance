// node dev/scenarios/pull-cases.mjs: runs pull-cases.js on WebGPU, headless, and prints its rows
import { open } from '../headless.mjs';
const P = await open({ path: '/?gpu=1', w: 480, h: 300, gpu: true });
try {
  await P.page.evaluate(async () => { await import('/dev/drive.js'); await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); }); });
  const src = (await import('fs')).readFileSync(new URL('./pull-cases.js', import.meta.url), 'utf8');
  const rows = await P.page.evaluate(`(async () => { ${src} })()`);
  for (const r of rows) console.log(JSON.stringify(r));
  const errs = [...P.errs, ...(await P.page.evaluate(() => window.__errs || []))].filter((x) => !/TSL/.test(x)); if (errs.length) console.log('errors', JSON.stringify(errs.slice(0, 4)).slice(0, 900));
  process.exitCode = rows.every((r) => r.ok) && !errs.length ? 0 : 1;
} finally { await P.close(); }
