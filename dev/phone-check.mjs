// Dev-only: the phone, played with real fingers (CS-119). Written 2026-10-14, after two strangers from the trailer "couldn't move": the
// phone checks before this (touchSchemes, phoneLayout, stickNeverStuck, dev/scenarios/phone.js) call the game's functions or send synthetic
// pointer events, and never touch a screen. Here every touch is a real one (CDP Input.dispatchTouchEvent), so it goes through the browser's
// own hit testing, touch-action, pointer capture and pointer events, in pages that say they're phones (Playwright's devices: the size, a
// phone's user agent, a touch screen, no mouse). The game's clock is the harness's (__run), so a held thumb is held for exactly the time asked.
//   node dev/phone-check.mjs [--only <device substring>]     prints one JSON line: { ok, checks, bad, errs }; check.mjs runs it
// The matrix: four phones on their side (an SE, a 15 Pro, a 15 Pro Max, a Pixel 7) × Vee and Clyde × each one's scheme and the other one;
// then upright: a stranger's way out (Safari, rotation lock), the same inside Instagram's browser, and Play upright (a dev host's).
import { open, playwright } from './headless.mjs';

const pw = playwright(), only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const SIDE = ['iPhone SE landscape', 'iPhone 15 Pro landscape', 'iPhone 15 Pro Max landscape', 'Pixel 7 landscape'].filter((d) => !only || d.includes(only));
const UP = 'iPhone 15 Pro', INSTA = ' Instagram 334.0.4.32.98 (iPhone16,1; iOS 18_1; en_US; en; scale=3.00; 1179x2556)';
const checks = [], bad = [], errs = [], ok = (c, text) => { (c ? checks : bad).push(text); return c; };
const H = await open({ path: '/' }); // (its server and its browser; each phone is a page of its own, below)

// a phone's page on the harness's server: the device's size, user agent and touch screen, drawn at 1x (SwiftShader), the harness's routes
async function phone(device, at, ua = '') {
  const d = pw.devices[device]; if (!d) { bad.push(`no device "${device}" in this Playwright`); return null; }
  const ctx = await H.browser.newContext({ ...d, deviceScaleFactor: 1, userAgent: d.userAgent + ua }), page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(`${device}: ${e.message.slice(0, 200)}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' })); await page.route(/peerjs/, (r) => r.abort());
  await page.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* fine */ } });
  await page.goto(`http://127.0.0.1:${H.port}${at}`, { timeout: 120000 });
  await page.waitForFunction(() => typeof Game !== 'undefined' && typeof Touch !== 'undefined' && typeof R !== 'undefined' && R.renderer, null, { timeout: 120000 });
  const cdp = await ctx.newCDPSession(page), vp = page.viewportSize();
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id: id ?? 1, radiusX: 8, radiusY: 8, force: 1 })) });
  return { ctx, page, vp, touch, ev: (fn, a) => page.evaluate(fn, a) };
}
// a drag of n steps from (x0, y0) by (dx, dy); `keep` fingers stay down alongside it
async function drag(P, x0, y0, dx, dy, keep = [], id = 1) {
  await P.touch('touchStart', [...keep, [x0, y0, id]]);
  for (let i = 1; i <= 6; i++) await P.touch('touchMove', [...keep, [x0 + dx * i / 6, y0 + dy * i / 6, id]]);
}
const centre = (P, sel) => P.ev((s) => { const r = document.querySelector(s); if (!r) return null; const b = r.getBoundingClientRect(); return b.width ? [b.left + b.width / 2, b.top + b.height / 2] : null; }, sel);

