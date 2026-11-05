// QA, everything outside the story, solo (HQ's modes card, 2026-11-04): the title and its rows, Settings (every row moved and put back),
// the pause menu's every row, the Try options, Explore (every place, walked), Arcade waves 1 to 10 (a bot that fights, the harness's
// auto-parry off: a player's run, held from dying only to reach wave 10, and every hold counted), the Playground's ten stations and its
// Tab menu (every summon, hazard, power and fight), the hero swap; for both heroes. On the real GPU, frames as the player sees them
// (page.screenshot: the HTML menus too).
//   node dev/qa-modes.mjs [--out dir] [--hero vee|clyde|both] [--only title,settings,pause,explore,arcade,playground,death]
// → <out>/NNN_<seg>_<what>.jpg and <out>/modes_solo.json (each step: ok, ms, errors new in it, state)
import { open } from './headless.mjs';
import fs from 'node:fs';
import path from 'node:path';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', 'dev/shots/qa-modes')), HEROES = arg('hero', 'both') === 'both' ? ['vee', 'clyde'] : [arg('hero')], ONLY = arg('only', null);
const want = (s) => !ONLY || ONLY.split(',').includes(s);
fs.mkdirSync(OUT, { recursive: true });
const log = { started: new Date().toISOString(), steps: [], faults: [] };
let n = 0, H, p;
const save = () => fs.writeFileSync(path.join(OUT, 'modes_solo.json'), JSON.stringify(log, null, 1));
const shot = async (name) => { const f = path.join(OUT, `${String(++n).padStart(3, '0')}_${name}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 88 }); return path.basename(f); };
const ev = (fn, a) => p.evaluate(fn, a);
const state = () => ev(() => ({ focus: (() => { const a = document.activeElement; return a && a !== document.body ? `${a.tagName}#${a.id}` : null; })(), mode: Game.mode, state: Game.state, menu: Menu.cur, hero: Player.hero, hp: Math.round(Player.hp), pos: [+Player.x.toFixed(1), +Player.y.toFixed(1), +Player.z.toFixed(1)], pstate: Player.state, wave: Game.wave, enemies: Enemies.list.filter((e) => e.alive).length, queue: (Game.queue || []).length, place: typeof Campaign !== 'undefined' ? Campaign.place : null, veil: !document.getElementById('loadveil').hidden }));
// a step: what it did, how long, the errors new in it, the state after; a throw or a new error is a fault
async function step(seg, what, fn) {
  const t0 = Date.now(), e0 = await ev(() => __errs.length).catch(() => 0), c0 = H.errs.length; let ok = true, out = null, err = null;
  try { out = await fn(); } catch (e) { ok = false; err = String((e && e.stack) || e).split('\n').slice(0, 3).join(' | '); }
  const errs = [...(await ev((i) => __errs.slice(i), e0).catch(() => [])), ...H.errs.slice(c0)].map((x) => String(x).slice(0, 400));
  const st = await state().catch((e) => ({ dead: String(e) }));
  const rec = { seg, what, ok: ok && !errs.length, ms: Date.now() - t0, out, err, errs: [...new Set(errs)].slice(0, 6), st };
  log.steps.push(rec); if (!rec.ok) log.faults.push({ seg, what, err, errs: rec.errs, st });
  console.log(`${rec.ok ? 'ok  ' : 'FAIL'} ${seg} · ${what} (${rec.ms} ms)${err ? ' · ' + err : ''}${errs.length ? ' · ' + rec.errs[0] : ''}`);
  save(); return out;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// a key as a player presses it: down for a few frames, then up (page.keyboard.press is down and up before the game's next frame, so the
// game's per-frame keys, the station numbers and Tab, never saw it: a harness fault)
const key = async (code) => { await p.keyboard.down(code); await ev(() => __run(0.1)); await p.keyboard.up(code); await ev(() => __run(0.05)); };
// back to a clean game between steps: every panel a step opened closed, the game running
const clean = () => ev(() => { const a = document.activeElement; if (a && a !== document.body && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { window.__qaFocusLeft = (window.__qaFocusLeft || []).concat(`${a.tagName}#${a.id} ${Game.mode}/${Game.state}`); a.blur(); } try { Report.close(); } catch (e) {} try { Mixer.close(); } catch (e) {} try { if (Viewer.on) Viewer.close(); } catch (e) {} try { if (Theatre.on) Theatre.leave ? Theatre.leave() : Theatre.exit(); } catch (e) {} try { CoopUI.close(); } catch (e) {} const nw = document.getElementById('news'); if (nw) nw.hidden = true; if (['paused', 'viewer'].includes(Game.state)) Game.resume(); Menu.close(); __run(0.1); });
// to the title as a player gets there: Game.toTitle lets the pointer lock go, and the browser's "lock lost" arrives a moment later on the real
// clock; a player's next click comes long after it, the harness's in the same instant, so the late event paused the next mode it started
// (game.js: lock lost while playing = pause). A harness fault: the real clock gets its moment
const toTitle = async () => { await ev(() => { if (Game.state !== 'title') Game.toTitle(); __run(0.2); }); await wait(250); await ev(() => __run(0.05)); };
const look = async (name) => { await ev(() => { __run(0.05); __qa.settle(); }); await wait(350); await ev(() => __qa.settle()); return shot(name); };

try {
  H = await open({ gpu: true, w: 1280, h: 720 }); p = H.page;
  await ev(async () => { await import('/dev/qa-helpers.js'); });
  log.gl = await ev(() => { const g = R.renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; });
  log.build = await ev(() => (typeof BUILD !== 'undefined' ? BUILD : null)).catch(() => null);

  if (want('title')) {
    // the title as a first visit plays it (title.js): a key, the opening (the pull to Pluto), the terminal's rows; drawn by hand through its
    // localhost handle (the harness has no animation frames), a frame every 1/60 s of the fake clock
    const tdraw = (sec) => ev((sec) => { for (let i = 0; i < Math.round(sec * 60); i++) { __run(1 / 60); __titleIntro.draw(1); } return __titleIntro.get(); }, sec);
    await step('title', "what's new at launch, then Got it", async () => { await wait(1500); await ev(() => __run(1.5)); const v = await ev(() => __qa.vis()); await look('title_news'); await ev(() => { for (const b of document.querySelectorAll('#news button')) if (/GOT IT/i.test(b.textContent)) b.click(); __run(0.2); }); return { before: v, after: await ev(() => __qa.vis()) }; });
    await step('title', 'the boot screen, a key, the opening played through', async () => { const g0 = await ev(() => __titleIntro.get()); await tdraw(0.5); await look('title_boot'); await ev(() => Title.ui('Space')); const seen = [g0.state]; for (const t of [3, 6, 6, 6, 6, 6]) { const g = await tdraw(t); seen.push(`${g.state}@${g.T.toFixed(1)}`); await look(`title_opening_${Math.round(g.T)}s`); if (g.state === 'menu') break; } const g = await ev(() => __titleIntro.get()); if (g.state !== 'menu') throw new Error('the opening never reached the menu: ' + seen.join(' → ')); return seen; });
    await step('title', 'the title, its rows', async () => { await tdraw(4); await look('title'); return ev(() => ({ rows: __qa.rows('#title .mi'), shadow: (() => { const h = [...document.querySelectorAll('*')].find((e) => e.shadowRoot && e.shadowRoot.getElementById && e.shadowRoot.getElementById('term')); return h ? h.shadowRoot.getElementById('term').innerText.slice(0, 400) : null; })() })); });
    await step('title', 'the rows by keyboard: down through each', async () => { const r = []; for (let i = 0; i < 8; i++) { await ev(() => Title.ui('ArrowDown')); r.push(await tdraw(0.15).then(() => ev(() => (document.activeElement && (document.activeElement.id || document.activeElement.tagName)) || null))); } await look('title_keyed'); return r; });
    await step('title', 'hero row: Vee → Clyde → Vee', async () => { const a = await ev(() => Player.hero); await ev(() => __qa.click('m-hero')); await tdraw(0.3); const b = await ev(() => [Player.hero, document.getElementById('m-hero-s').textContent]); await look('title_hero_' + b[0]); await ev(() => __qa.click('m-hero')); const c = await ev(() => Player.hero); if (a === b[0] || c !== a) throw new Error(`the hero row did not swap: ${a} → ${b[0]} → ${c}`); return { a, b, c }; });
    await step('title', 'co-op panel from the title, Esc closes it', async () => { await ev(() => __qa.click('m-coop')); await ev(() => __run(0.1)); await look('title_coop'); const v = await ev(() => ({ vis: __qa.vis(), focus: document.activeElement && document.activeElement.id })); await p.keyboard.press('Escape'); await ev(() => __run(0.2)); v.after = await ev(() => __qa.vis()); if (v.after.includes('coop')) throw new Error('Esc left the co-op panel open (focus on ' + v.focus + ')'); return v; });
  }

  if (want('settings')) {
    await step('settings', 'open from the title', async () => { await toTitle(); await ev(() => { __qa.click('m-settings'); }); await look('settings_open'); return ev(() => ({ vis: __qa.vis(), cur: Menu.cur, file: typeof UIShell !== 'undefined' ? UIShell.file : null })); });
    // every row: each range to its ends and back, each checkbox flipped and back; a frame of a running mode in between (the playground) so a
    // setting that breaks the game shows up as an error
    await step('settings', 'every row moved and put back (in the playground)', async () => {
      await ev(() => { Game.startPlayground(0); __run(1); });
      return ev(() => {
        const res = [], els = [...document.querySelectorAll('#pane-settings input, #options input')].filter((e, i, a) => a.indexOf(e) === i && e.id && e.id !== 's-audiocal'); // (Tap to the beat runs a measure and turns itself off: its own step below)
        for (const el of els) {
          const e0 = __errs.length;
          if (el.type === 'range') { const v0 = el.value; for (const v of [el.min, el.max, v0]) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); __run(0.1); } res.push({ id: el.id, key: el.dataset.key, kind: 'range', min: el.min, max: el.max, back: el.value === v0, err: __errs.slice(e0).map((x) => String(x).slice(0, 200)) }); }
          else if (el.type === 'checkbox') { const v0 = el.checked; for (const v of [!v0, v0]) { el.checked = v; el.dispatchEvent(new Event('change', { bubbles: true })); __run(0.1); } res.push({ id: el.id, key: el.dataset.key, kind: 'check', back: el.checked === v0, err: __errs.slice(e0).map((x) => String(x).slice(0, 200)) }); }
        }
        return { rows: res.length, bad: res.filter((r) => r.err.length || !r.back), all: res.map((r) => r.id) };
      });
    });
    await step('settings', 'the settings screens, scrolled', async () => {
      await ev(() => { Game.pause(); __qa.click('p-options'); __run(0.1); });
      const shots = []; for (const tab of ['tab-settings', 'tab-controls']) { await ev((t) => { const b = document.getElementById(t); if (b) b.click(); __run(0.1); }, tab);
        for (let k = 0; k < 6; k++) { shots.push(await look(`settings_${tab.slice(4)}_${k}`)); const more = await ev(() => { const s = [...document.querySelectorAll('#options .panel, #options .scroll, #options [class*=pane], .shell-body, #shell-body')].find((x) => x.scrollHeight > x.clientHeight + 4); if (!s) return false; const b = s.scrollTop; s.scrollTop += s.clientHeight * 0.85; return s.scrollTop > b; }); if (!more) break; } }
      return { shots, file: await ev(() => (typeof UIShell !== 'undefined' ? [UIShell.cur, UIShell.file] : null)) };
    });
    await step('settings', 'graphics presets LOW → ULTRA, a frame each', async () => { const r = []; for (const v of [0, 1, 2, 3]) { await ev((v) => { Game.resume(); Gfx.applyPreset(v); __run(0.5); }, v); r.push(await look('gfx_preset_' + v)); } await ev(() => Gfx.applyPreset(2)); return r; });
    await step('settings', 'Esc backs out of Settings to pause, to play', async () => { await ev(() => { Game.pause(); __qa.click('p-options'); __run(0.1); }); await p.keyboard.press('Escape'); await ev(() => __run(0.1)); const a = await ev(() => Menu.cur); await p.keyboard.press('Escape'); await ev(() => __run(0.1)); const b = await ev(() => [Menu.cur, Game.state]); return { afterOne: a, afterTwo: b }; });
  }

  for (const hero of HEROES) {
    await ev((h) => { Settings.set('hero', h); Player.setHero(h, true); }, hero);

    await clean();
    if (want('pause')) {
      // every row of the pause menu, opened from a fight (the arcade, wave 1), then back
      await step('pause:' + hero, 'pause in the arcade, the rows', async () => { await ev(() => { Game.start(1); __run(3); }); await p.keyboard.press('Escape'); await ev(() => __run(0.1)); await look(`pause_${hero}`); return ev(() => ({ cur: Menu.cur, state: Game.state, rows: __qa.rows('#pause .mi') })); });
      for (const [id, what] of [['p-moves', 'Moves'], ['p-howto', 'How it plays'], ['p-try', 'Try options'], ['p-news', "What's new"], ['p-report', "This fight's report"], ['p-viewer', 'Model viewer'], ['p-coop', 'Co-op'], ['p-watch', 'Watch the last 10 seconds'], ['p-mixer', 'Sound mixer'], ['p-moment', 'Save this moment']]) {
        await step('pause:' + hero, what, async () => {
          await ev(() => { if (Game.state !== 'paused') Game.pause(); Menu.open('pause'); __run(0.05); });
          await ev((id) => __qa.click(id), id); await ev(() => __run(0.3));
          const f = await look(`pause_${hero}_${id.slice(2)}`); const v = await ev(() => ({ vis: __qa.vis(), cur: Menu.cur, state: Game.state, theatre: typeof Theatre !== 'undefined' && !!Theatre.on, viewer: typeof Viewer !== 'undefined' && !!Viewer.on }));
          // back out the way a player would: Esc (twice if a sub-panel), then the game resumes
          for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await ev(() => __run(0.15)); }
          v.after = await ev(() => ({ vis: __qa.vis(), cur: Menu.cur, state: Game.state, theatre: typeof Theatre !== 'undefined' && !!Theatre.on, viewer: typeof Viewer !== 'undefined' && !!Viewer.on }));
          v.leftOpen = await ev(() => [...document.querySelectorAll('#report:not([hidden]), #mixer:not([hidden]), #news:not([hidden]), #coop:not([hidden])')].map((e) => e.id).concat(Viewer.on ? ['viewer'] : [], Theatre.on ? ['theatre'] : []));
          await clean();
          return { shot: f, ...v };
        });
      }
      await step('pause:' + hero, 'Try options: every option switched on and back', async () => {
        await ev(() => { if (Game.state !== 'paused') Game.pause(); Variant.build(); Menu.open('try'); __run(0.1); });
        await look(`try_${hero}`);
        return ev(() => { const r = []; const els = [...document.querySelectorAll('#try input, #try select, #try button')].filter((b) => !/back/i.test(b.id + b.textContent));
          for (const el of els.slice(0, 80)) { const e0 = __errs.length; try { if (el.type === 'checkbox') { el.click(); __run(0.2); el.click(); } else if (el.tagName === 'SELECT') { const v = el.value; for (const o of el.options) { el.value = o.value; el.dispatchEvent(new Event('change', { bubbles: true })); __run(0.1); } el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); } else if (el.type === 'range') { const v = el.value; el.value = el.max; el.dispatchEvent(new Event('input', { bubbles: true })); __run(0.1); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } else { el.click(); __run(0.2); } } catch (e) { __errs.push('try ' + el.id + ': ' + e.message); } r.push({ id: el.id || el.textContent.trim().slice(0, 30), err: __errs.slice(e0).map((x) => String(x).slice(0, 160)) }); }
          return { n: r.length, bad: r.filter((x) => x.err.length), vis: __qa.vis() }; });
      });
      await step('pause:' + hero, 'Restart room, then Quit to title', async () => { await ev(() => { Game.resume(); Game.pause(); __qa.click('p-restart'); __run(1); }); const a = await state(); await ev(() => { Game.pause(); __qa.click('p-quit'); __run(0.5); }); await toTitle(); await look(`quit_${hero}`); const b = await state(); if (b.menu !== 'title') throw new Error('quit did not reach the title: ' + JSON.stringify(b)); return { restart: a, quit: b }; });
    }

    await clean();
    if (want('death')) {
      await step('death:' + hero, 'the arcade death screen, Retry, Quit', async () => { await ev(() => { Game.start(1); __run(3); Player.hp = 1; }); const f = await ev(() => __qa.fight(8, { hold: false })); await ev(() => __run(2)); const d = await ev(() => ({ cur: Menu.cur, state: Game.state, vis: __qa.vis() })); await look(`dead_${hero}`); if (d.cur === 'dead') { await ev(() => { __qa.click('d-retry'); __run(1); }); } const r = await state(); return { fight: f, dead: d, retry: r }; });
    }

    await clean();
    if (want('arcade')) {
      // waves 1 to 10 in one run, as a player plays it: wave 5 and 10 are the bosses
      await step('arcade:' + hero, 'start from the title row', async () => { await toTitle(); await ev(() => { __qa.click('m-arcade'); __run(1.5); }); await look(`arcade_${hero}_w1_start`); return state(); });
      let w = 1, total = { holds: 0, parries: 0 };
      for (let guard = 0; guard < 40 && w <= 10; guard++) {
        const r = await step('arcade:' + hero, `wave ${w}: fight 20 s`, async () => { const f = await ev(() => __qa.fight(20)); if (f.wave !== w || guard % 2 === 0) await look(`arcade_${hero}_w${f.wave}_${f.alive}left`); return f; });
        if (!r) break; total.holds += r.holds; total.parries += r.parries;
        if (r.wave > w) { w = r.wave; }
        else if (guard > 0 && log.steps.filter((s) => s.seg === 'arcade:' + hero && s.out && s.out.wave === w).length >= 7) { log.faults.push({ seg: 'arcade:' + hero, what: `wave ${w} not cleared in 140 s of fighting`, st: await state() }); await look(`arcade_${hero}_w${w}_stuck`); break; }
        if (w > 10) break;
        if (r.wave === 10 && r.alive === 0 && r.queue === 0) { w = 11; }
      }
      log[`arcade_${hero}`] = { reached: await ev(() => Game.wave), ...total };
    }

    await clean();
    if (want('playground')) {
      await step('playground:' + hero, 'start from the title row', async () => { await toTitle(); await ev(() => { __qa.click('m-playground'); __run(2); }); await look(`pg_${hero}_square`); return state(); });
      // the ten stations by their number keys, and the station's own move tried there
      const tries = { 0: ['Space'], 1: ['KeyW', 'ShiftLeft'], 2: ['KeyW', 'KeyC'], 3: ['KeyW', 'Space'], 4: ['KeyW', 'Space'], 5: ['KeyW', 'ShiftLeft'], 6: ['KeyW'], 7: ['KeyW', 'Space'], 8: ['KeyW', 'Space'], 9: ['KeyW'] };
      for (let k = 0; k < 10; k++) {
        await step('playground:' + hero, `station ${k + 1} by key ${(k + 1) % 10}`, async () => {
          await key(`Digit${(k + 1) % 10}`); await ev(() => __run(1.2));
          const at = await ev((k) => { const s = PLAYGROUND.stations[k]; return { st: Game.pgStation, d: +Math.hypot(Player.x - s.x, Player.z - s.z).toFixed(1), name: s.name, banner: Game.banner && Game.banner.text }; }, k);
          await look(`pg_${hero}_st${k + 1}`);
          const mv = await ev((keys) => __qa.walk(1.6, keys), tries[k]); await ev(() => __run(0.6));
          await look(`pg_${hero}_st${k + 1}_move`);
          if (at.st !== k || at.d > 4) throw new Error(`station key took us elsewhere: ${JSON.stringify(at)}`);
          if (!mv.finite) throw new Error('the hero\'s position went NaN');
          return { at, mv };
        });
      }
      // the Tab menu: every summon, hazard, power, fight; each then a few seconds of play, then clear
      await step('playground:' + hero, 'Tab opens the Go to · summon menu', async () => { await clean(); await key('Digit0'); await ev(() => __run(1)); await key('Tab'); await ev(() => __run(0.1)); await look(`pg_${hero}_tab`); const v = await ev(() => ({ cur: Menu.cur, vis: __qa.vis(), go: __qa.rows('#pg-go .mi').length, en: __qa.rows('#pg-en .mi').map((r) => r.text), hz: __qa.rows('#pg-hz .mi').map((r) => r.text), powers: __qa.rows('#pg-powers .mi').map((r) => r.text), fights: __qa.rows('#pg-fights .mi').map((r) => r.text) })); if (v.cur !== 'pgmenu') throw new Error('Tab did not open the menu: ' + v.cur); return v; });
      for (const grp of ['pg-en', 'pg-hz', 'pg-powers', 'pg-fights']) {
        const count = await ev((g) => document.querySelectorAll(`#${g} .mi`).length, grp);
        for (let i = 0; i < count; i++) {
          await step('playground:' + hero, `${grp.slice(3)} #${i + 1}`, async () => {
            await ev(() => { if (Menu.cur !== 'pgmenu') PG.open(); __run(0.05); });
            const label = await ev(([g, i]) => { const b = document.querySelectorAll(`#${g} .mi`)[i]; const t = (b.querySelector('.mi-k') || b).textContent.trim(); b.click(); return t; }, [grp, i]);
            await ev(() => { if (Game.state === 'paused' && Menu.cur === 'pgmenu') Game.resume(); });
            const f = await ev((g) => __qa.fight(g === 'pg-powers' ? 1 : 5, { hold: true }), grp);
            if (grp === 'pg-powers') { await ev(() => { hold('KeyE', true); __run(1.2); hold('KeyE', false); __run(1.2); }); }
            const sh = await look(`pg_${hero}_${grp.slice(3)}_${i + 1}_${label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`);
            const seen = await ev(() => ({ enemies: Enemies.list.filter((e) => e.alive).map((e) => e.type), hazards: typeof Hazards !== 'undefined' && Hazards.list ? Hazards.list.length : null, debt: Math.round(Combat.debt) }));
            await ev(() => { Dojo.clear(); __run(0.3); });
            return { label, f, seen, shot: sh };
          });
        }
      }
      await step('playground:' + hero, 'the menu\'s other buttons: heal, Weight, safe, hero switch and back', async () => {
        await ev(() => { PG.open(); __qa.click('pg-weight'); __qa.click('pg-heal'); document.getElementById('pg-safe').click(); __run(0.1); });
        const a = await ev(() => [Player.hero, Math.round(Combat.debt), PG.invulnerable]);
        await ev(() => { __qa.click('pg-hero'); __run(0.5); }); const b = await ev(() => Player.hero); await look(`pg_${hero}_heroswitch`);
        await ev(() => { __qa.click('pg-hero'); document.getElementById('pg-safe').click(); __qa.click('pg-back'); __run(0.5); });
        const c = await ev(() => [Player.hero, Menu.cur, Game.state, PG.invulnerable]);
        if (a[0] === b || c[0] !== a[0]) throw new Error(`hero switch: ${a[0]} → ${b} → ${c[0]}`);
        return { a, b, c };
      });
      await step('playground:' + hero, 'V swaps the hero in play', async () => { const a = await ev(() => Player.hero); await key('KeyV'); await ev(() => __run(1)); const b = await ev(() => Player.hero); await look(`pg_${hero}_vswap`); await key('KeyV'); await ev(() => __run(1)); return { a, b, back: await ev(() => Player.hero) }; });
    }

    await clean();
    if (want('explore')) {
      await step('explore:' + hero, 'the Explore list from the title', async () => { await toTitle(); await ev(() => { __qa.click('m-town'); __run(0.2); }); await look(`explore_${hero}_list`); return ev(() => ({ cur: Menu.cur, places: __qa.rows('#townmenu [data-town]').map((r) => r.text) })); });
      const ids = await ev(() => TOMBAUGH.map((d) => d.id));
      for (const id of ids) {
        await step('explore:' + hero, id, async () => {
          await toTitle(); await ev((id) => { Campaign.openLocations(); document.querySelector(`#townmenu [data-town="${id}"]`).click(); __run(3); }, id);
          const a = await state(); await look(`explore_${hero}_${id}`);
          const w = await ev(() => __qa.walk(3, ['KeyW'])); const w2 = await ev(() => __qa.walk(2, ['KeyA', 'ShiftLeft'])); await look(`explore_${hero}_${id}_walk`);
          await ev(() => __qa.fight(3));
          if (a.mode !== 'campaign' || a.place !== id) throw new Error('did not arrive: ' + JSON.stringify(a));
          if (!w.finite || w.minY < -20) throw new Error('fell out of the world: ' + JSON.stringify(w));
          return { arrive: a, w, w2 };
        });
      }
      await step('explore:' + hero, 'Tab in Explore (the sandbox)', async () => { await key('Tab'); await ev(() => __run(0.1)); await look(`explore_${hero}_tab`); const v = await ev(() => ({ cur: Menu.cur, h: (document.getElementById('pg-h') || {}).textContent })); await p.keyboard.press('Escape'); await ev(() => __run(0.2)); return v; });
    }
  }
} catch (e) { log.faults.push({ seg: 'harness', err: String((e && e.stack) || e) }); console.error(e); }
finally { log.ended = new Date().toISOString(); try { log.focusLeft = await ev(() => window.__qaFocusLeft || []); } catch (e) {} save(); if (H) await H.close(); console.log(`\n${log.steps.length} steps, ${log.faults.length} faults → ${OUT}`); process.exit(0); }
