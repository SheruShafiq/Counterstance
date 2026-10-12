// Frame times of the title mockup at Retina size (CS-202): node dev/ui/prof.mjs "prof" "prof&bloom=0.5" ... (needs the dev server on :8765)
import { playwright } from '/Users/sheru/Documents/CODE/Counterstance/dev/headless.mjs';
const pw = playwright(), b = await pw.chromium.launch({ headless: true, channel: 'chrome', args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
for (const q of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:8765/dev/ui/title.html?nogate&' + q, { waitUntil: 'commit' }); await p.waitForTimeout(3000);
  const m = async () => { await p.evaluate(() => { window.__ft = []; }); await p.waitForTimeout(2500); return p.evaluate(() => { const a = window.__ft.slice(5).sort((x, y) => x - y); return `${(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1)} ms avg, p95 ${a[Math.floor(a.length * 0.95)].toFixed(1)}`; }); };
  console.log(q.padEnd(28), 'opening:', await m());
  await p.evaluate(() => __title.go()); await p.waitForTimeout(500); console.log(''.padEnd(28), 'flight: ', await m());
  await p.close();
}
await b.close();
