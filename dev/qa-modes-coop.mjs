// QA, everything outside the story, in co-op (HQ's modes card, 2026-11-04): two games over a real local link joined the way players join
// (the co-op panel: one room name, Connect on both; PeerJS's own server on localhost, as dev/arcade6-room.mjs), both drawn on the real GPU.
// The host plays Vee, the guest Clyde. Then: the Arcade waves 1 to 10 together (both fight: dev/qa-helpers.js), the guest leaves by the
// panel's Leave and comes back mid-wave, the guest's tab closes outright and a new game joins late, the Playground together (each one's
// number keys take only them), Explore together, the host quitting to the title under a guest; then six seats (arcade6), the arcade with all
// six fighting, seat 4 leaving and joining again.
//   node dev/qa-modes-coop.mjs [--out dir] [--only pair,arcade,leave,latejoin,playground,explore,quit,six]
// → <out>/NNN_<who>_<what>.jpg and <out>/modes_coop.json
import { open } from './headless.mjs';
import { PeerServer } from 'peer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', 'dev/shots/qa-modes-coop')), ONLY = arg('only', null), want = (s) => !ONLY || ONLY.split(',').includes(s);
fs.mkdirSync(OUT, { recursive: true });
const PORT = 9000 + Math.floor(Math.random() * 900), server = PeerServer({ port: PORT, path: '/' });
const CLIENT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'node_modules', 'peerjs', 'dist', 'peerjs.min.js');
const room = 'QA' + Math.random().toString(36).slice(2, 8).toUpperCase();
const log = { started: new Date().toISOString(), room, steps: [], faults: [] };
let n = 0; const pages = [];
const save = () => fs.writeFileSync(path.join(OUT, 'modes_coop.json'), JSON.stringify(log, null, 1));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// a game: its own browser, the helpers, the local matchmaker, a name; draw=false for the extra seats (six GPU pages are not what a player has)
async function game(name, { draw = true, hero = 'vee' } = {}) {
  const h = await open({ gpu: draw, w: 1280, h: 720 }); h.name = name;
  await h.page.route(/cdn\.jsdelivr\.net\/npm\/peerjs@|\/vendor\/peerjs@/, (r) => r.fulfill({ path: CLIENT, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }));
  await h.page.route(new RegExp(`127\\.0\\.0\\.1:${PORT}`), (r) => r.continue());
  await h.page.evaluate(async ([name, PORT, draw, hero]) => { await import('/dev/qa-helpers.js'); if (!draw) R.render = () => {}; Settings.set('partner', false);
    Object.assign(Net.PEER_OPTS, { host: '127.0.0.1', port: PORT, path: '/', secure: false, token: 'qa' + name.toLowerCase(), config: { iceServers: [] } });
    for (const b of document.querySelectorAll('#news button')) if (/GOT IT/i.test(b.textContent)) b.click(); try { localStorage.setItem('coop_name', name); } catch (e) { /* fine */ }
    Settings.set('hero', hero); Player.setHero(hero, true); }, [name, PORT, draw, hero]);
  h.draw = draw; pages.push(h); return h;
}
const ev = (h, fn, a) => h.page.evaluate(fn, a);
const st = (h) => ev(h, () => __qa.state());
const shot = async (h, what) => { if (!h.draw) return null; await ev(h, () => { __run(0.05); __qa.settle(); }); await wait(250); const f = path.join(OUT, `${String(++n).padStart(3, '0')}_${h.name.toLowerCase()}_${what}.jpg`); await h.page.screenshot({ path: f, type: 'jpeg', quality: 88 }); return path.basename(f); };
// a key as a player presses it, down for a few frames (page.keyboard.press is down and up before the game's next frame: a harness fault)
const key = async (h, code) => { await h.page.keyboard.down(code); await ev(h, () => __run(0.1)); await h.page.keyboard.up(code); await ev(h, () => __run(0.05)); };
const live = () => pages.filter((h) => !h.closed);
// both (all) machines stepped together, dt at a time, each running its fight (or nothing)
async function together(sec, { fight = true, dt = 0.25 } = {}) { let last = []; for (let t = 0; t < sec; t += dt) last = await Promise.all(live().map((h) => ev(h, ([dt, f]) => (f ? __qa.fight(dt) : (__run(dt), null)), [dt, fight]))); return last; }
async function step(seg, what, fn) {
  const t0 = Date.now(), e0 = await Promise.all(live().map((h) => ev(h, () => __errs.length).catch(() => 0))), c0 = live().map((h) => h.errs.length), L = live(); let ok = true, out = null, err = null;
  try { out = await fn(); } catch (e) { ok = false; err = String((e && e.stack) || e).split('\n').slice(0, 3).join(' | '); }
  const errs = []; for (let i = 0; i < L.length; i++) { if (L[i].closed) continue; for (const x of [...(await ev(L[i], (k) => __errs.slice(k), e0[i]).catch(() => [])), ...L[i].errs.slice(c0[i])]) errs.push(`${L[i].name}: ${String(x).slice(0, 400)}`); }
  const states = {}; for (const h of live()) states[h.name] = await st(h).catch((e) => String(e));
  const rec = { seg, what, ok: ok && !errs.length, ms: Date.now() - t0, out, err, errs: [...new Set(errs)].slice(0, 8), states };
  log.steps.push(rec); if (!rec.ok) log.faults.push({ seg, what, err, errs: rec.errs, states });
  console.log(`${rec.ok ? 'ok  ' : 'FAIL'} ${seg} · ${what} (${rec.ms} ms)${err ? ' · ' + err : ''}${errs.length ? ' · ' + rec.errs[0] : ''}`); save(); return out;
}
// the co-op panel the way a player uses it: open, type the room, Connect
const connect = (h) => ev(h, (room) => { CoopUI.open(); const r = document.getElementById('co-room'); r.value = room; document.getElementById('co-name').value = CoopUI.myName(); document.getElementById('co-connect-room').click(); }, room);
const until = async (h, fn, ms = 45000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(h, fn, a)) return true; await Promise.all(live().map((x) => ev(x, () => __run(0.05)))); await wait(100); } return false; };

