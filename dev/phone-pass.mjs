// The week's new work by touch on a phone (CS-119; HQ, 2026-10-29: "a phone pass over everything that landed this week, played by touch at
// 852x393 ... none of these have been tried by touch yet"). Chromium as an iPhone 15 Pro on its side, every press a real touch (CDP
// Input.dispatchTouchEvent, the browser's own gesture handling), each item set up by the game's own calls (a saved clock, a scene's phase)
// and then played only by fingers: the story's holds (the barricade, the plug-in as both heroes, the roof's "Give me your hand" and Clyde's
// own climb, the garage's serve), the place cards, Vee's grapple (HOOK held, then released), the ability wheel opened from its button, and the
// co-op synergy's words at play distance. A row per item (works by touch or not, and what's wrong) and a shot of each.
//   node dev/phone-pass.mjs [--only barricade,plug,...] → dev/shots/pp_<item>.png, dev/shots/pp_report.json
// Heavy (one phone page for a few minutes): through node dev/tools/slot.mjs when a check may be running.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SHOTS = path.join(HERE, 'shots');
const { playwright, serve } = await import(path.join(HERE, 'headless.mjs'));
const { chromium, devices } = playwright();
const ONLY = (() => { const i = process.argv.indexOf('--only'); return i > 0 ? new Set(process.argv[i + 1].split(',')) : null; })();
const url = process.env.URL || 'http://localhost:8765/', TAG = process.env.TAG || 'now';
const b = await chromium.launch({ headless: true, args: ['--mute-audio', '--disable-features=AudioServiceOutOfProcess', '--disable-blink-features=AutomationControlled', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), rows = [];
const run = async (name, hero, fn) => {
  if (ONLY && !ONLY.has(name)) return;
  const ctx = await b.newContext({ ...devices['iPhone 15 Pro landscape'], deviceScaleFactor: 1, viewport: { width: 852, height: 393 } }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), errs = [];
  await page.addInitScript(() => { try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* blocked */ } });
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const ev = (f, a) => page.evaluate(f, a), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id: id || 1, radiusX: 8, radiusY: 8, force: 1 })) });
  const until = async (f, secs = 20, a) => { const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { if (await ev(f, a)) return true; await sleep(200); } return !!(await ev(f, a)); };
  // a finger held on a point for secs (css px), or on the dialogue's box (the HUD's canvas: the page's own touch handler reads it)
  const holdAt = async (x, y, secs) => { await touch('touchStart', [[x, y]]); await sleep(secs * 1000); await touch('touchEnd', []); };
  const boxAt = () => ev(() => { const B = Dialogue.box; return B ? [(B.x + B.w / 2) / DPR, (B.y + B.h / 2) / DPR] : null; });
  // held until done() is true in the page, up to 40 s of wall clock: a loaded Mac starves the page and its frames clamp dt, so a hold timed
  // on the wall clock fell short in game time (2026-10-29: 4 s of finger was 0.2 s of hold beside a running check); without done, secs
  const holdBox = async (secs, done) => { const p = await boxAt(); if (!p) return false; if (!done) { await holdAt(p[0], p[1], secs); return true; }
    await touch('touchStart', [[p[0], p[1]]]); const t0 = Date.now(); while (Date.now() - t0 < Math.max(secs * 1000, 40000) && !(await ev(done))) await sleep(150); await touch('touchEnd', []); return true; };
  const btn = (a) => ev((k) => { const e = document.querySelector(`#touch .tb[data-a="${k}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, a);
  const shot = (n) => page.screenshot({ path: path.join(SHOTS, `pp_${n}.png`) });
  const row = { item: name, hero, touch: null, wrong: [], data: {} };
  try {
    await page.goto(url + `#playground/1/${hero}`, { timeout: 180000 });
    await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'play' && typeof Touch !== 'undefined' && Touch.on, null, { timeout: 240000, polling: 500 });
    await ev((h) => { if (typeof WhatsNew !== 'undefined') WhatsNew.close(); Settings.set('hero', h); Player.setHero(h, true); Gfx.pixelRatio = () => 0.5; Gfx.applyRes(); }, hero);
    await fn({ ev, until, holdAt, holdBox, boxAt, btn, shot, touch, row, page });
  } catch (e) { row.touch = false; row.wrong.push('threw: ' + String(e.message || e).slice(0, 200)); }
  row.errors = errs.slice(0, 3); if (errs.length) row.wrong.push(`${errs.length} page error(s)`);
  rows.push(row); console.log(JSON.stringify(row)); await ctx.close();
};
const start = (ev, save) => ev((s) => { Campaign.start(s); }, save);

