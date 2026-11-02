// The club's arm at 00:17 in co-op over a real local link (HQ, 2026-11-02, from the playthrough lane's co-op first hour: the dark left the two
// 30 m apart, the line said across the room, the arm never offered, torn by the clock). Host Vee, guest Clyde: through the dance and the bar
// to 00:17; when the arm's beat comes the two are put 30 m apart (the host up on a balcony); 10 s: no line, no tear, "Find ..." on both; then
// the guest comes to her: the line on both, the arm offered, and the crowd's 7 s from that moment, torn on both. Prints one JSON line; exits
// 1 on a failed step.   node dev/tools/slot.mjs -- node dev/club-arm-coop.mjs
import { open } from './headless.mjs';
const LIMIT = setTimeout(() => { console.log(JSON.stringify({ ok: false, error: 'the run passed 20 minutes' })); process.exit(1); }, 20 * 60e3);
const SHOTS = process.argv.includes('--shots'), H = await open(SHOTS ? { w: 1280, h: 720, gpu: true } : {}), G = await open(SHOTS ? { w: 1280, h: 720, gpu: true } : {}), P = [H, G], steps = {}, info = {};
try {
  for (const h of P) await h.page.evaluate(async () => { await import('/dev/drive.js'); window.__r0 = R.render; R.render = () => {}; Net.ICE = []; });
  await H.page.evaluate(() => { Settings.set('hero', 'vee'); Player.setHero('vee', true); }); await G.page.evaluate(() => { Settings.set('hero', 'clyde'); Player.setHero('clyde', true); });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all(P.map((h) => h.page.waitForFunction(() => Net.connected)));
  const step = async (n = 3, dt = 0.25) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); } };
  const at = (h, x, z, y = 0) => h.page.evaluate(([x, z, y]) => { Player.x = x; Player.z = z; Player.y = y || World.groundAt(x, z, 1.2); Player.vx = Player.vz = 0; }, [x, z, y]);
  for (const h of P) await h.page.evaluate(() => { const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; Player.iframes = 1e9; });
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); }); await step(8);
  await at(H, -1, 4); await at(G, 1, 4); await step(4);
  for (const h of P) { await h.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await h.page.evaluate(() => hold('KeyF', false)); await step(2); }
  await H.page.evaluate(() => { Club.scene.danceT = 19; Club.scene.cupT = 99; }); await G.page.evaluate(() => { Club.scene.cupT = 99; }); await step(6);
  await step(30); await at(H, -1, -22); await at(G, 1, -22); await step(3);
  for (const h of P) { await h.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await h.page.evaluate(() => hold('KeyF', false)); await step(2); }
  const A = (h) => h.page.evaluate(() => { const S = Club.scene, a = S && S.sp; return { stage: Campaign.stage, mid: !!(S && S.mid), ph: a && a.ph, reach: !!(a && a.reach), metT: a && a.metT, t: a && +a.t.toFixed(1), line: (Dialogue.asides || []).some((q) => /Don't let go/.test(q.text)), offer: Dialogue.offers.some((q) => q.id === 'arm'), obj: Campaign.objective() }; });
  // the dark comes (00:17); while it's dark the two are put 30 m apart (the host up on the balcony's side), as the playthrough found them
  for (let g = 0; g < 80 && !(await G.page.evaluate(() => !!(Club.scene && Club.scene.mid))); g++) await step(1);
  const apart = async () => { await at(H, -14, 6, 5); await at(G, 14, -20); }; await apart();
  for (let g = 0; g < 80 && !(await Promise.all(P.map(A))).every((s) => s.ph === 'arm'); g++) { await apart(); await step(1); } await apart(); await step(1); info.arm0 = await Promise.all(P.map(A)); steps.armBoth = info.arm0.every((s) => s.ph === 'arm');
  let lineEarly = false; for (let i = 0; i < 40; i++) { await apart(); await step(1); const s = await Promise.all(P.map(A)); lineEarly ||= s.some((q) => q.line); }
  info.apart = await Promise.all(P.map(A)); steps.waitedApart = info.apart.every((s) => s.ph === 'arm' && s.reach) && !lineEarly; steps.findBoth = info.apart.every((s) => /^Find /.test(s.obj));
  // the guest comes to her
  await at(H, -4, 4); await at(G, -2.5, 4.5); await step(2); info.met = await Promise.all(P.map(A));
  // (--shots: each machine's frame as they meet)
  if (SHOTS) for (const [h, k] of [[H, 'host'], [G, 'guest']]) { await h.page.evaluate(() => { if (typeof WhatsNew !== 'undefined' && WhatsNew.close) WhatsNew.close(); const n = document.getElementById('news'); if (n) n.hidden = true; R.render = window.__r0; __run(0.1); Game.draw && Game.draw(0); }); await h.page.screenshot({ path: `dev/shots/club_arm_coop_${k}.png` }); await h.page.evaluate(() => { R.render = () => {}; }); }
  steps.lineOnMeeting = info.met.every((s) => !s.reach && s.line);
  for (let i = 0; i < 40 && !(await Promise.all(P.map(A))).every((s) => s.ph !== 'arm'); i++) await step(1); info.torn = await Promise.all(P.map(A)); steps.tornAfterMeeting = info.torn.every((s) => s.ph === 'torn' || s.ph === 'find');
  const errors = await Promise.all(P.map((h) => h.page.evaluate(() => __errs))); steps.noErrors = errors.every((e) => !e.length);
  console.log(JSON.stringify({ ...steps, info, errors })); if (!Object.values(steps).every(Boolean)) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 3).join('\n')); process.exitCode = 1; }
clearTimeout(LIMIT); process.exit();
