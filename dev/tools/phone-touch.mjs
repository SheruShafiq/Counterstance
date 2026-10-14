// Dev-only: a first visit on a phone, played with real fingers. Chromium with a phone's size, user agent and touch screen (Playwright's
// device list), the taps and the stick's drags sent as real touches (CDP Input.dispatchTouchEvent), so the page goes through the
// browser's own gesture handling (touch-action, pointercancel, setPointerCapture), unlike dev/scenarios/phone.js and the touchSchemes /
// phoneLayout checks, which call the game's functions and never touch the screen. Written 2026-10-14 after two strangers on the trailer:
// "I couldn't get the mobile movement to work" / "Controls on mobile didn't work, couldn't move" (the user: "Mobile is really killing us").
// A probe, not yet a check: the plan is to grow it into a matrix check run by check.mjs (docs/HANDOFF_phone.md, step 3).
//   node dev/tools/phone-touch.mjs <url> "<Playwright device>" <out prefix> "<plan>"
//   SEEN=1   the title already seen (a tap skips the intro; a first visit can't skip its 33 s)
//   DPR=1    draw at 1x (SwiftShader at the phone's 3x is slow, and the title's clock clamps dt at 0.05, so its intro stretches)
// The plan, steps split by ';':
//   wait=<s>  ·  tap=<regex of a text on screen>  ·  tapsel=<css selector> (the first match's centre)  ·  tapc (the screen's centre)  ·  waitfor=<regex> (up to 120 s)  ·  shot=<name>
//   stick (a drag up on the left side held 1.5 s; prints how far the hero moved)  ·  eval=<js> (prints the result)
// e.g. SEEN=1 DPR=1 node dev/tools/phone-touch.mjs https://counterstance.vercel.app/ "iPhone 15 Pro landscape" /tmp/p \
//        "wait=4;tap=Not now;wait=2;tapc;wait=3;tapc;waitfor=^new$;tap=^new$;wait=8;shot=play;stick"
// Its browser comes through dev/headless.mjs (the one door: queued, muted, no Dock icon, background priority); the Dock flag is also
// named here, as check.mjs's "no dock" asks of every tool that launches Chromium (noDock merges it with the door's own).
import path from 'path';
import { fileURLToPath } from 'url';
const { playwright } = await import(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'headless.mjs'));
const { chromium, devices } = playwright();
const [url = 'https://counterstance.vercel.app/', dev = 'iPhone 15 Pro landscape', out = '/tmp/phone-touch', plan = ''] = process.argv.slice(2);
// (AutomationControlled off: navigator.webdriver false, so the page runs as for a stranger; gfx.js skips its shader question under webdriver)
const b = await chromium.launch({ headless: true, args: ['--mute-audio', '--disable-features=AudioServiceOutOfProcess', '--disable-blink-features=AutomationControlled', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ ...devices[dev], ...(process.env.DPR ? { deviceScaleFactor: +process.env.DPR } : {}) }); const page = await ctx.newPage();
if (process.env.SEEN) await page.addInitScript(() => { try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* storage blocked */ } });
const cdp = await ctx.newCDPSession(page);
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
await page.goto(url, { timeout: 120000 });
const vp = page.viewportSize();
const st = () => page.evaluate(() => ({ state: typeof Game !== 'undefined' ? Game.state : '-', menu: typeof Menu !== 'undefined' ? Menu.cur : '-', touch: typeof Touch !== 'undefined' && Touch.on, live: !!document.querySelector('#touch.live'),
  pos: typeof Player !== 'undefined' && Player.x !== undefined ? [+Player.x.toFixed(2), +Player.z.toFixed(2)] : null, stick: typeof Input !== 'undefined' && Input.touchStick ? Input.touchStick.map((v) => +(+v).toFixed(2)) : null,
  text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 140) }));
const log = async (tag) => console.log(tag.padEnd(14), JSON.stringify(await st()));
const tapText = async (re) => { const loc = page.getByText(new RegExp(re, 'i')).first(); try { const bx = await loc.boundingBox({ timeout: 3000 }); if (!bx) return false; await page.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); return true; } catch (e) { return false; } };
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1, radiusX: 8, radiusY: 8, force: 1 })) });
const drag = async (x0, y0, dx, dy, holdMs = 1500) => { await touch('touchStart', [[x0, y0]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[x0 + dx * i / 8, y0 + dy * i / 8]]); await page.waitForTimeout(16); }
  const t0 = Date.now(); let k = 0; while (Date.now() - t0 < holdMs) { await touch('touchMove', [[x0 + dx + (k++ % 2), y0 + dy]]); await page.waitForTimeout(50); } await log('  holding'); await touch('touchEnd', []); };
for (const step of plan.split(';').filter(Boolean)) {
  const i = step.indexOf('='), cmd = i < 0 ? step : step.slice(0, i), arg = i < 0 ? '' : step.slice(i + 1);
  if (cmd === 'wait') { await page.waitForTimeout(+arg * 1000); await log('wait ' + arg); }
  else if (cmd === 'waitfor') { const t0 = Date.now(); try { await page.getByText(new RegExp(arg, 'i')).first().waitFor({ state: 'visible', timeout: 120000 }); } catch (e) { console.log('  (never came: ' + arg + ')'); } await log('waitfor ' + ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
  else if (cmd === 'tapc') { await page.touchscreen.tap(vp.width / 2, vp.height / 2); await page.waitForTimeout(800); await log('tap centre'); }
  else if (cmd === 'tap') { const ok = await tapText(arg); await page.waitForTimeout(1000); await log((ok ? 'tap ' : 'NO ') + arg.slice(0, 9)); }
  else if (cmd === 'tapsel') { const bx = await page.locator(arg).first().boundingBox({ timeout: 3000 }).catch(() => null); if (bx) await page.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.waitForTimeout(1000); await log((bx ? 'tapsel ' : 'NO ') + arg.slice(0, 12)); }
  else if (cmd === 'shot') { await page.screenshot({ path: `${out}-${arg}.png` }); }
  else if (cmd === 'stick') { const before = await st(); await drag(vp.width * 0.2, vp.height * 0.7, 0, -50, 1500); await page.waitForTimeout(300); const after = await st(); console.log('  moved', before.pos && after.pos ? Math.hypot(after.pos[0] - before.pos[0], after.pos[1] - before.pos[1]).toFixed(2) + ' m' : 'n/a'); }
  else if (cmd === 'eval') { console.log('  eval', JSON.stringify(await page.evaluate(arg)).slice(0, 400)); }
}
console.log('errors', JSON.stringify(errs.slice(0, 10)));
await b.close();