// ── the story's holds ──
await run('barricade', 'vee', async ({ ev, until, holdBox, shot, row }) => {
  await start(ev, { v: 1, place: 'home', stage: 5, clock: 164700, explore: false, serial: 0 }); await until(() => Day2.scene && Day2.scene.f.ph === 'free', 20);
  await ev(() => { Player.x = 1.5; Player.z = 21.2; Player.y = 0; });
  const offered = await until(() => Dialogue.offerOn && Dialogue.offerOn.id === 'barricade', 8); row.data.offered = offered; row.data.dbg = await ev(() => ({ p: [+Player.x.toFixed(1), +Player.z.toFixed(1)], ph: Day2.scene.f.ph, barOffer: Day2.scene.f.barOffer, offers: Dialogue.offers.map((o) => o.id), on: Dialogue.offerOn && Dialogue.offerOn.id, state: Game.state })); await shot('barricade_offer');
  if (offered) await holdBox(1.4, () => Day2.scene && Day2.scene.f.ph === 'wait'); row.touch = await until(() => Day2.scene && Day2.scene.f.ph === 'wait', 4); await shot('barricade_after');
  if (!offered) row.wrong.push('no BARRICADE offer at the door'); else if (!row.touch) row.wrong.push('the box held: the wait did not begin');
});
for (const hero of ['clyde', 'vee']) await run('plug', hero, async ({ ev, until, holdBox, shot, row }) => {
  await start(ev, { v: 1, place: 'home', stage: 5, clock: 160800, explore: false, serial: 0 }); await until(() => !!Day2.scene, 20);
  // the story brings the stand-in home: its link first, so the plug's phase reaches it (it holds when its host holds: bot.js)
  row.data.standIn = await until(() => Net.connected && Partner.here, 60); await ev(() => Day2.clockPh(Day2.scene, 'plug')); const acted = await until(() => !!Dialogue.act, 6); row.data.label = await ev(() => Dialogue.act && Dialogue.act.label); await shot(`plug_${hero}`);
  if (acted) await holdBox(4.2, () => !!Day2.scene.f.plugged); row.touch = await until(() => !!Day2.scene.f.plugged, 3); row.data.prog = await ev(() => +Day2.scene.f.prog.toFixed(2)); row.data.net = await ev(() => ({ connected: Net.connected, local: !!Net.local, label: Dialogue.act && Dialogue.act.label, held: Dialogue.held(), touchHold: Dialogue.touchHold })); await shot(`plug_${hero}_after`);
  if (!acted) row.wrong.push('no hold box at the plug-in'); else if (!row.touch) row.wrong.push(`held: progress ${row.data.prog}, not plugged`);
});
await run('roof-hand', 'vee', async ({ ev, until, holdBox, shot, row }) => {
  await start(ev, { v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); await until(() => typeof Rooftop !== 'undefined' && !!Rooftop.scene, 20); await new Promise((r) => setTimeout(r, 3000));
  row.data.standIn = await until(() => !!Rooftop.clyde(), 60); // (solo as Vee the story brings the stand-in Clyde: wait for him)
  await ev(() => { PG.invulnerable = true; Player.hp = Player.maxHp; const C = Rooftop.clyde(); C.x = 4; C.z = 0.6; C.y = 8; }); await new Promise((r) => setTimeout(r, 200));
  await ev(() => Rooftop.giveWay(Rooftop.scene)); await new Promise((r) => setTimeout(r, 900));
  await ev(() => { const H = Rooftop.scene.f.hang; Player.x = H.x + 0.4; Player.z = H.z + 1.3; Player.yaw = Math.PI; });
  const offered = await until(() => Dialogue.offerOn && Dialogue.offerOn.id === 'hand', 6); row.data.offered = offered; await shot('roof_hand_offer');
  if (offered) await holdBox(2.0, () => !Rooftop.scene.f.hang); row.touch = await until(() => !Rooftop.scene.f.hang, 4); await shot('roof_hand_after');
  if (!offered) row.wrong.push('no GIVE ME YOUR HAND offer beside the hang'); else if (!row.touch) row.wrong.push('held 2 s: still hanging');
});
await run('roof-climb', 'clyde', async ({ ev, until, shot, row }) => {
  await start(ev, { v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); await until(() => typeof Rooftop !== 'undefined' && !!Rooftop.scene, 20); await new Promise((r) => setTimeout(r, 3000));
  await ev(() => { PG.invulnerable = true; Player.hp = Player.maxHp; Player.x = 4; Player.z = 0.6; Player.y = 8; }); await new Promise((r) => setTimeout(r, 200));
  await ev(() => Rooftop.giveWay(Rooftop.scene)); const hung = await until(() => !!Rooftop.scene.f.hang, 3); row.data.hung = hung; await shot('roof_climb_hang');
  const t0 = Date.now(); const out = await until(() => !Rooftop.scene.f.hang, 14); row.data.secs = +((Date.now() - t0) / 1000).toFixed(1); row.touch = hung && out; await shot('roof_climb_out');
  if (!hung) row.wrong.push('the floor gave way but Clyde did not hang'); else if (!out) row.wrong.push('no climb out within 14 s');
});
await run('serve', 'clyde', async ({ ev, until, holdBox, shot, row }) => {
  await start(ev, { v: 1, place: 'home', stage: 5, clock: 120600, explore: false, serial: 0 }); await until(() => !!Day2.scene, 20);
  await ev(() => { Player.x = 5.2; Player.z = 7; Player.y = 0; Player.yaw = Math.PI; Cam.yaw = 0; });
  await until(() => Day2.scene.f.cur && Day2.scene.f.cur.ph === 'wait', 40); await ev(() => { const w = Day2.scene.f.cur.w; Player.x = w.x; Player.z = w.z + 3; Player.yaw = Math.PI; Cam.yaw = 0; }); // (across the counter from the customer, where a player walks to)
  const offered = await until(() => Dialogue.offerOn && Dialogue.offerOn.id === 'serve', 10); row.data.label = await ev(() => Dialogue.offerOn && Dialogue.offerOn.label); await shot('serve_offer');
  if (offered) await holdBox(1.2, () => !!Dialogue.cur); row.touch = await until(() => !!Dialogue.cur, 4); await shot('serve_talk');
  if (row.touch) { const i0 = await ev(() => (window.__i0 = Dialogue.cur.i)); await holdBox(0.8, () => !Dialogue.cur || Dialogue.cur.i !== window.__i0); row.data.lineOn = await until((i) => !Dialogue.cur || Dialogue.cur.i > i, 3, i0); if (!row.data.lineOn) row.wrong.push('the talk did not go on with the box held'); }
  if (!offered) row.wrong.push('no SERVE offer at the counter in 30 s'); else if (!row.touch) row.wrong.push('held 1.2 s: no talk');
});
// ── the place cards at phone size ──
await run('cards', 'vee', async ({ ev, until, shot, row }) => {
  const seen = [];
  for (const place of ['chapel', 'club', 'home', 'ring', 'roof']) {
    await start(ev, { v: 1, place, stage: place === 'chapel' ? 0 : 5, clock: { chapel: 86220, club: 87420, home: 108120, ring: 151200, roof: 173820 }[place], explore: false, serial: 0 });
    await new Promise((r) => setTimeout(r, 1200)); await shot(`card_${place}`); seen.push(place);
  }
  row.data.places = seen; row.touch = true; row.wrong.push('judged by eye from the shots: pp_card_*.png');
});
// ── the top of the screen on arrival (HQ, 2026-10-29: "the HUD's top panels cover the signs at the top of the frame: the port's departures
// board and the place banners"): each place as it opens, no fight yet; TAG=before|after names the shots
await run('tophud', 'vee', async ({ ev, until, shot, row }) => {
  for (const place of ['port', 'chapel', 'club', 'line']) { await ev((p) => { Campaign.start({ v: 1, place: p, stage: 5, clock: 100000, explore: true, serial: 0 }); }, place); await new Promise((r) => setTimeout(r, 1200)); await shot(`top_${place}_${TAG}_card`); await until(() => !Game.banner, 25); await new Promise((r) => setTimeout(r, 900)); await shot(`top_${place}_${TAG}`); row.data[place] = await ev(() => ({ fight: HUD.iFighting ? HUD.iFighting() : null, streak: Combat.streak, tier: Combat.tier, near: Enemies.list.filter((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 20).length })); }
  row.touch = true; row.wrong.push('judged by eye: pp_top_*.png');
});
// ── Vee's grapple by touch (HOOK held: aim, release: fire; the ODM gear is gone, FB-1161, 2026-10-29) ──
await run('hook', 'vee', async ({ ev, btn, touch, shot, row }) => {
  await ev(() => { PG.invulnerable = true; Cam.pitch = -0.15; window.__seen = { aim: false, hook: false, grapple: false }; window.__w = setInterval(() => { const s = window.__seen; s.aim = s.aim || !!Player.aiming; s.hook = s.hook || !!Player.hook; s.grapple = s.grapple || !!Player.grapple; }, 16); });
  await new Promise((r) => setTimeout(r, 1500));
  const g = await btn('grapple'); row.data.buttons = { hook: !!g };
  if (!g) { row.touch = false; row.wrong.push('no HOOK button'); return; }
  const p0 = await ev(() => [Player.x, Player.y, Player.z]);
  await touch('touchStart', [[g[0], g[1], 1]]); await new Promise((r) => setTimeout(r, 600)); await shot('hook_aim'); await touch('touchEnd', []);
  await new Promise((r) => setTimeout(r, 900)); await shot('hook_flight');
  const after = await ev((p) => { clearInterval(window.__w); return { ...window.__seen, moved: +Math.hypot(Player.x - p[0], Player.y - p[1], Player.z - p[2]).toFixed(2) }; }, p0);
  row.data = { ...row.data, ...after }; row.touch = after.hook || after.grapple;
  if (!after.aim) row.wrong.push('HOOK held: no aim'); if (!row.touch) row.wrong.push('HOOK released: nothing fired (nothing in reach?)');
});
// ── the ability wheel, opened from its button ──
await run('wheel', 'vee', async ({ ev, btn, touch, shot, row }) => {
  await ev(() => { Game.startPlayground(1); PG.invulnerable = true; Combat.debt = 40; }); await new Promise((r) => setTimeout(r, 1500));
  const a = await btn('ability'); if (!a) { row.touch = false; row.wrong.push('no ability button'); return; }
  await touch('touchStart', [[a[0], a[1]]]); await new Promise((r) => setTimeout(r, 400)); const open = await ev(() => Abilities.open); row.data.n = await ev(() => Abilities.list.length);
  await touch('touchMove', [[a[0] - 60, a[1] - 40]]); await new Promise((r) => setTimeout(r, 250)); await shot('wheel_open'); await touch('touchEnd', []);
  row.touch = open; if (!open) row.wrong.push('a finger on the ability button did not open the wheel');
});
// ── co-op synergy's words at play distance, with the stand-in (the local link is a connected host) ──
await run('synergy', 'vee', async ({ ev, until, shot, row }) => {
  await ev(() => { Settings.set('partner', true); Settings.set('coopSynergy', true); Game.startPlayground(1); PG.invulnerable = true; }); await ev(() => Partner.local.on());
  const linked = await until(() => Net.connected && Partner.here, 60); row.data.linked = linked;
  await new Promise((r) => setTimeout(r, 4000)); // (the station's card gone first)
  await ev(() => { const c = R.camera.position, d = new THREE.Vector3(); R.camera.getWorldDirection(d); d.y = 0; d.normalize(); const rt = [-d.z, d.x], at = (k, side) => [c.x + d.x * k + rt[0] * side, c.z + d.z * k + rt[1] * side];
    const put = (k, side, h, t, o) => { const [x, z] = at(k, side); FX.text(x, Player.y + h, z, t, { life: 3, pop: 1, ...o }); }; // (where a fight puts them: on bodies 6 to 10 m from the camera)
    put(7, -2.2, 1.8, 'CAUGHT', { size: 22, color: '#ff5fa8' }); put(8, 0.3, 1.6, 'COVER', { size: 18, color: '#ff5fa8' }); put(9, 2.6, 1.9, 'ONE', { size: 26, color: '#ffffff' }); put(6, 0, 3.1, '×3', { size: 24, color: '#ff5fa8' }); });
  await new Promise((r) => setTimeout(r, 500)); await shot('synergy_words'); row.data.on = await ev(() => Synergy.on); row.touch = linked;
  if (!linked) row.wrong.push('the stand-in never linked'); row.wrong.push('the words judged by eye: pp_synergy_words.png');
});
fs.writeFileSync(path.join(SHOTS, 'pp_report.json'), JSON.stringify(rows, null, 1));
await b.close();
