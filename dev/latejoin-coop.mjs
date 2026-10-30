// A partner joining a solo campaign mid-chapter, over a real local WebRTC link: the host alone at the club's reunion (stage 2) with the
// stand-in partner the desk brings by default (bot.js), then the guest connects. The link stays up, the guest stays the guest and gets the
// host's enemies (2026-10-30: Bot.stop left whatever link was up, so the stand-in going took the real partner's link with it the frame it
// opened, and each machine went on hosting a stand-in of its own: the guest's club empty, no reunion, no enemies)
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; Settings.set('storyPrologue', true); });
  const step = async (n = 3, dt = 0.1) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); } };
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87420, explore: false, serial: 0 }); });
  // the stand-in boots in its own frame on the wall clock (about 6 s, longer in a loaded check): stepped until it has linked, 60 s at most (the
  // story lane, 2026-10-30: thirty stepped frames in a landing's check found it not yet linked, [false,false,6], where alone it was)
  for (let t0 = Date.now(), i = 0; Date.now() - t0 < 60000 && (i < 30 || !(await H.page.evaluate(() => Net.connected && !!Net.local))); i++) { await H.page.evaluate(() => __run(0.1)); if (i >= 30) await new Promise((r) => setTimeout(r, 100)); }
  const alone = await H.page.evaluate(() => [Net.connected, !!Net.local, Enemies.list.filter((e) => e.alive).length]);
  assert(alone[0] && alone[1] && alone[2] > 0, `the host alone at the reunion, its stand-in linked inside the page (${JSON.stringify(alone)})`);
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  await step(40, 0.1);
  const read = (h) => h.page.evaluate(() => ({ role: Net.role, local: !!Net.local, connected: Net.connected, place: Campaign.place, stage: Campaign.stage, alive: Enemies.list.filter((e) => e.alive).length, remote: Enemies.list.filter((e) => e.alive && e.remote).length }));
  const [h, g] = [await read(H), await read(G)];
  assert(h.role === 'host' && g.role === 'guest' && !h.local && !g.local && h.connected && g.connected, `the real link kept after the stand-in goes: host ${h.role}, guest ${g.role}, neither inside its page`);
  assert(g.place === 'club' && g.stage === 2 && g.alive > 0 && g.remote === g.alive && Math.abs(g.alive - h.alive) <= 1, `the guest at the reunion with the host's enemies (host ${h.alive}, guest ${g.alive}, all the host's)`);
  // the reunion on both machines (HQ, 2026-10-30): the guest walked to the host, both reach "met", no stand-in left on either (club.js duo)
  const hp = await H.page.evaluate(() => [Player.x, Player.z]); await G.page.evaluate(([x, z]) => { Player.x = x + 1.2; Player.z = z; }, hp); await step(30, 0.1);
  const ph = (h) => h.page.evaluate(() => { const A = Club.scene && Club.scene.sp; return [A ? A.ph : null, !!(A && A.mate)]; }), [hr, gr] = [await ph(H), await ph(G)], on = (r) => ['met', 'down', 'up'].includes(r[0]) && !r[1];
  assert(on(hr) && on(gr), `the reunion met on both machines, no stand-in on either (host ${JSON.stringify(hr)}, guest ${JSON.stringify(gr)})`);
  const errs = await Promise.all([H.page.evaluate(() => __errs), G.page.evaluate(() => __errs)]);
  assert(errs.every((e) => e.length === 0), 'no frame errors on either client' + (errs.flat()[0] ? ': ' + errs.flat()[0].slice(0, 300) : ''));
  console.log(JSON.stringify({ ok: true, checks: out }, null, 2));
} catch (e) { console.log(JSON.stringify({ ok: false, errors: [[String(e.message)]], passed: out }, null, 2)); } // (check.mjs shows errors[0][0])
finally { await H.close(); await G.close(); }
