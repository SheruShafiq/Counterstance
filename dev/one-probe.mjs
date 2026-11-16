import { open } from './headless.mjs';
const H = await open({ seed: 1, w: 960, h: 540 }); await H.page.evaluate(async () => { await import('/dev/drive.js'); await import('/dev/checks.js?v=' + Date.now()); });
for (const n of process.argv.slice(2)) { const r = await H.page.evaluate(async (n) => window.__runCheck(n, false), n); console.log(r.ok, n, String(r.detail).slice(0, 200)); }
await H.close(); process.exit(0);
