// Dev-only: the Lab, headless, for a session that can't see or hear (not shipped). Pictures go to dev/shots/.
//   node dev/lab/report.mjs boot                              the Lab boots without errors; a screenshot of it
//   node dev/lab/report.mjs sound "Sound.parry({})" [secs]    render a sound: its spectrogram (PNG) and the checklist
//   node dev/lab/report.mjs code dev/lab/my_sound.js [k]      render a sound written against audio.js's kit (a file)
//   node dev/lab/report.mjs motion s1 [s2 ...]                an attack's blade path and speed: a chart (PNG) and numbers
//   node dev/lab/report.mjs mask "parry;;hit" [opts]            can you hear it in a fight: its margin over a busy fight per band, laptop and phone
//   node dev/lab/report.mjs bed [opts]                        the fight bed (Q154): audible at Low and Full, laptop and phone?
//   node dev/lab/report.mjs sheet [regex] [opts]              every sound (or those matching): a contact sheet, classic beside new, and a table
//     opts: --bed off|low|full (the fight bed in the bed, default low) · --busy 1 (the fight's density) · --music file.mp3 [--music-db -14]
//           · --phone (the phone's numbers raise flags too; off by default since 2026-10-12)
//           · --try soundLevels=fixed (a Try options row set first; repeat for more)
//   node dev/lab/report.mjs levels                            every deep sound against the sound it replaced, both settled: the correction each needs
//   node dev/lab/report.mjs smoke                             every tab driven once (run it after changing the Lab)
// Several sounds: separate them with ';;'.
import fs from 'fs';
import path from 'path';
import { open, SHOTS } from '../headless.mjs';

