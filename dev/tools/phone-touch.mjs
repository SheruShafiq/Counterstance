// Dev-only: a first visit on a phone, played with real fingers. Chromium with a phone's size, user agent and touch screen (Playwright's
// device list), the taps and the stick's drags sent as real touches (CDP Input.dispatchTouchEvent), so the page goes through the
// browser's own gesture handling (touch-action, pointercancel, setPointerCapture), unlike dev/scenarios/phone.js and the touchSchemes /
// phoneLayout checks, which call the game's functions and never touch the screen. Written 2026-10-14 after two strangers on the trailer:
// "I couldn't get the mobile movement to work" / "Controls on mobile didn't work, couldn't move" (the user: "Mobile is really killing us").
// A probe, and since 2026-10-25 the matrix (FB-747, CS-119): every phone size, both orientations, both heroes, both schemes, by real touches:
//   node dev/tools/phone-touch.mjs --matrix [url (http://localhost:8765/)] [out prefix]     ONLY=<regex of a size's name> for a few
// Per size × hero × scheme: every button inside the screen, none over another or under the HUD (the hit test at its centre) or in the
// stick's corner; a real tap on each presses its own action; the stick moves the hero; a drag on the right turns the camera; two thumbs
// move and attack at once; the ability wheel dragged from its button (CS-120: a flick uses one, held it pours, back to the middle nothing);
// the swap button swaps; pause opens the pause menu (its rows measured: inside the screen, a thumb's height); upright, the way out, then
// Play upright and all of the above again (the touches at four sizes, FULL=1 for all; the layout at every one). Writes <out>-report.json and a shot per size and hero (play, and pause).
//   node dev/tools/phone-touch.mjs --menus [url] [out prefix]: every menu a phone reaches in play (pause, settings and each of its tabs, the
//   Playground's summon list, how it plays) at every size, measured (FB-688): what's off the screen, a tap target under 40 px, keyboard words
//   on a phone, a list that can't scroll to its end; a shot of each. (The menus are CS-202's files: this measures, it fixes nothing.)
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
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { playwright } = await import(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'headless.mjs'));
const { chromium, devices } = playwright();
if (process.argv[2] === '--matrix') { await matrix(); process.exit(0); }
if (process.argv[2] === '--menus') { await menus(); process.exit(0); }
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

