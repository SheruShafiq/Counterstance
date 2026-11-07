// FB-1170, the story's exits walked through, never pressed (the user, 2026-10-30: "Not enjoying the whole hold F to enter a new zone, it
// should all transition seemlessly into eacohter"), over a real local link: the host alone in the chapel's doorway goes nowhere and is told
// the other is coming, the guest away is told where the host waits; the guest steps in and both arrive on the Long Streets with no key pressed
// on either machine; then the street's doorway into the club the same way (the second place's exit: a fade that ran below zero once kept
// it shut). Nobody presses F anywhere. Prints one JSON line; exits 1 on a failed step.
import { open } from './headless.mjs';
const H = await open(), G = await open(), P = [H, G], steps = {};
try {
  for (const h of P) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all(P.map((h) => h.page.waitForFunction(() => Net.connected)));
  await H.page.evaluate(() => { Campaign.start(); __run(0.15); }); await G.page.waitForFunction(() => Game.mode === 'campaign');
  const step = async (n = 3) => { for (let i = 0; i < n; i++) { await H.page.evaluate(() => __run(0.1)); await G.page.evaluate(() => __run(0.1)); } };
  const at = (h, dx, dz) => h.page.evaluate(([dx, dz]) => { const e = Campaign.def.exit; Player.x = e[0] + dx; Player.z = e[1] + dz; Player.y = World.groundAt(Player.x, Player.z, 3); Player.vx = Player.vz = 0; }, [dx, dz]);
  const place = () => Promise.all(P.map((h) => h.page.evaluate(() => Campaign.place)));
  for (const h of P) await h.page.evaluate(() => { window.__uses = 0; const u = Campaign.use.bind(Campaign); Campaign.use = function () { if (!Campaign.passT && Input.held('use')) __uses++; return u(); }; });
  await step();
  // the host in the doorway, the guest 20 m back: nobody moves, the host hears the other is coming, the guest where the host waits
  await at(H, 0, -0.5); await at(G, 0, 20); await step(15);
  steps.aloneWaits = (await place()).every((p) => p === 'chapel');
  const lines = await Promise.all(P.map((h) => h.page.evaluate(() => Campaign.waitText || '')));
  steps.softLines = /on the way/.test(lines[0]) && /at the way out/.test(lines[1]); if (!steps.softLines) console.error('lines', lines);
  steps.noButton = await H.page.evaluate(() => { const b = document.querySelector('#campaign-hud .cp-action'); return !b || b.hidden; });
  // the guest steps in: both arrive, no key
  await at(G, 1, -0.5); let p = []; for (let i = 0; i < 20 && !(p = await place()).every((x) => x === 'approach'); i++) await step(2);
  steps.bothThrough = p.every((x) => x === 'approach'); if (!steps.bothThrough) console.error('chapel → ', p);
  // the street's doorway into the club, the same (the second exit in a row); on Day 1 it is the club's vestibule now, walked through with no
  // fade (docs/SEAMLESS.md; dev/seam-coop.mjs walks it), so the doorway leg runs only where the street has no seam
  const seam = await H.page.evaluate(() => !!TownArt.seamA);
  if (!seam) { await step(10); await at(H, 0, -0.5); await at(G, -1, -0.5); for (let i = 0; i < 20 && !(p = await place()).every((x) => x === 'club'); i++) await step(2);
  steps.secondExitToo = p.every((x) => x === 'club'); if (!steps.secondExitToo) console.error('approach → ', p); } else steps.secondExitToo = 'seam';
  steps.noPress = (await Promise.all(P.map((h) => h.page.evaluate(() => __uses)))).every((n) => n === 0);
  steps.fadeLifts = (await Promise.all(P.map(async (h) => { await step(10); return h.page.evaluate(() => { const f = document.getElementById('cp-fade'); return !f || +f.style.opacity < 0.05; }); }))).every(Boolean);
  const errors = await Promise.all(P.map((h) => h.page.evaluate(() => __errs)));
  console.log(JSON.stringify({ ...steps, lines, errors }));
  if (Object.values(steps).some((x) => !x) || errors.some((e) => e && e.length)) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 2).join('\n')); process.exitCode = 1; }
finally { for (const h of P) await h.close(); }
