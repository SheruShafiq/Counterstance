// FB-1164, a stalled ICE gathering under the harness: the host's and the guest's codes still come within net.js's fallback, and the link opens.
// The harness puts setTimeout on the game's clock (dev/harness.js), so net.js's 3.5 s fallback in Net.gathered never fired in a harnessed
// page; when gathering stalled under load, Net.host() waited forever at 0% CPU and held the check slot eight hours (HQ, 2026-10-30). Here
// the gathering never reports complete on either page (its state stuck at 'gathering', its event never heard); Net.wall keeps the real timer.
// Prints one JSON line; exits 1 on a failed step.
import {open} from './headless.mjs';
const P = [await open(), await open()], [H, G] = P, steps = {}, timed = async (p, ms) => { const t0 = Date.now(); const v = await Promise.race([p, new Promise((r) => setTimeout(() => r('__timeout'), ms))]); return [v, Date.now() - t0]; };
try {
  for (const h of P) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = [];
    const pr = RTCPeerConnection.prototype, add = pr.addEventListener; Object.defineProperty(pr, 'iceGatheringState', { get() { return 'gathering'; } });
    pr.addEventListener = function (t, f, o) { if (t === 'icegatheringstatechange') return; return add.call(this, t, f, o); }; });
  const [offer, tHost] = await timed(H.page.evaluate(() => Net.host()), 20000); steps.hostCodeComes = offer !== '__timeout' && tHost < 15000;
  const [answer, tJoin] = await timed(G.page.evaluate((c) => Net.join(c), offer), 20000); steps.guestCodeComes = answer !== '__timeout' && tJoin < 15000;
  await H.page.evaluate((c) => Net.accept(c), answer);
  steps.linkOpens = await Promise.all(P.map((h) => h.page.waitForFunction(() => Net.connected, null, { timeout: 30000 }).then(() => true, () => false))).then((a) => a.every(Boolean));
  const errors = await Promise.all(P.map((h) => h.page.evaluate(() => __errs)));
  console.log(JSON.stringify({ ...steps, ms: { host: tHost, join: tJoin }, errors }));
  if (Object.values(steps).some((x) => !x) || errors.some((e) => e && e.length)) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 2).join('\n')); process.exitCode = 1; }
finally { for (const h of P) await h.close(); process.exit(process.exitCode || 0); }