try {
  // ── on its side ──
  for (const dev of SIDE) {
    const P = await phone(dev, '/'); if (!P) continue; const W = P.vp.width, Hh = P.vp.height, at = dev.replace(' landscape', '');
    await P.ev(async () => { await import('/dev/drive.js'); R.render = () => {}; });
    ok(await P.ev(() => Touch.on), `${at}: a phone is touch by itself`);
    for (const hero of ['vee', 'clyde']) for (const swap of [0, 1]) {
      const scheme = await P.ev(({ hero, swap }) => { Settings.set('tVee', hero === 'vee' ? swap : 0); Settings.set('tClyde', hero === 'clyde' ? swap : 0); Game.startPlayground(9); __run(0.4); Player.setHero(hero, true); Player.hp = Player.maxHp = 1e6; Touch.apply(); Touch.layout(); Touch.tick(0.016); __run(0.1); return Touch.scheme; }, { hero, swap });
      const tag = `${at} ${hero} ${scheme}`, live = await P.ev(() => !!document.querySelector('#touch.live'));
      if (!ok(live, `${tag}: the controls are up`)) continue;
      // 1. the stick: a thumb on the left, pushed up, held a second
      let p0 = await P.ev(() => [Player.x, Player.z]); await drag(P, W * 0.2, Hh * 0.7, 0, -55); await P.ev(() => __run(1));
      let p1 = await P.ev(() => [Player.x, Player.z]); await P.touch('touchEnd', []); await P.ev(() => __run(0.05));
      const m = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); ok(m > 1.5, `${tag}: the stick moved the hero ${m.toFixed(1)} m`);
      ok(await P.ev(() => !Touch.stick && Input.touchStick[0] === 0 && Input.touchStick[1] === 0), `${tag}: the stick let go`);
      // 2. two thumbs at once: moving, and Attack (Vee) or Fire (Clyde) on the right
      const a = await centre(P, '#touch .tb[data-a="attack"]');
      if (ok(!!a, `${tag}: an attack button`)) {
        const s0 = await P.ev(() => ({ p: [Player.x, Player.z], ammo: Player.gun ? Player.gun.ammo : null }));
        await drag(P, W * 0.2, Hh * 0.7, 0, -55); await P.touch('touchMove', [[W * 0.2, Hh * 0.7 - 55, 1], [a[0], a[1], 2]]);
        const hit = await P.ev(() => { let att = false; __run(0.6, () => { if (Player.state === 'attack' || Player.attack) att = true; return false; }); return att; });
        await P.touch('touchEnd', []); const s1 = await P.ev(() => { __run(0.3); return { p: [Player.x, Player.z], ammo: Player.gun ? Player.gun.ammo : null }; });
        const mv = Math.hypot(s1.p[0] - s0.p[0], s1.p[1] - s0.p[1]), fired = s0.ammo != null && s1.ammo < s0.ammo;
        ok(mv > 0.4 && (hit || fired), `${tag}: moving and ${hero === 'clyde' ? 'firing' : 'attacking'} at once (${mv.toFixed(1)} m, ${hit ? 'an attack' : fired ? 'a shot' : 'NOTHING'})`);
      }
      // 3. the camera: a drag on the right turns it
      const y0 = await P.ev(() => Cam.yaw); await drag(P, W * 0.7, Hh * 0.35, 140, 0); await P.ev(() => __run(0.2)); await P.touch('touchEnd', []);
      const dy = Math.abs(await P.ev(() => Cam.yaw) - y0); ok(dy > 0.1, `${tag}: a drag on the right turned the camera ${dy.toFixed(2)} rad`);
      // 4. Hook held: the swing's (or the meathook's) press arrives and lets go
      const hk = await centre(P, '#touch .tb[data-a="grapple"]');
      if (ok(!!hk, `${tag}: a Hook button`)) {
        await P.touch('touchStart', [[hk[0], hk[1], 3]]); const held = await P.ev(() => { __run(0.3); return !!Player.swingHeld || Player.state === 'meathook' || !!Player.grapple; });
        await P.touch('touchEnd', []); await P.ev(() => __run(0.6)); ok(held, `${tag}: holding Hook ${hero === 'clyde' ? 'throws the meathook' : 'swings'}`);
      }
      // 5. the swap: the other hero, a tap away (the Playground)
      const sw = await centre(P, '#touch .swap');
      if (ok(!!sw, `${tag}: the swap shows`)) { await P.touch('touchStart', [[sw[0], sw[1], 4]]); await P.touch('touchEnd', []); await P.ev(() => __run(0.1)); ok((await P.ev(() => Player.hero)) !== hero, `${tag}: the swap swapped`); }
    }
    ok(!(await P.ev(() => window.__errs.length)), `${at}: no errors in a frame`);
    await P.ctx.close();
  }
  // ── upright ──
  if (!only || UP.includes(only)) {
    // a stranger in Safari (the public site's behaviour: ?public), then the same inside Instagram's browser
    for (const [ua, who] of [['', 'Safari'], [INSTA, 'Instagram']]) {
      const P = await phone(UP, '/?public', ua); if (!P) continue;
      const r = await P.ev(() => { const el = document.getElementById('rotate'), cs = el && getComputedStyle(el); return { shown: !!cs && cs.display !== 'none', z: cs && +cs.zIndex, text: el ? el.innerText.replace(/\s+/g, ' ') : '', up: !!document.querySelector('#rotate [data-k="upright"]') }; });
      ok(r.shown, `upright in ${who}: the way out shows`); ok(r.z >= 10000, `upright in ${who}: nothing over it (z ${r.z})`); ok(!r.up, `upright in ${who}: no Play upright on the public site`);
      ok(who === 'Safari' ? /Portrait Orientation Lock/.test(r.text) : /Instagram's browser/.test(r.text) && /Copy link/i.test(r.text), `upright in ${who}: it says ${who === 'Safari' ? 'how to turn rotation lock off' : 'Instagram, and offers Copy link'}`);
      if (who === 'Instagram') { const c = await centre(P, '#rotate [data-k="copy"]'); if (c) { await P.touch('touchStart', [[c[0], c[1]]]); await P.touch('touchEnd', []); await P.page.waitForTimeout(400); }
        ok(/Copied|Press and hold/.test(await P.ev(() => document.querySelector('#rotate [data-k="copy"]').textContent)), 'upright in Instagram: Copy link answers'); }
      await P.ctx.close();
    }
    // Play upright (a dev host's: localhost): the button, then the stick in the lower left moves the hero
    const P = await phone(UP, '/');
    if (P) {
      const b = await centre(P, '#rotate [data-k="upright"]');
      if (ok(!!b, 'Play upright: offered on a dev host')) {
        await P.touch('touchStart', [[b[0], b[1]]]); await P.touch('touchEnd', []);
        await P.ev(async () => { await import('/dev/drive.js'); R.render = () => {}; Game.startPlayground(9); __run(0.4); Player.setHero('vee', true); Player.hp = Player.maxHp = 1e6; Touch.tick(0.016); __run(0.1); });
        const s = await P.ev(() => ({ up: Touch.isUp, hidden: getComputedStyle(document.getElementById('rotate')).display === 'none', fov: Cam.fovBase }));
        ok(s.up && s.hidden, 'Play upright: the way out steps aside'); ok(s.fov > 75, `Play upright: the view widened (${s.fov.toFixed(0)}° tall)`);
        const W = P.vp.width, Hh = P.vp.height, p0 = await P.ev(() => [Player.x, Player.z]); await drag(P, W * 0.25, Hh * 0.8, 0, -55); await P.ev(() => __run(1));
        const p1 = await P.ev(() => [Player.x, Player.z]); await P.touch('touchEnd', []); const m = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        ok(m > 1.5, `Play upright: the stick moved the hero ${m.toFixed(1)} m`);
        ok(!(await P.ev(() => window.__errs.length)), 'Play upright: no errors in a frame');
      }
      await P.ctx.close();
    }
  }
} catch (e) { bad.push('threw: ' + String(e && e.message || e).split('\n')[0].slice(0, 300)); }
finally { await H.close(); }
console.log(JSON.stringify({ ok: !bad.length && !errs.length, checks: checks.length, bad, errs: errs.slice(0, 6), sample: checks.slice(0, 4) }));
process.exit(bad.length || errs.length ? 1 : 0);
