// Dev-only: the Lab, headless, for a session that can't see or hear (not shipped). Pictures go to dev/shots/.
//   node dev/lab/report.mjs boot                              the Lab boots without errors; a screenshot of it
//   node dev/lab/report.mjs sound "Sound.parry({})" [secs]    render a sound: its spectrogram (PNG) and the checklist
//   node dev/lab/report.mjs code dev/lab/my_sound.js [k]      render a sound written against audio.js's kit (a file)
//   node dev/lab/report.mjs motion s1 [s2 ...]                an attack's blade path and speed: a chart (PNG) and numbers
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