let H, G;
try {
  H = await game('HOST', { hero: 'vee' }); G = await game('GUEST', { hero: 'clyde' });
  log.gl = await ev(H, () => { const g = R.renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; });

  await step('pair', 'host and guest press Connect with one room name', async () => {
    await connect(H); if (!(await until(H, () => Net.role === 'host' && !!Net.peer && Net.peer.open))) throw new Error('the host never opened the room');
    await shot(H, 'panel_waiting');
    await connect(G); const ok = (await until(H, () => Net.connected)) && (await until(G, () => Net.connected));
    await together(0.5, { fight: false }); await shot(H, 'panel_connected'); await shot(G, 'panel_connected');
    if (!ok) throw new Error('never connected'); return { host: await st(H), guest: await st(G) };
  });
  await step('pair', 'the panel: Esc right after connecting, then its own close 1.6 s after', async () => { const f = [await ev(H, () => document.activeElement && (document.activeElement.id || document.activeElement.tagName)), await ev(G, () => document.activeElement && (document.activeElement.id || document.activeElement.tagName))]; for (const h of [H, G]) await key(h, 'Escape'); const v = [await ev(H, () => __qa.vis()), await ev(G, () => __qa.vis())]; await together(2, { fight: false }); const v2 = [await ev(H, () => __qa.vis()), await ev(G, () => __qa.vis())]; if (v2.some((x) => x.includes('coop'))) throw new Error('the panel never closed: ' + JSON.stringify(v2)); return { focus: f, afterEsc: v, after2s: v2 }; });

  if (want('arcade')) {
    await step('arcade', 'the host picks Arcade on the title; the guest follows', async () => { await ev(H, () => { if (Menu.cur !== 'title') Game.toTitle(); __qa.click('m-arcade'); __run(1.5); }); const ok = await until(G, () => Game.mode === 'arcade', 30000); await together(2); await shot(H, 'arcade_w1'); await shot(G, 'arcade_w1'); if (!ok) throw new Error('the guest never entered the arcade'); return { host: await st(H), guest: await st(G) }; });
    let w = 1, sameWave = 0;
    for (let guard = 0; guard < 60 && w <= 10; guard++) {
      const r = await step('arcade', `wave ${w}: both fight 15 s`, async () => { const f = await together(15); const [hs, gs] = [await st(H), await st(G)]; if (hs.wave !== w || guard % 3 === 0) { await shot(H, `arcade_w${hs.wave}`); await shot(G, `arcade_w${gs.wave}`); } if (Math.abs(hs.wave - gs.wave) > 0 && hs.state === 'play') log.faults.push({ seg: 'arcade', what: `waves disagree: host ${hs.wave}, guest ${gs.wave}`, hs, gs }); return { host: f[0], guest: f[1], hw: hs.wave, gw: gs.wave, hEnemies: hs.enemies, gEnemies: gs.enemies }; });
      if (!r) break; if (r.hw > w) { w = r.hw; sameWave = 0; } else if (++sameWave >= 10) { log.faults.push({ seg: 'arcade', what: `wave ${w} not cleared in 150 s of two fighting`, host: await st(H), guest: await st(G) }); await shot(H, `arcade_w${w}_stuck`); break; }
      if (r.hw === 10 && r.host.alive === 0 && r.host.queue === 0) break;
    }
    log.arcade = { reached: await ev(H, () => Game.wave), holdsHost: await ev(H, () => __qa.holds), holdsGuest: await ev(G, () => __qa.holds) };
  }

  if (want('leave')) {
    await step('leave', 'the guest presses Leave mid-wave', async () => { await ev(H, () => { if (Game.mode !== 'arcade') Game.start(3); }); await together(3); await ev(G, () => { CoopUI.open(); document.getElementById('co-leave').click(); CoopUI.close(); }); await together(3); const [hs, gs] = [await st(H), await st(G)]; await shot(H, 'after_guest_left'); await shot(G, 'guest_after_leaving'); if (hs.net.connected) throw new Error('the host still thinks it is connected'); return { hs, gs }; });
    await step('leave', 'the guest presses Connect again and lands mid-wave', async () => { await connect(G); const ok = await until(G, () => Net.connected && Game.mode === 'arcade', 45000); await ev(G, () => CoopUI.close()); await together(4); const [hs, gs] = [await st(H), await st(G)]; await shot(H, 'guest_back'); await shot(G, 'guest_back'); if (!ok) throw new Error('the guest did not get back in: ' + JSON.stringify(gs)); if (hs.wave !== gs.wave) throw new Error(`waves: host ${hs.wave}, guest ${gs.wave}`); return { hs, gs }; });
  }

  if (want('latejoin')) {
    await step('latejoin', "the guest's tab closes outright mid-fight", async () => { await together(2); await G.close(); G.closed = true; const t0 = Date.now(); let hs; for (let i = 0; i < 60; i++) { await ev(H, () => __qa.fight(0.25)); hs = await st(H); if (!hs.net.connected) break; await wait(150); } await shot(H, 'guest_tab_closed'); return { hs, s: (Date.now() - t0) / 1000 }; });
    await step('latejoin', 'a new game joins the room late, mid-wave', async () => { G = await game('LATE', { hero: 'clyde' }); await connect(G); const ok = await until(G, () => Net.connected && Game.mode === 'arcade', 45000); await ev(G, () => CoopUI.close()); await together(4); const [hs, gs] = [await st(H), await st(G)]; await shot(H, 'late_joined'); await shot(G, 'late_joined'); if (!ok) throw new Error('the late game never got in: ' + JSON.stringify(gs)); if (hs.wave !== gs.wave || Math.abs(hs.enemies - gs.enemies) > 1) throw new Error(`late join out of step: host w${hs.wave}/${hs.enemies}, late w${gs.wave}/${gs.enemies}`); return { hs, gs }; });
  }

  if (want('playground')) {
    await step('playground', 'the host goes to the Playground; the guest follows', async () => { await ev(H, () => { Game.pause(); __qa.click('p-quit'); __run(0.3); }); await wait(250); await ev(H, () => { __qa.click('m-playground'); __run(1.5); }); const ok = await until(G, () => Game.mode === 'playground', 30000); await together(1.5, { fight: false }); await shot(H, 'pg'); await shot(G, 'pg'); if (!ok) throw new Error('the guest never reached the playground'); return { hs: await st(H), gs: await st(G) }; });
    for (const [who, k2, k] of [['host', 'Digit4', 3], ['guest', 'Digit7', 6], ['host', 'Digit0', 9]]) {
      await step('playground', `${who} presses ${k2}: only they go`, async () => { const me = who === 'host' ? H : G, other = who === 'host' ? G : H; const o0 = await st(other); await key(me, k2); await together(1.5, { fight: false }); const [a, b] = [await st(me), await st(other)]; const s = await ev(me, (k) => [PLAYGROUND.stations[k].x, PLAYGROUND.stations[k].z], k); await shot(me, `pg_${who}_${k2}`); const d = Math.hypot(a.pos[0] - s[0], a.pos[2] - s[1]), moved = Math.hypot(b.pos[0] - o0.pos[0], b.pos[2] - o0.pos[2]); if (d > 4) throw new Error(`${who} not at station ${k + 1}: ${d.toFixed(1)} m off`); if (moved > 3) throw new Error(`the other moved too (${moved.toFixed(1)} m)`); return { d: +d.toFixed(1), otherMoved: +moved.toFixed(1) }; });
    }
    await step('playground', 'the host summons from Tab; both fight it', async () => { await ev(H, () => { PG.open(); document.querySelectorAll('#pg-fights .mi')[0].click(); if (Game.state === 'paused') Game.resume(); }); await ev(G, ([x, z]) => { Player.x = x + 2; Player.z = z; }, (await st(H)).pos.filter((_, i) => i !== 1)); await together(8); await shot(H, 'pg_fight'); await shot(G, 'pg_fight'); return { hs: await st(H), gs: await st(G) }; });
  }

  if (want('explore')) {
    for (const id of ['club', 'port']) {
      await step('explore', `the host opens ${id} from Explore; the guest follows`, async () => { await ev(H, () => { if (Menu.cur !== 'title') { Game.pause(); __qa.click('p-quit'); __run(0.3); } }); await wait(250); await ev(H, (id) => { Campaign.openLocations(); const b = document.querySelector(`#townmenu [data-town="${id}"]`); if (!b) throw new Error('no ' + id + ' in Explore'); b.click(); __run(3); }, id); const ok = await until(G, (id) => Game.mode === 'campaign' && Campaign.place === id, 40000, id); await together(3, { fight: false }); await ev(G, () => __qa.walk(2)); await ev(H, () => __qa.walk(2)); await shot(H, 'explore_' + id); await shot(G, 'explore_' + id); if (!ok) throw new Error('the guest never arrived: ' + JSON.stringify(await st(G))); return { hs: await st(H), gs: await st(G) }; });
    }
  }

  if (want('quit')) {
    await step('quit', 'the host quits to the title with a guest in', async () => { await ev(H, () => { Game.pause(); __qa.click('p-quit'); __run(0.5); }); await together(3, { fight: false }); const [hs, gs] = [await st(H), await st(G)]; await shot(H, 'host_quit'); await shot(G, 'host_quit'); return { hs, gs }; });
  }
  for (const h of live()) { await h.close(); h.closed = true; }

  if (want('six')) {
    // six seats by one room name (arcade6, live since 2026-10-29): the host and the sixth drawn, the rest headless and not drawn
    const P = []; const names = ['AMBER', 'ROOK', 'SLATE', 'EMBER', 'HAWK', 'MOTH'];
    for (let i = 0; i < 6; i++) P.push(await game(names[i], { draw: i === 0 || i === 5, hero: i % 2 ? 'clyde' : 'vee' }));
    for (const h of P) await ev(h, () => { Settings.v.arcade6 = true; });
    await step('six', 'six press Connect, the host starts the arcade, all six seated', async () => { await connect(P[0]); await until(P[0], () => Net.role === 'host' && !!Net.peer && Net.peer.open); await connect(P[1]); await until(P[1], () => Net.connected); await ev(P[0], () => { CoopUI.close(); Game.start(1); }); for (let i = 2; i < 6; i++) { await connect(P[i]); if (!(await until(P[i], () => Net.connected && Game.mode === 'arcade', 45000))) throw new Error(names[i] + ' never seated'); } for (const h of P) await ev(h, () => CoopUI.close()); await together(2); await shot(P[0], 'six_host'); await shot(P[5], 'six_moth'); return ev(P[0], () => ({ seats: Seats.links.filter((l) => l.open).map((l) => l.seat), names: (CoopUI.refresh(), document.getElementById('co-seat-list') || {}).textContent })); });
    await step('six', 'six fight 45 s', async () => { const f = await together(45, { dt: 0.5 }); await shot(P[0], 'six_fight_host'); await shot(P[5], 'six_fight_moth'); const s = await Promise.all(P.map(st)); return { waves: s.map((x) => x.wave), enemies: s.map((x) => x.enemies), holds: f.map((x) => x && x.holds) }; });
    await step('six', 'seat 4 leaves; its body goes everywhere', async () => { await ev(P[3], () => { CoopUI.open(); document.getElementById('co-leave').click(); CoopUI.close(); }); await together(4, { dt: 0.5 }); const seen = await Promise.all(P.filter((_, i) => i !== 3).map((h) => ev(h, () => [...Seats.figs.values()].filter((o) => o.visible && o.net).length + (Partner.net ? 1 : 0)))); await shot(P[0], 'six_after_leave'); if (seen.some((x) => x !== 4)) throw new Error('bodies seen by the other five, should be 4 each: ' + seen); return seen; });
    await step('six', 'seat 4 presses Connect again', async () => { await connect(P[3]); const ok = await until(P[3], () => Net.connected && Game.mode === 'arcade', 45000); await ev(P[3], () => CoopUI.close()); await together(4, { dt: 0.5 }); const seen = await Promise.all(P.map((h) => ev(h, () => [...Seats.figs.values()].filter((o) => o.visible && o.net).length + (Partner.net ? 1 : 0)))); await shot(P[0], 'six_rejoined'); if (!ok || seen.some((x) => x !== 5)) throw new Error('after the rejoin, bodies seen: ' + seen); return seen; });
  }
} catch (e) { log.faults.push({ seg: 'harness', err: String((e && e.stack) || e) }); console.error(e); }
finally { log.ended = new Date().toISOString(); save(); for (const h of pages) if (!h.closed) await h.close().catch(() => {}); server.close && server.close(); console.log(`\n${log.steps.length} steps, ${log.faults.length} faults → ${OUT}`); process.exit(0); }
