// Where the live game's frame time goes on our core: Chrome's CPU profiler over 5 s of the club in free-running play, the functions
// that took the most time themselves (self time), and the bridge's own share.
//   node engine/live/profile.mjs [--three]
import { playwright } from '../../dev/headless.mjs';
import { liveServer } from './serve.mjs';

const server = liveServer();
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = playwright();
const browser = await pw.chromium.launch({ headless: true, channel: 'chromium', args: ['--enable-gpu', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`http://127.0.0.1:${server.address().port}/?gpu=1${process.argv.includes('--three') ? '' : '&core=1'}`, { timeout: 120000 });
  await page.waitForFunction(() => typeof Game !== 'undefined' && typeof R !== 'undefined' && R.renderer && window.WGPU && WGPU.ready, null, { timeout: 120000 });
  await page.evaluate(() => Campaign.start(null, 'club'));
  await page.waitForTimeout(3000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
  await page.waitForTimeout(5000);
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas, counts = new Map();
  profile.samples.forEach((id, i) => counts.set(id, (counts.get(id) || 0) + (dt[i] || 0)));
  let total = 0;
  for (const [id, us] of counts) { const n = byId.get(id), f = n.callFrame, key = `${f.functionName || '(anon)'}  ${f.url.replace(/^.*\/\/[^/]+/, '')}:${f.lineNumber + 1}`; self.set(key, (self.get(key) || 0) + us); total += us; }
  const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 25);
  console.log(`sampled ${(total / 1000).toFixed(0)} ms over 5 s`);
  for (const [k, us] of top) console.log(`${(us / 1000).toFixed(0).padStart(6)} ms  ${(100 * us / total).toFixed(1).padStart(5)}%  ${k}`);
  const bridge = [...self].filter(([k]) => /three-bridge|adapter\.js|hook\.js|cscore/.test(k)).reduce((a, [, v]) => a + v, 0);
  console.log(`the bridge, adapter and core glue: ${(bridge / 1000).toFixed(0)} ms (${(100 * bridge / total).toFixed(1)}%)`);
} finally { await browser.close(); server.close(); }
