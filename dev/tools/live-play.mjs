// Dev-only: after a push, the live site checked to reach play on the real GPU (2026-12-09, the hub: production was down ten minutes that day).
//   node dev/tools/live-play.mjs [--route '#playground/1'] [--file js/game.js --has 'still()']
// --file/--has waits (up to 10 min) until the live site serves that file with that text in it (the deploy of the push is up), then loads the route and waits
// for Game.state 'play' with the loading veil gone. Prints the build, the time to play and any page errors; exits 1 if play never came.
import { playwright } from '../headless.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const ROUTE = arg('route', '#playground/1'), FILE = arg('file', null), HAS = arg('has', null), URL0 = 'https://counterstance.vercel.app/';
const pw = playwright(); const browser = await pw.chromium.launch({ args: ['--enable-unsafe-webgpu'] });
let ok = false;
try {
  if (FILE && HAS) { const t0 = Date.now(); for (;;) { const r = await fetch(URL0 + FILE + '?t=' + Date.now(), { cache: 'no-store' }).then((x) => x.text()).catch(() => '');
    if (r.includes(HAS)) { console.log('live', FILE, 'has it'); break; } if (Date.now() - t0 > 600000) { console.log('after 10 min the live', FILE, 'still lacks it'); break; } await new Promise((r) => setTimeout(r, 15000)); } }
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  const t0 = Date.now(); await page.goto(URL0 + '?nosw' + ROUTE, { timeout: 120000 });
  try { await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'play' && typeof Loading !== 'undefined' && !Loading.busy && document.getElementById('loadveil').hidden, null, { timeout: 240000 }); ok = true; } catch (e) { /* never played */ }
  const info = await page.evaluate(() => ({ state: typeof Game !== 'undefined' ? Game.state : null, mode: typeof Game !== 'undefined' ? Game.mode : null, build: typeof NEWS !== 'undefined' && NEWS.build ? NEWS.build.hash : null })).catch(() => ({}));
  console.log(JSON.stringify({ ok, route: ROUTE, secs: +((Date.now() - t0) / 1000).toFixed(1), ...info, errors: errs.slice(0, 5) }));
} finally { await browser.close(); }
process.exit(ok ? 0 : 1);