// ── the matrix ──
async function matrix() {
  const url = (process.argv[3] || 'http://localhost:8765/').replace(/#.*$/, ''), out = process.argv[4] || '/tmp/phone-matrix', only = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
  // [name, width, height] in landscape (a Safari tab's size, 852x284 with iOS 27's tab bar showing (the simulator, 2026-10-25), and a Home Screen app's full screen); each is run turned upright too
  const FAM = { iphone: ['iPhone 15 Pro landscape', [['iPhone SE', 568, 320], ['iPhone SE 3', 667, 375], ['iPhone 15 Pro Safari', 734, 343], ['iPhone 15 Pro Safari tabs', 852, 284], ['iPhone 15 Pro full', 852, 393], ['iPhone Pro Max Safari', 814, 380], ['iPhone Pro Max full', 932, 430]]],
    android: ['Pixel 7 landscape', [['Galaxy S9+', 658, 320], ['Galaxy S24', 780, 360], ['Pixel 7', 863, 360]]] };
  const b = await chromium.launch({ headless: true, args: ['--mute-audio', '--disable-features=AudioServiceOutOfProcess', '--disable-blink-features=AutomationControlled', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const report = [], fails = [], DEEP = /^(iPhone SE landscape|iPhone 15 Pro full landscape|iPhone Pro Max full upright|Pixel 7 landscape)$/;
  for (const [fam, [base, sizes]] of Object.entries(FAM)) {
    const runs = sizes.flatMap(([n, w, h]) => [[n + ' landscape', w, h], ...(/tabs/.test(n) ? [] : [[n + ' upright', h, w]])]).filter(([n]) => !only || only.test(n)); if (!runs.length) continue; // (Safari's tab bar is sideways only: upright it sits at the bottom, a size the others cover)
    const ctx = await b.newContext({ ...devices[base], deviceScaleFactor: 1, viewport: { width: runs[0][1], height: runs[0][2] } }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
    await page.addInitScript(() => { try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* blocked */ } });
    let errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
    await page.goto(url + '#playground/1/vee', { timeout: 180000 });
    await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'play' && typeof PG !== 'undefined' && PG.active, null, { timeout: 240000, polling: 500 });
    await page.evaluate(() => { const M = window.__pm = { presses: [], swings: 0 }; const p0 = Input.press.bind(Input); Input.press = (a) => { M.presses.push(a); return p0(a); };
      const s0 = Player.swingStart.bind(Player); Player.swingStart = (...x) => { M.swings++; return s0(...x); }; PG.invulnerable = true; if (typeof WhatsNew !== 'undefined') WhatsNew.close();
      Gfx.pixelRatio = () => 0.4; Gfx.applyRes(); }); // (drawn small: SwiftShader on a busy Mac crawled at 2 fps, and the controls are HTML, the same at any resolution)
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id: id || 1, radiusX: 8, radiusY: 8, force: 1 })) });
    const wait = (ms) => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
    // (a wait for the game to answer, not a fixed one: a loaded Mac's SwiftShader can take half a second a frame)
    const until = (f, a, ms = 4000) => page.waitForFunction(f, a, { timeout: ms, polling: 50 }).then(() => true, () => false);
    const frames = (n = 3) => page.evaluate((n) => new Promise((r) => { const f = () => (--n <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
    const tapAt = async (x, y) => { await touch('touchStart', [[x, y]]); await frames(2); await touch('touchEnd', []); await frames(3); };
    const dragFrom = async (x, y, dx, dy, holdMs, n = 6) => { await touch('touchStart', [[x, y]]); await frames(2); for (let i = 1; i <= n; i++) { await touch('touchMove', [[x + dx * i / n, y + dy * i / n]]); await wait(16); } await frames(2); await wait(holdMs); };
    for (const [name, W, H] of runs) {
      await page.setViewportSize({ width: W, height: H }); await wait(700); errs = [];
      const up = H > W, sz = { name, W, H, combos: [] }; report.push(sz);
      if (up) { // the way out first: Play upright off
        sz.wayOut = await ev(() => { Settings.set('tUpright', false); Touch.apply(); const r = document.getElementById('rotate'); return { shown: !!r && getComputedStyle(r).display !== 'none', text: r ? r.innerText.replace(/\s+/g, ' ').slice(0, 160) : '', upright: !!(r && r.querySelector('[data-k=upright]')) }; });
        if (!sz.wayOut.shown || !/sideways/i.test(sz.wayOut.text)) fails.push(`${name}: upright shows no way out`);
        if (sz.wayOut.upright) { const bx = await page.locator('#rotate [data-k=upright]').boundingBox(); if (bx) await tapAt(bx.x + bx.width / 2, bx.y + bx.height / 2); }
        await wait(500); const on = await ev(() => document.body.classList.contains('upright') && Touch.isUp); if (!on) { fails.push(`${name}: Play upright didn't take`); continue; }
      } else await ev(() => { Settings.set('tUpright', false); Touch.apply(); });
      const deep = !!process.env.FULL || DEEP.test(name); // (the touches themselves at four sizes; every size gets the layout and its hit tests)
      for (const hero of ['vee', 'clyde']) for (const alt of [0, 1]) {
        const c = { hero, alt, fail: [] }; sz.combos.push(c);
        // the hero by the swap button (a real tap), the scheme by its setting
        const now = await ev(() => Player.hero);
        if (now !== hero) { const sw = await page.locator('#touch .sm.swap').boundingBox().catch(() => null); if (sw) await tapAt(sw.x + sw.width / 2, sw.y + sw.height / 2); await wait(1200);
          if (await ev(() => Player.hero) !== hero) { c.fail.push('the swap button did not swap'); await ev((h) => Player.setHero(h), hero); await wait(800); } }
        c.scheme = await ev(([h, a]) => { Settings.set(h === 'clyde' ? 'tClyde' : 'tVee', a); Touch.apply(); Touch.tick(0.016);
          for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; Player.hp = Player.maxHp; Combat.debt = 0; Input.touchHeld.delete('ability'); return Touch.scheme; }, [hero, alt]);
        await until(() => !Abilities.open); await frames(3); await wait(200); // (a wheel one run left open covers the next run's buttons)
        // the layout, measured where it is drawn
        const L = await ev(() => { const W = innerWidth, H = innerHeight, out = [], prob = [];
          const vis = (n) => n.offsetParent !== null && getComputedStyle(n).display !== 'none';
          for (const n of document.querySelectorAll('#touch .tb, #touch .sm')) { if (!vis(n)) continue; const r = n.getBoundingClientRect(); out.push({ a: n.dataset.a || n.dataset.k || n.className.replace(/\s+/g, '.'), tb: n.classList.contains('tb'), x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2, l: r.left, t: r.top, rt: r.right, bt: r.bottom, n }); }
          for (const o of out) {
            if (o.l < 0 || o.t < 0 || o.rt > W + 0.5 || o.bt > H + 0.5) prob.push(`${o.a} off the screen`);
            const hit = document.elementFromPoint(o.x, o.y), mine = hit && hit.closest('.tb, .sm'); if (mine !== o.n) prob.push(`${o.a} covered by ${hit ? (hit.id || hit.className.baseVal || hit.className || hit.tagName) : 'nothing'}`);
            if (o.tb && !o.n.classList.contains('lf') && Touch.stickZone(o.x, o.y)) prob.push(`${o.a} in the stick's corner`);
          }
          for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const A = out[i], B = out[j]; if (!A.tb && !B.tb) continue; const ov = A.l < B.rt - 2 && B.l < A.rt - 2 && A.t < B.bt - 2 && B.t < A.bt - 2, d = Math.hypot(A.x - B.x, A.y - B.y);
            if (A.tb && B.tb ? d < A.r + B.r - 1 : ov) prob.push(`${A.a} over ${B.a}`); }
          const moved = out.filter((o) => o.tb && (o.n.style.getPropertyValue('--nx') || o.n.style.getPropertyValue('--ny'))).map((o) => `${o.a} ${o.n.style.getPropertyValue('--nx') || 0},${o.n.style.getPropertyValue('--ny') || 0}`);
          return { prob, moved, btn: out.filter((o) => o.tb).map(({ a, x, y, r }) => ({ a, x: Math.round(x), y: Math.round(y), r: Math.round(r) })) }; });
        c.fail.push(...L.prob); c.btn = L.btn; c.room = L.moved; // (what Touch.fitButtons moved to make room: only where something touched)
        if (!deep) { c.errors = errs.splice(0); if (c.errors.length) c.fail.push(`page errors: ${c.errors[0]}`); const line = `${name.padEnd(30)} ${hero.padEnd(5)} ${c.scheme.padEnd(7)} ${c.fail.length ? 'FAIL ' + c.fail.join(' · ') : 'pass'} (layout${c.room.length ? '; made room: ' + c.room.join(', ') : ''})`; console.log(line); if (c.fail.length) fails.push(line); continue; }
        // every button, tapped for real: its own action
        for (const o of L.btn) {
          await ev(() => { __pm.presses.length = 0; __pm.swings = 0; Combat.debt = 0; }); await tapAt(o.x, o.y); await until(() => __pm.presses.length || __pm.swings || Abilities.open, null, 1500);
          const got = await ev(() => ({ p: __pm.presses.slice(), s: __pm.swings, ab: Abilities.open }));
          const want = o.a === 'attack2' ? 'attack' : o.a;
          const ok = o.a === 'ability' ? got.ab : o.a === 'grapple' ? got.s > 0 : got.p.includes(want);
          if (!ok) c.fail.push(`tap ${o.a}: got ${JSON.stringify(got)}`);
          if (o.a === 'ability' && got.ab) { await tapAt(o.x, o.y); if (!(await until(() => !Abilities.open))) c.fail.push('a tap on the open wheel left it open'); }
          await wait(250); await ev(() => { Player.hp = Player.maxHp; if (Player.swingHeld) Player.swingEnd(); });
        }
        await wait(900);
        const at = (a) => L.btn.find((o) => o.a === a);
        // the stick
        const sx = W * 0.2, sy = up ? H * 0.82 : H * 0.75, p0 = await ev(() => [Player.x, Player.z]);
        await dragFrom(sx, sy, 0, -55, 900); const st = await ev(() => Input.touchStick.slice()); await touch('touchEnd', []); await wait(300);
        const p1 = await ev(() => [Player.x, Player.z]); c.moved = +Math.hypot(p1[0] - p0[0], p1[1] - p0[1]).toFixed(2); if (c.moved < 0.8) c.fail.push(`the stick moved ${c.moved} m (stick ${st})`);
        // the camera: a drag on the right where nothing is
        const free = await ev((up) => { for (const fy of [0.35, 0.5, 0.25, 0.6]) for (const fx of [0.6, 0.7, 0.5, 0.8]) { const x = innerWidth * fx, y = innerHeight * fy, h = document.elementFromPoint(x, y); if (h && h.id === 'touch' && !Touch.stickZone(x, y)) return [x, y]; } return null; }, up);
        if (!free) c.fail.push('no free spot to turn the camera'); else {
          await wait(900); const y0 = await ev(() => Cam.yaw); await dragFrom(free[0], free[1], -90, 0, 150); await touch('touchEnd', []); await wait(200);
          c.turned = +Math.abs((await ev(() => Cam.yaw)) - y0).toFixed(3); if (c.turned < 0.05) c.fail.push(`a drag on the right turned the camera ${c.turned} rad`); }
        // two thumbs: move and attack at once
        const atk = at('attack'); if (atk) { await wait(900);
          await touch('touchStart', [[sx, sy, 1]]); await wait(60); await touch('touchMove', [[sx, sy - 55, 1]]); await wait(60);
          await touch('touchStart', [[sx, sy - 55, 1], [atk.x, atk.y, 2]]); await wait(250);
          const two = await ev(() => ({ st: Input.touchStick[1], atk: Input.touchHeld.has('attack') })); await touch('touchEnd', []); await wait(300);
          if (!(two.st > 0.3 && two.atk)) c.fail.push(`two thumbs: ${JSON.stringify(two)}`); }
        // the ability wheel dragged from its button (CS-120)
        const ab = at('ability'); if (ab) {
          await ev(() => { Combat.debt = 30; Abilities.cd = 0; Abilities.cast = null; }); await wait(300);
          // held on Heal (up, chargeable): it pours, let go and it fires
          await dragFrom(ab.x, ab.y, 0, -70, 400); await until(() => !!Abilities.cast); const pour = await ev(() => ({ open: Abilities.open, sel: Abilities.sel, cast: !!Abilities.cast, w: Abilities.cast && Abilities.cast.w, debt: Combat.debt }));
          await touch('touchEnd', []); await until(() => !Abilities.open && !Abilities.cast); const aft = await ev(() => ({ open: Abilities.open, cast: !!Abilities.cast, debt: Combat.debt }));
          c.pour = { pour, aft }; if (!(pour.open && pour.sel === 0 && pour.cast) || aft.open || aft.cast || aft.debt >= 30) c.fail.push(`drag, hold on Heal: ${JSON.stringify(c.pour)}`);
          // a flick down-left onto Launch (self): used at once
          await ev(() => { Combat.debt = 30; Abilities.cd = 0; }); await frames(3); const d0 = 30;
          await touch('touchStart', [[ab.x, ab.y]]); await frames(2); for (const k of [0.33, 0.66, 1]) { await touch('touchMove', [[ab.x - 60 * k, ab.y + 35 * k]]); await frames(1); } // (a flick: a frame a step, never still long enough to pour)
          const fl = await ev(() => Abilities.sel); await touch('touchEnd', []); await until(() => !Abilities.open);
          const fa = await ev(() => ({ open: Abilities.open, debt: Combat.debt })); c.flick = { sel: fl, ...fa }; if (fl !== 4 || fa.open || fa.debt >= d0) c.fail.push(`flick onto Launch: ${JSON.stringify(c.flick)}`);
          // out and back to the middle: nothing
          await until(() => !Abilities.cast && Abilities.cd <= 0 && Player.onGround && Player.state === 'free', null, 10000); await ev(() => { Combat.debt = 30; Abilities.cd = 0; }); await touch('touchStart', [[ab.x, ab.y]]); await frames(2);
          for (const [dx, dy] of [[0, -30], [0, -60], [0, -30], [0, -5]]) { await touch('touchMove', [[ab.x + dx, ab.y + dy]]); await frames(1); } await touch('touchEnd', []); await until(() => !Abilities.open); await frames(3);
          const cn = await ev(() => ({ open: Abilities.open, debt: Combat.debt })); c.cancel = cn; if (cn.open || cn.debt !== 30) c.fail.push(`dragged back to the middle: ${JSON.stringify(cn)}`);
          await ev(() => { Combat.debt = 0; Player.hp = Player.maxHp; }); }
        // a shot, then pause by its button: the menu, measured (FB-688)
        if (!alt) { await wait(300); await page.screenshot({ path: `${out}-${name.replace(/\W+/g, '_')}-${hero}.png` });
          const pz = await page.locator('#touch .sm[data-k=pause]').boundingBox().catch(() => null); if (pz) await tapAt(pz.x + pz.width / 2, pz.y + pz.height / 2); await wait(700);
          const pm = await ev(() => { const W = innerWidth, H = innerHeight, rows = [], bad = []; if (Game.state !== 'paused') return { state: Game.state };
            for (const n of document.querySelectorAll('button, [role=button], .mi, a[href], input, .set')) { if (n.offsetParent === null) continue; const r = n.getBoundingClientRect(); if (!r.width || !r.height) continue; const lab = (n.innerText || n.id || n.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30);
              if (r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue; rows.push(lab); if (r.left < -1 || r.right > W + 1) bad.push(`${lab}: off the side`); if (r.height < 40 && n.matches('button, .mi, [role=button]') && r.width < 300) bad.push(`${lab}: ${Math.round(r.height)} px tall`); }
            return { state: Game.state, menu: Menu.cur, rows: rows.length, bad: [...new Set(bad)].slice(0, 12) }; });
          c.pause = pm; if (pm.state !== 'paused') c.fail.push(`the pause button: ${pm.state}`); else await page.screenshot({ path: `${out}-${name.replace(/\W+/g, '_')}-${hero}-pause.png` });
          await ev(() => { if (Game.state === 'paused') Game.resume(); }); await wait(500); }
        c.errors = errs.splice(0); if (c.errors.length) c.fail.push(`page errors: ${c.errors[0]}`);
        const line = `${name.padEnd(30)} ${hero.padEnd(5)} ${c.scheme.padEnd(7)} ${c.fail.length ? 'FAIL ' + c.fail.join(' · ') : 'pass'} (moved ${c.moved} m, turned ${c.turned}${L.moved.length ? '; made room: ' + L.moved.join(', ') : ''})`; console.log(line); if (c.fail.length) fails.push(line);
      }
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(`${out}-report.json`, JSON.stringify(report, null, 1));
  console.log(`\n${report.reduce((n, s) => n + s.combos.length, 0)} runs, ${fails.length} failing\n${fails.join('\n')}\nreport: ${out}-report.json`);
}

// ── the menus on a phone (FB-688) ──
async function menus() {
  const url = (process.argv[3] || 'http://localhost:8765/').replace(/#.*$/, ''), out = process.argv[4] || '/tmp/phone-menus', only = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
  const SIZES = [['iPhone SE', 568, 320], ['iPhone 15 Pro Safari', 734, 343], ['iPhone 15 Pro Safari tabs', 852, 284], ['iPhone 15 Pro full', 852, 393], ['iPhone Pro Max full', 932, 430], ['Galaxy S9+', 658, 320]].flatMap(([n, w, h]) => [[n + ' landscape', w, h], [n + ' upright', h, w]]).filter(([n]) => !only || only.test(n));
  const b = await chromium.launch({ headless: true, args: ['--mute-audio', '--disable-blink-features=AutomationControlled', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 15 Pro landscape'], deviceScaleFactor: 1, viewport: { width: SIZES[0][1], height: SIZES[0][2] } }), page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* blocked */ } });
  await page.goto(url + '#playground/1/vee', { timeout: 180000 });
  await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'play' && typeof PG !== 'undefined' && PG.active, null, { timeout: 240000, polling: 500 });
  await page.evaluate(() => { PG.invulnerable = true; if (typeof WhatsNew !== 'undefined') WhatsNew.close(); });
  const report = [];
  // what a menu shows, measured: the rows a thumb taps (palette lines, settings rows and tabs, close and back), the words
  const measure = () => page.evaluate(() => {
    const W = innerWidth, H = innerHeight, bad = [], vis = (n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden' && n.offsetParent !== null; };
    const root = document.querySelector(`#${Menu.cur}`); if (!root) return { menu: Menu.cur, bad: ['no menu'] };
    const taps = [...root.querySelectorAll('.sh-row, .st-row, .st-nav span, .sh-x, [data-close], .st-close, button, .mi, input[type=range], input[type=checkbox]')].filter(vis);
    let small = 0, offSide = 0, below = 0; const smallEx = [];
    for (const n of taps) { const r = n.getBoundingClientRect(), lab = (n.innerText || n.getAttribute('aria-label') || n.id || n.className).replace(/\s+/g, ' ').trim().slice(0, 28);
      if (r.right > W + 1 || r.left < -1) { offSide++; bad.push(`${lab}: off the side`); }
      const sc = n.closest('.sh-list, .st-list, .st-nav'); if (r.top >= H && !sc) { below++; bad.push(`${lab}: below the screen, no scroll`); }
      if (r.height < 40 && !(n.matches('input'))) { small++; if (smallEx.length < 4) smallEx.push(`${lab} ${Math.round(r.height)}px`); } }
    if (small) bad.push(`${small} of ${taps.length} tap targets under 40 px tall (${smallEx.join(', ')})`);
    for (const l of root.querySelectorAll('.sh-list, .st-list')) if (vis(l)) { const r = l.getBoundingClientRect(); if (r.bottom > H + 1) bad.push(`a list runs ${Math.round(r.bottom - H)} px past the bottom`); if (l.scrollHeight > l.clientHeight + 2 && getComputedStyle(l).overflowY === 'visible') bad.push('a list taller than its box, no scroll'); }
    const words = root.innerText, kb = words.match(/\b(esc|enter|tab|ctrl|shift|F\d{1,2}|click|key(board)?|type to|press [A-Z])\b|\^[A-Z]|↑↓/gi);
    if (kb) bad.push(`keyboard words on a phone: ${[...new Set(kb.map((k) => k.toLowerCase()))].join(', ')}`);
    return { menu: Menu.cur, taps: taps.length, bad };
  });
  for (const [name, W, H] of SIZES) {
    await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(600);
    await page.evaluate((up) => { Settings.set('tUpright', up); Touch.apply(); if (typeof HUD !== 'undefined' && HUD.resize) HUD.resize(); }, H > W);
    const f = name.replace(/\W+/g, '_'), sz = { name, W, H, menus: [] }; report.push(sz);
    const shoot = async (tag, open, arg) => { await page.evaluate(open, arg); await page.waitForTimeout(700); const m = await measure(); m.tag = tag; sz.menus.push(m); await page.screenshot({ path: `${out}-${f}-${tag}.png` }); console.log(`${name.padEnd(30)} ${tag.padEnd(18)} ${m.bad.length ? m.bad.join(' · ') : 'ok'}`); };
    await shoot('pause', () => { if (Game.state === 'play') Game.pause(); });
    await shoot('settings', () => Menu.options('settings'));
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#options .st-nav span')].map((n) => n.innerText.trim()).filter(Boolean));
    for (let i = 0; i < tabs.length; i++) await shoot('settings-' + tabs[i].toLowerCase().replace(/\W+/g, ''), (i) => { const n = document.querySelectorAll('#options .st-nav span')[i]; if (n) n.click(); }, i).catch(() => {});
    await shoot('howto', () => { Menu.open('pause'); Menu.howto('pause'); });
    await page.evaluate(() => { Menu.close(); Game.resume(); }); await page.waitForTimeout(400);
    await shoot('summon', () => PG.open('summon'));
    await page.evaluate(() => { Menu.close(); if (Game.state !== 'play') Game.resume(); }); await page.waitForTimeout(400);
  }
  await b.close(); fs.writeFileSync(`${out}-report.json`, JSON.stringify(report, null, 1)); console.log(`report: ${out}-report.json`);
}
