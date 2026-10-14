// Deterministic web-game recorder.
// Usage: node capture.mjs <take.mjs>
// The take module default-exports { url, name, async run(c) }. `c` provides:
//   c.page            Playwright page
//   c.idle(sec)       advance virtual time WITHOUT capturing, also letting real time pass (loading)
//   c.wait(sec)       advance virtual time and capture every frame (60 fps)
//   c.down(key)/c.up(key)/c.tap(key, holdSec)   keyboard (Playwright key names, e.g. 'KeyW','Space','ShiftLeft')
//   c.mdown(btn)/c.mup(btn)/c.click(btn, holdSec)  mouse buttons ('left'|'right'|'middle')
//   c.js(fn, arg)     page.evaluate
//   c.log(msg)
// Virtual time: requestAnimationFrame, performance.now, Date.now, setTimeout/setInterval are replaced in the page,
// so every captured frame is exactly 1/60 s of game time regardless of how slow capture is.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const takePath = process.argv[2];
const take = (await import(pathToFileURL(path.resolve(takePath)).href)).default;
const FPS = take.fps ?? 60;
const DT = 1000 / FPS;
const OUT = `D:/CSTrailer/frames/${take.name}`;
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const VT = `(() => {
  let vt = 0, seq = 0;
  const realNow = performance.now.bind(performance);
  const epoch = Date.now();
  const raf = new Map();
  const timers = new Map();
  performance.now = () => vt;
  const RealDate = Date;
  Date.now = () => epoch + vt;
  window.requestAnimationFrame = cb => { const id = ++seq; raf.set(id, cb); return id; };
  window.cancelAnimationFrame = id => raf.delete(id);
  const mk = (repeat) => (fn, ms, ...args) => {
    const id = ++seq; timers.set(id, { fn, at: vt + Math.max(0, +ms || 0), every: repeat ? Math.max(1, +ms || 0) : 0, args });
    return id;
  };
  window.setTimeout = mk(false); window.setInterval = mk(true);
  window.clearTimeout = window.clearInterval = id => timers.delete(id);
  window.__vt = {
    get now() { return vt; },
    step(ms) {
      const target = vt + ms;
      // fire timers due within this step in order
      for (let guard = 0; guard < 1000; guard++) {
        let best = null;
        for (const [id, t] of timers) if (t.at <= target && (!best || t.at < best[1].at)) best = [id, t];
        if (!best) break;
        const [id, t] = best;
        vt = Math.max(vt, t.at);
        if (t.every) t.at += t.every; else timers.delete(id);
        try { typeof t.fn === 'function' ? t.fn(...t.args) : eval(t.fn); } catch (e) { console.error(e); }
      }
      vt = target;
      const cbs = [...raf.values()]; raf.clear();
      for (const cb of cbs) { try { cb(vt); } catch (e) { console.error(e); } }
      return cbs.length;
    }
  };
})();`;

const browser = await chromium.launch({
  headless: false,
  executablePath: 'C:/Users/Sheru/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe',
  args: ['--autoplay-policy=no-user-gesture-required', '--window-size=1936,1180', '--ignore-gpu-blocklist',
         '--enable-gpu-rasterization', '--disable-background-timer-throttling',
         '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await context.addInitScript(VT);
const page = await context.newPage();
const logs = [];
page.on('console', m => { if (m.type() === 'error') logs.push('console.error: ' + m.text()); });
page.on('pageerror', e => logs.push('pageerror: ' + e.message));

let frame = 0, vtime = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stepOnce = async () => { await page.evaluate(dt => window.__vt.step(dt), DT); vtime += DT / 1000; };
const c = {
  page,
  get t() { return vtime; },
  get frame() { return frame; },
  log: (m) => console.log(`[${vtime.toFixed(2)}] ${m}`),
  js: (fn, arg) => page.evaluate(fn, arg),
  async idle(sec) { const n = Math.round(sec * FPS); for (let i = 0; i < n; i++) { await stepOnce(); await sleep(DT); } },
  async wait(sec) {
    const n = Math.round(sec * FPS);
    for (let i = 0; i < n; i++) {
      await stepOnce();
      await page.screenshot({ path: `${OUT}/f_${String(frame).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 });
      frame++;
    }
  },
  down: k => page.keyboard.down(k), up: k => page.keyboard.up(k),
  async tap(k, hold = 0.08) { await page.keyboard.down(k); await c.wait(hold); await page.keyboard.up(k); },
  mdown: (b = 'left') => page.mouse.down({ button: b }), mup: (b = 'left') => page.mouse.up({ button: b }),
  async click(b = 'left', hold = 0.08) { await page.mouse.down({ button: b }); await c.wait(hold); await page.mouse.up({ button: b }); },
  async shot(name) { await page.screenshot({ path: `D:/CSTrailer/web/${take.name}_${name}.png` }); },
};

try {
  await page.goto(take.url, { waitUntil: 'load', timeout: 90000 });
  await page.mouse.move(960, 540);
  await take.run(c);
  console.log(`DONE frames=${frame}`);
} catch (e) {
  console.log('FAILED: ' + (e.stack || e));
  await page.screenshot({ path: `D:/CSTrailer/web/${take.name}_error.png` }).catch(() => {});
} finally {
  if (logs.length) console.log(logs.slice(0, 15).join('\n'));
  await browser.close();
}
