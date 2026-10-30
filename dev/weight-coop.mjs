// Dev-only: the story HUD's Weight in co-op (CS-026, HQ 2026-10-30: "co-op with both heroes at different Weights"): the host Vee at Weight 6,
// the guest Clyde at 16, both in the campaign's fight; each machine's frame, each rim reading its own hero's and the partner's Weight.
//   node dev/weight-coop.mjs → dev/shots/weight_coop_host.png, _guest.png; the rims' colours as JSON
import { open } from './headless.mjs';
const H = await open({ gpu: true, w: 1280, h: 720 }), G = await open({ gpu: true, w: 1280, h: 720 }); let res = null;
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); Net.ICE = []; Settings.v.partner = false; Settings.set('storyHud', 'body'); Settings.set('perfHud', false); });
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  for (const [h, x] of [[H, 'vee'], [G, 'clyde']]) await h.page.evaluate((x) => { Settings.set('hero', x); Player.setHero(x, true); }, x);
  const step = async (n, dt = 0.1) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); } };
  await H.page.evaluate(() => { __cam(null); Campaign.start({ v: 1, explore: false, serial: 0, place: 'approach', stage: 0, clock: 86400 }); }); await step(10);
  await H.page.evaluate(() => { const e = Enemies.spawn('ronin', 0, 144, { spawn: 'none' }); e.cooldown = 99; e.ai = false; e.hp = e.maxHp = 1e5; });
  for (const [h, x, w] of [[H, -0.9, 6], [G, 0.9, 16]]) await h.page.evaluate(([x, w]) => { const P = Player; P.x = x; P.z = 150; P.y = World.groundAt(x, 150); P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.12; Combat.debt = w; Game.banner = null; }, [x, w]);
  await step(12);
  const read = (h) => h.page.evaluate(() => { Diegetic.before(); const hex = (f) => f && f.mats ? '#' + f.mats[0].uniforms.uRim.value.getHexString() : null, o = { me: hex(Player.fig), partner: hex(Partner.fig), partnerW: Partner.net && Partner.net.w, on: Diegetic.on(), fighting: Diegetic.fighting() }; Diegetic.after(); return o; });
  res = { host: await read(H), guest: await read(G) };
  await H.page.screenshot({ path: 'dev/shots/weight_coop_host.png' }); await G.page.screenshot({ path: 'dev/shots/weight_coop_guest.png' });
} catch (e) { res = { threw: String(e && e.stack || e).slice(0, 600) }; }
finally { await H.close(); await G.close(); }
console.log(JSON.stringify(res, null, 1));
