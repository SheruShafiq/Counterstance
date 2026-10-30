// Dev-only: the service worker's four promises (sw.js, CS-055; HQ, 2026-10-29), in a real browser through the harness's door:
//   1. online, a fresh push shows on the next open (network first: a file changed on the server is what the page gets, not the copy);
//   2. after one visit, the game starts with the network off (the last copies);
//   3. a new build's worker (another sw.js?b=) takes over and deletes the old build's cache;
//   4. the kill switch (?nosw) unregisters it and empties its cache.
// The harness serves http://127.0.0.1, where main.js never registers the worker (https only), so the script registers it by hand, with a
// build id of its own. A "push" is a marker the server answers (a route on the browser's context, which a worker's own requests go
// through), switched from one value to another.
//   node dev/sw-check.mjs
import { open } from './headless.mjs';
const H = await open({ path: '/index.html' }), page = H.page, ctx = page.context(), out = {}, fail = [];
let marker = 'push-1';
try {
  await ctx.route((u) => u.pathname === '/sw-marker.txt', (route) => route.fulfill({ body: marker, contentType: 'text/plain', headers: { 'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin' } }));
  await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'title', null, { timeout: 60000 });
  await page.evaluate(async () => { const r = await navigator.serviceWorker.register('/sw.js?b=swcheck-1'); await navigator.serviceWorker.ready; return r.scope; });
  await page.reload(); await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 }); // (the second open: the worker answers)
  await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'title', null, { timeout: 60000 });
  const read = () => page.evaluate(() => fetch('/sw-marker.txt').then((r) => r.text()));
  out.first = await read();
  // 1. a push: the server's answer changes; the page, online, gets the new one
  marker = 'push-2'; out.afterPush = await read(); if (out.afterPush !== 'push-2') fail.push(`online after a push the page got "${out.afterPush}", not the push`);
  await page.reload(); await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'title', null, { timeout: 60000 });
  out.cached = await page.evaluate(async () => { const ks = await caches.keys(), c = ks.length ? await caches.open(ks[0]) : null; return { caches: ks, files: c ? (await c.keys()).length : 0 }; });
  // 2. no network: the game starts from the last copies
  await ctx.setOffline(true); const t0 = Date.now();
  await page.reload().catch(() => {});
  try { await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'title', null, { timeout: 60000 }); out.offlineStartMs = Date.now() - t0; out.offlineMarker = await read().catch((e) => 'failed: ' + e.message); }
  catch (e) { fail.push('offline, the game did not start: ' + e.message.split('\n')[0]); }
  await ctx.setOffline(false);
  // 3. a new build: its worker takes over, the old build's copies go
  out.newBuild = await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js?b=swcheck-2'); for (let i = 0; i < 50; i++) { const ks = await caches.keys(); if (!ks.includes('cs-swcheck-1') && navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL.includes('swcheck-2')) break; await new Promise((r) => setTimeout(r, 100)); } await fetch('/sw-marker.txt'); return { controller: navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL.replace(/^.*sw/, 'sw'), caches: await caches.keys() }; });
  if (out.newBuild.caches.includes('cs-swcheck-1') || !/swcheck-2/.test(out.newBuild.controller || '')) fail.push(`a new build: ${JSON.stringify(out.newBuild)}`);
  // 4. the kill switch
  await page.goto(page.url().replace(/[?#].*$/, '') + '?nosw'); await page.waitForTimeout(1500);
  out.afterKill = await page.evaluate(async () => ({ workers: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length }));
  if (out.afterKill.workers || out.afterKill.caches) fail.push(`after ?nosw: ${out.afterKill.workers} worker(s), ${out.afterKill.caches} cache(s) left`);
  out.errs = H.errs.slice(0, 4);
} catch (e) { fail.push('threw: ' + String(e && e.message || e).split('\n')[0]); }
finally { await H.close(); }
console.log(JSON.stringify({ ok: !fail.length, fail, ...out }, null, 1));
process.exit(fail.length ? 1 : 0);
