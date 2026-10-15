// Two clients over a real local link: one wall carve, how many times each machine plays it (CS-239, 2026-10-14). Found reading the code
// for the impact system: the partner applies a carve (net.js 'dst') with nothing muting it, so the carve's own wall-break sound and shake
// were captured there and sent back, and both machines played every carve twice. Each carve should play once on each machine, and the
// wall come down on both.
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], bad = [], assert = (ok, text) => { (ok ? out : bad).push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(async () => {
    await import('/dev/drive.js'); R.render = () => {}; Net.ICE = [];
    const say = Sound.say; window.__wb = 0; window.__br = 0; Sound.say = function (n, ...a) { if (n === 'wallBreak') window.__wb++; if (/^break_/.test(n)) window.__br++; return say.call(this, n, ...a); }; // (counts the replayed ones too: a replay calls Sound.say by name)
  });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer);
  await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  await H.page.evaluate(() => { Game.startPlayground(4); __run(0.3); });
  await G.page.waitForFunction(() => Game.mode === 'playground' && Game.state === 'play');
  const step = async (n = 4) => { for (let i = 0; i < n; i++) { await H.page.evaluate(() => __run(0.1)); await G.page.evaluate(() => __run(0.1)); } };
  await step();
  const wall = () => { const W = Destruct.list.find((b) => Math.abs((b.x0 + b.x1) / 2 - 10) < 0.5 && Math.abs((b.z0 + b.z1) / 2 + 40) < 0.5); return W ? [(W.x0 + W.x1) / 2, (W.z0 + W.z1) / 2, W.z1] : null; };
  const w = await H.page.evaluate(wall); assert(!!w, 'the 9 m wall is there');
  if (w) {
    for (const h of [H, G]) await h.page.evaluate(() => { window.__wb = 0; });
    await H.page.evaluate(([x, , z1]) => Destruct.hit(x, 1, z1 + 0.6, 1.6, 6), w); await step(8);
    const [hb, gb] = await Promise.all([H.page.evaluate(() => window.__wb), G.page.evaluate(() => window.__wb)]);
    const [hs, gs] = await Promise.all([H.page.evaluate(([x, z]) => World.solidAt(x, 4, z), w), G.page.evaluate(([x, z]) => World.solidAt(x, 4, z), w)]);
    assert(!hs && !gs, `the wall came down on both (host ${hs ? 'STANDING' : 'down'}, guest ${gs ? 'STANDING' : 'down'})`);
    assert(hb === 1, `the host played its carve's wall break ${hb} time(s)`); assert(gb === 1, `the guest played it ${gb} time(s)`);
  }
  // a prop broken on the host: gone on both, its sound once on each
  await G.page.evaluate(() => { window.__br = 0; });
  const id = await H.page.evaluate(() => { const b = Breakables.list.find((q) => q.alive); window.__br = 0; if (!b) return null; Breakables.breakIt(b, 0, 1, false, true); return b.id; });
  if (id != null) { await step(6); const [hp, gp, gAlive] = await Promise.all([H.page.evaluate(() => window.__br), G.page.evaluate(() => window.__br), G.page.evaluate((i) => { const b = Breakables.list.find((q) => q.id === i); return !!(b && b.alive); }, id)]);
    assert(!gAlive, 'the prop broke on the guest too'); assert(hp === 1 && gp === 1, `a prop's break sound: host ${hp}, guest ${gp} (once each)`); }
  const errs = await Promise.all([H.page.evaluate(() => __errs), G.page.evaluate(() => __errs)]);
  assert(errs.every((e) => e.length === 0), 'no frame errors on either client');
  console.log(JSON.stringify({ ok: !bad.length, checks: out, bad }, null, 2));
} finally { await H.close(); await G.close(); }