const [cmd = 'boot', ...rest] = process.argv.slice(2);
const H = await open({ path: '/lab', w: +(process.env.W || (cmd === 'smoke' ? 800 : 1280)), h: +(process.env.H || (cmd === 'smoke' ? 450 : 720)) });
const { page } = H;
await page.waitForFunction(() => window.Lab && window.LabSound, null, { timeout: 60000 });
const slug = (s) => s.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').slice(0, 60);
let code = 0;
try {
  if (cmd === 'boot') {
    await page.evaluate(() => new Promise((r) => setTimeout(r, 1500)));
    await page.screenshot({ path: path.join(SHOTS, 'lab_boot.png') });
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#lab .tabs button')].map((b) => b.textContent));
    console.log(`tabs: ${tabs.join(', ')} · errors: ${H.errs.length ? H.errs.join(' | ') : 'none'} · dev/shots/lab_boot.png`);
    if (H.errs.length) code = 1;
  } else if (cmd === 'sound' || cmd === 'code') {
    const items = cmd === 'sound' ? rest[0].split(';;').map((s) => s.trim()) : [fs.readFileSync(rest[0], 'utf8')];
    const secs = +(cmd === 'sound' ? rest[1] : 0) || 3, k = +(rest[1] || 1);
    for (const it of items) {
      const r = await page.evaluate(async ([it, secs, isCode, k]) => {
        const fn = isCode ? (() => { const f = LabSound.compile(it); return () => f({ k }); })() : new Function(it);
        await LabSound.render(fn, isCode ? 'code k=' + k : it, secs);
        const c = document.querySelectorAll('#lab canvas.view')[0];
        return { png: c.toDataURL('image/png'), text: document.querySelectorAll('#lab .out')[0].textContent };
      }, [it, secs, cmd === 'code', k]);
      const name = 'sound_' + slug(cmd === 'code' ? path.basename(rest[0], '.js') + '_k' + k : it);
      fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.png.split(',')[1], 'base64'));
      console.log(`── ${cmd === 'code' ? rest[0] : it}  → dev/shots/${name}.png\n${r.text}\n`);
    }
  } else if (cmd === 'mask' || cmd === 'bed' || cmd === 'sheet') { // can you hear it (dev/lab/mask.js; docs/guide/testing.md, "Can you hear it")
    const opt = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d; }, pos = rest.filter((a, i) => !a.startsWith('--') && !(i && rest[i - 1].startsWith('--')));
    await page.evaluate(() => { if (window.R && R.render) R.render = () => {}; }); // (no drawing: the game's frame in software WebGL starved the renders, ~10 min for a dozen sounds)
    const tries = rest.flatMap((a, i) => (rest[i - 1] === '--try' ? [a.split('=')] : []));
    if (tries.length) await page.evaluate((t) => { for (const [id, k] of t) Variant.v[id] = k; }, tries);
    const o = { bed: opt('bed', 'low'), busy: +opt('busy', 1), musicDb: +opt('music-db', -14), phone: rest.includes('--phone') }, mf = opt('music', null);
    const music = mf ? fs.readFileSync(mf).toString('base64') : null;
    const r = await page.evaluate(async ([cmd, pos, o, music]) => {
      const M = await import('/dev/lab/mask.js'), out = [], S = Sound._kit.ctx || new AudioContext(); M.PHONE.flag = !!o.phone;
      if (music) { const bin = Uint8Array.from(atob(music), (ch) => ch.charCodeAt(0)); o.music = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(bin.buffer); }
      void S; const beds = new Map(), bedFor = async (label, extra = {}) => { const k = JSON.stringify([label, extra]); if (!beds.has(k)) beds.set(k, M.bedStats(await M.bedOf({ ...o, without: label, ...extra }))); return beds.get(k); };
      // the bed only changes for the sounds the fight itself plays; every other sound shares one
      const inFight = new Set(M.FIGHT.map((f) => f[0])), keyOf = (l) => { const x = M.EXTRA[l], n = Array.isArray(x) ? x[0] : l; return inFight.has(n) ? l : null; };
      if (cmd === 'mask') {
        for (const label of pos[0].split(';;').map((s) => s.trim())) for (const classic of M.hasClassic(label) ? [true, false] : [true]) {
          const buf = await M.target(label, { classic }), J = {}; for (const bed of ['off', 'low', 'full']) J[bed] = M.judge(label, buf, await bedFor(keyOf(label), { bed }));
          const f = (v) => (v <= -90 ? 'gone' : (v >= 0 ? '+' : '') + v.toFixed(1)), j = J[o.bed] || J.low;
          out.push(`── ${label}${M.hasClassic(label) ? (classic ? ' · classic (the default)' : ' · new') : ''} [${j.kind}, bar ${j.bar}] · ${j.lufs.toFixed(1)} LUFS alone\n` +
            `  over a busy fight, dB in its best own band (laptop / phone), the fight bed off, low, full: ${['off', 'low', 'full'].map((b) => `${f(J[b].laptop.best)} @${J[b].laptop.bestBand} / ${f(J[b].phone.best)} @${J[b].phone.bestBand}`).join(' · ')}` +
            (j.flags.length ? '\n  ' + j.flags.join('\n  ') : '\n  clear'));
        }
        return { text: out.join('\n\n') };
      }
      if (cmd === 'bed') { // Q154: the fight bed as the sound, the busy fight (without it) as the bed; and what it adds under the fight
        const fightOnly = M.bedStats(await M.bedOf({ ...o, bed: 'off' }));
        for (const mode of ['low', 'full']) {
          const alone = await M.bedOf({ ...o, bed: mode, fight: false }), bedS = M.bedStats(alone, 0.5), m = (dev) => { const per = [...bedS[dev]].map((b, i) => 10 * Math.log10((b + 1e-20) / (fightOnly[dev][i] + 1e-20))); return per; };
          const both = M.bedStats(await M.bedOf({ ...o, bed: mode })), lift = (dev) => [...both[dev]].map((b, i) => 10 * Math.log10((b + 1e-20) / (fightOnly[dev][i] + 1e-20)));
          for (const dev of ['laptop', 'phone']) { const per = m(dev), L = lift(dev), best = per.reduce((a, v, i) => (v > per[a] ? i : a), 0);
            out.push(`fight bed ${mode}, ${dev}: its typical moment against the fight's typical moment, per band (dB): ${M.BANDS.map((b, i) => `${b.name} ${per[i] >= 0 ? '+' : ''}${per[i].toFixed(1)}`).join(' · ')}\n    best: ${per[best].toFixed(1)} dB at ${M.BANDS[best].name} Hz · what it adds to the fight's typical moment: ${M.BANDS.map((b, i) => `${b.name} ${L[i] >= 0 ? '+' : ''}${L[i].toFixed(1)}`).join(' · ')}`); }
        }
        // and how alike the fight's own sounds are (FB-517, "It's all the same"): each one's nearest in shape, and where its weight sits
        const P = {}, W = {}; for (const [n] of M.FIGHT) { const b = await M.target(n === 'parry' ? 'parry' : n); P[n] = M.profile(b); W[n] = M.BANDS[P[n].indexOf(0)].name; }
        out.push('\nhow alike the fight\'s sounds are in shape (1 = the same, under ~0.6 = clearly different), and the band each one\'s weight sits in:');
        for (const n of Object.keys(P)) { const near = Object.keys(P).filter((k) => k !== n).map((k) => [k, M.alike(P[n], P[k])]).sort((a, b) => b[1] - a[1]);
          out.push(`  ${n.padEnd(12)} weight at ${W[n].padStart(4)} Hz · nearest: ${near.slice(0, 3).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}`); }
        return { text: out.join('\n') };
      }
      // the sheet: every sound, classic (the default) beside new where they differ; pages of 60 sounds
      const re = pos[0] ? new RegExp(pos[0]) : null, list = M.names().filter((n) => !re || re.test(n)), tiles = [], rows = [], pages = [];
      for (const label of list) {
        const sets = M.hasClassic(label) ? [['classic', true], ['new', false]] : [['', true]];
        for (const [set, classic] of sets) { let buf; try { buf = await M.target(label, { classic }); } catch (e) { rows.push({ label, set, err: String(e.message || e) }); continue; }
          const j = M.judge(label, buf, await bedFor(keyOf(label), {})); rows.push({ label, set, kind: j.kind, bar: j.bar, laptop: +j.laptop.best.toFixed(1), at: j.laptop.bestBand, phone: +j.phone.best.toFixed(1), lufs: +j.lufs.toFixed(1), bass: Math.round(j.bass * 100), flags: j.flags });
          tiles.push(M.tile(buf, j, { set })); if (!sets[1] || set === 'new') { if (!sets[1]) tiles.push(null); } }
        if (tiles.length >= 120) { pages.push(M.sheet(tiles.splice(0), { cols: 6, title: `Can you hear it: each sound over a busy fight (fight bed ${o.bed}), laptop and simulated phone; classic | new where they differ` })); }
      }
      if (tiles.length) pages.push(M.sheet(tiles, { cols: 6, title: `Can you hear it (fight bed ${o.bed})` }));
      return { rows, pages };
    }, [cmd, pos, o, music]);
    if (r.text) console.log(r.text);
    if (r.pages) {
      r.pages.forEach((p, i) => fs.writeFileSync(path.join(SHOTS, `mask_sheet_${i + 1}.png`), Buffer.from(p.split(',')[1], 'base64')));
      const ok = r.rows.filter((x) => !x.err), bad = ok.filter((x) => x.laptop < x.bar).sort((a, b) => a.laptop - a.bar - (b.laptop - b.bar)), gone = !o.phone ? [] : ok.filter((x) => x.laptop >= x.bar && x.phone < x.bar).sort((a, b) => a.phone - b.phone);
      const md = ['| sound | set | kind (bar) | laptop dB | phone dB | LUFS | bass % | flags |', '|---|---|---|---|---|---|---|---|', ...r.rows.map((x) => x.err ? `| ${x.label} | ${x.set} | error: ${x.err} | | | | | |` : `| ${x.label} | ${x.set} | ${x.kind} (${x.bar}) | ${x.laptop} @${x.at} | ${x.phone} | ${x.lufs} | ${x.bass} | ${x.flags.join('; ')} |`)];
      fs.writeFileSync(path.join(SHOTS, 'mask_table.md'), md.join('\n') + '\n');
      const say = (x) => `  ${x.label}${x.set ? ' · ' + x.set : ''} [${x.kind}, bar ${x.bar}]: laptop ${x.laptop}, phone ${x.phone <= -90 ? 'gone' : x.phone}${x.flags.length > 1 ? ' · ' + x.flags.slice(1).join('; ') : ''}`;
      console.log(`${r.rows.length} renders: ${bad.length} buried in a fight on a laptop, ${gone.length} more only on a phone; ${r.rows.filter((x) => x.err).length} errors · dev/shots/mask_sheet_1..${r.pages.length}.png, dev/shots/mask_table.md`);
      console.log('buried in a fight, the worst:'); for (const x of bad.slice(0, 15)) console.log(say(x));
      if (o.phone) console.log('clear on a laptop, lost on a phone, the worst:'); for (const x of gone.slice(0, 10)) console.log(say(x));
    }
  } else if (cmd === 'levels') {
    await page.evaluate(() => { if (window.R && R.render) R.render = () => {}; }); // (CS-230, 2026-10-12: the deep sounds were level-matched on renders that shaved a sound's start; this
    // measures each against the sound it replaced, both through the whole chain on a settled compressor, and prints the correction.
    // `OLD` is how the replaced sound is played (classic, the default set); the swing is meant 5 dB over its old one (FB-507))
    const r = await page.evaluate(async () => {
      Settings.v.bakeSfx = false; Settings.v.classicSfx = true; Sound._force(true);
      const say = (n) => (o) => Sound.say(n, o), OLD = { swing: say('swing'), hit: say('hit'), land: (o) => Sound.land(o.v >= 25, o.v), enemyDeath: (o) => Sound.enemyDeath(o),
        enemySwing: (o) => Sound.enemySwing(o), enemyHit: (o) => Sound.enemyHit(o), enemyBlock: (o) => Sound.enemyBlock({ n: 0, ...o }), stagger: (o) => Sound.stagger(o), glintEnemy: say('glintEnemy'),
        step: (o) => Sound.step(0, o.heavy || 0), jump: () => Sound.jump(), doubleJump: say('doubleJump'), dash: say('dash'), wallKick: say('wallKick'), wallKickOff: say('wallKickOff'), kneeHurt: say('kneeHurt'),
        block: (o) => Sound.block(o), rust: () => Sound.rust(), hurt: (o) => Sound.hurt(o), death: () => Sound.death(), killConfirm: (o) => Sound.killConfirm(o), bodyLand: say('bodyLand'), wheelHit: say('wheelHit') };
      const OVER = { swing: 5 }, K = (b) => 20 * Math.log10(Deep.loudK(b.getChannelData(0), b.getChannelData(1), b.sampleRate) + 1e-9), rows = [];
      for (const [name, D] of Object.entries(Sound.DEEP)) { if (!OLD[name]) continue;
        for (let vi = 0; vi < D.vs.length; vi++) { const V = D.vs[vi]; let d = 0, o = 0; const N = 4;
          for (let t = 0; t < V.n; t++) d += K(await Sound._render(() => Sound._deepOff(name, { ...V.o }, t, true), 3)) / V.n;
          // (each at a later moment: some old sounds ignore a call too soon after their last, and every offline render's clock starts at 0)
          for (let t = 0; t < N; t++) o += K((await Sound._renderTimeline([[0.5 + 0.25 * (vi * N + t), () => OLD[name]({ ...V.o })]], 3.5 + 0.25 * (vi * N + t))).buf) / N;
          rows.push({ name, vi, o: JSON.stringify(V.o), ref: D.ref(vi), deep: d, old: o, fix: o + (OVER[name] || 0) - d }); } }
      Sound._force(false); return rows; });
    for (const x of r) console.log(`${(x.name + ' ' + x.vi).padEnd(15)} ${x.o.padEnd(20)} deep ${x.deep.toFixed(1)} · replaced ${x.old.toFixed(1)} dB → ${x.fix >= 0 ? '+' : ''}${x.fix.toFixed(1)} dB`);
    console.log('\nas a table (dB per variant):\n' + Object.entries(r.reduce((a, x) => ((a[x.name] ||= []).push(+x.fix.toFixed(1)), a), {})).map(([k, v]) => `${k}: [${v.join(', ')}]`).join(', '));
  } else if (cmd === 'motion') {
    for (const atk of rest.length ? rest : ['s1']) {
      const r = await page.evaluate(async (atk) => { Lab.show('motion'); return LabMotion.report(atk); }, atk);
      if (r.error) { console.log(`── ${atk}: ${r.error}`); code = 1; continue; }
      fs.writeFileSync(path.join(SHOTS, 'motion_' + slug(atk) + '.png'), Buffer.from(r.png.split(',')[1], 'base64'));
      console.log(`── ${atk}  → dev/shots/motion_${slug(atk)}.png\n${r.text}\n`);
    }
  } else if (cmd === 'smoke') { // every tab, driven once: what a session runs after changing the Lab
    const r = await page.evaluate(async () => {
      const out = [], wait = (ms) => new Promise((res) => setTimeout(res, ms)), errs0 = [];
      const oe = console.error; console.error = (...a) => { errs0.push(a.map(String).join(' ').slice(0, 200)); oe(...a); };
      // Sound: the built-in stack, a copy of a game sound, and the charge sweep
      Lab.show('sound'); LabSound.gen(); const code = document.querySelector('#lab textarea').value;
      await LabSound.render(() => LabSound.compile(code)({ k: 1 }), 'stack', 2); out.push('sound: stack ' + LabSound.cur.A.m.lengthS.toFixed(2) + ' s');
      await LabSound.render(() => LabSound.compile(Sound.block.toString())({ heavy: true }), 'copy of block', 2); out.push('sound: copy of block ' + LabSound.cur.A.m.peakDb.toFixed(1) + ' dB');
      // Particles: every effect once, then each preset
      Lab.show('fx'); let n = 0; for (const [k, d] of Object.entries(LabFX.FXS)) { const v = {}; for (const [pn, s] of Object.entries(d.p)) v[pn] = s.v; LabFX.run(d.code(v), LabFX.pt(), LabFX.aim()); n++; }
      for (const pr of Object.values(LabFX.PRESETS)) { LabFX.stack.length = 0; LabFX.stack.push(...JSON.parse(JSON.stringify(pr))); LabFX.fireStack(); }
      await wait(400); out.push(`particles: ${n} effects and ${Object.keys(LabFX.PRESETS).length} presets fired, ${FX.list.length} alive`);
      // Cloth: the Lab's solver with bend and collision, and the cape, for a second of running
      Lab.show('cloth'); Object.assign(LabCloth.solver, { on: true, collide: true, bend: 0.6, iters: 8, inertia: 0.3 }); LabCloth.cape.on = true; LabCloth.build();
      Player.vx = 8; await wait(1000); Player.vx = 0;
      const P = LabCloth.C.pts; let bad = 0; for (const x of P) if (!Number.isFinite(x)) bad++;
      out.push(`cloth: cape ${LabCloth.C.n} points, ${bad} not finite; scarf tip y ${Player.scarf.pts[Player.scarf.pts.length - 1].y.toFixed(2)}`);
      LabCloth.solver.on = false; LabCloth.cape.on = false; LabCloth.C.mesh.visible = false;
      // Motion: the clip lint and one measurement
      Lab.show('motion'); const L = LabMotion.lint(); const m = LabMotion.report('s2'); out.push(`motion: lint ${L.length} findings; s2 measured: ${m.error || 'peak at ' + m.peakT.toFixed(3) + ' s'}`);
      // Music: two generated stems and a stinger, the heat up, a gather and a release
      Lab.show('music'); const c = Sound.ctx || (Sound.init(), Sound.ctx), mk = (f, s) => { const b = c.createBuffer(2, c.sampleRate * s, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = Math.sin(i / c.sampleRate * f * 6.283) * 0.1; } return b; };
      const M = LabMusic; M.stems.push({ name: 'base', buf: mk(110, 2), role: 'base', heat: 0, vol: 1, fade: 0.5 }, { name: 'layer', buf: mk(220, 2), role: 'layer', heat: 0.3, vol: 1, fade: 0.5 }, { name: 'held', buf: mk(330, 2), role: 'held', heat: 0, vol: 1, fade: 0.5 }, { name: 'sting', buf: mk(440, 1), role: 'stinger', heat: 0, vol: 1, fade: 0.5 });
      M.heatMode = 'manual'; M.manual = 1; document.querySelectorAll('#lab .b').forEach((b) => { if (b.textContent === '▶ Play') b.click(); });
      await wait(1500); const heatOk = M.heat > 0.3;
      // a real gather: E held (as the keyboard would), let go after the first level
      Combat.debt = Math.ceil(COUNTER_FORMS.release.debt) + 1; Input.keys.add('KeyE'); for (const a of Input.actionsFor('KeyE')) Input.press(a);
      await wait(800); const gathered = M.gathered; Input.keys.delete('KeyE');
      let relAt = null; Lab.onFrame(() => { if (relAt === null && Game.release) relAt = c.currentTime; }); // the same frame the music sees it
      for (let i = 0; i < 100 && relAt === null; i++) await wait(50);
      await wait(200);
      out.push(`music: heat ${M.heat.toFixed(2)} (${heatOk ? 'rose' : 'DID NOT rise'}), gather ${gathered ? 'pulled back to the held voice' : 'NOT seen'}, ${relAt === null ? 'no release seen' : `bars restarted ${Math.abs(M.t0 - relAt) < 0.1 ? 'at the release' : 'NOT at the release (' + (M.t0 - relAt).toFixed(2) + ' s off)'}`}`);
      if (Game.release) Game.endCounter(); document.querySelectorAll('#lab .b').forEach((b) => { if (b.textContent === '■ Stop') b.click(); });
      console.error = oe; return { out, errs: errs0 };
    });
    console.log(r.out.join('\n')); if (r.errs.length) { console.log('errors:', r.errs.slice(0, 5).join(' | ')); code = 1; }
    await page.screenshot({ path: path.join(SHOTS, 'lab_smoke.png') });
  } else { console.log('commands: boot · sound "<js>" [secs] · code <file> [k] · motion <attack...>'); code = 2; }
} catch (e) { console.log('error:', e.message.split('\n')[0]); code = 1; }
if (H.errs.length && cmd !== 'boot') console.log('page errors:', H.errs.slice(0, 3).join(' | '));
await H.close();
process.exit(code);
