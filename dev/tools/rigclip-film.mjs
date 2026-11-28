// Dev-only (2026-11-28, the Club Fight slice): the rigged heroes played from their skeletal clips (js/rigwear.js RigClip, ?slice=club), in
// the game's own model viewer on the real GPU, each clip held at frames through it: contact sheets from the side and three quarters, and
// a film of the clips one after another.
//   node dev/tools/rigclip-film.mjs [heroes=vee,clyde] [clips=idle,run,...] [n=6] [film=run,run,parry,attack1,attack2,attack3] [out=dev/look-2026-11-28/track1]
import { open, ROOT } from '../headless.mjs';
import path from 'path';
import fs from 'fs';
import { execFileSync } from 'child_process';

const A = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const out = path.resolve(ROOT, A.out || 'dev/look-2026-11-28/track1'), tmp = path.join(out, 'frames'); fs.mkdirSync(tmp, { recursive: true });
const heroes = (A.heroes || 'vee,clyde').split(','), N = +(A.n || 6), W = 640, Hh = 720;
const H = await open({ path: '/?gpu=1&slice=club#viewer', w: W, h: Hh }), page = H.page;
const drawn = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
try {
  await page.waitForFunction(() => typeof Viewer !== 'undefined' && typeof Player !== 'undefined' && Player.figs, null, { timeout: 120000 });
  await page.waitForTimeout(3000); await page.keyboard.press('Space');
  await page.waitForFunction(() => Viewer.on, null, { timeout: 60000 }).catch(() => page.evaluate(() => Viewer.open('title')));
  await page.evaluate(() => { Viewer.rate = 0; Viewer.setBack('sheet'); document.getElementById('vw-bar').hidden = true; document.querySelector('.vw-top').style.visibility = 'hidden'; Viewer.lines.style.visibility = 'hidden'; if (Viewer.cap) Viewer.cap.style.visibility = 'hidden'; RigClip.hold = true; });
  const report = {};
  for (const hero of heroes) {
    await page.evaluate((h) => Viewer.hero(h), hero);
    await page.waitForFunction(() => { const w = Player.fig.wear; return w && w.isRig && w.player && w.weapon && w.frames > 2; }, null, { timeout: 60000 });
    const clips = A.clips ? A.clips.split(',') : await page.evaluate(() => Object.keys(Player.fig.wear.player.pack.clips));
    // (a clip at a time: its time set, held, drawn)
    const at = (name, t) => page.evaluate(({ name, t, hero }) => { const P = Player.fig.wear.player; RigClip.force(hero, name); if (P.now() !== name) P.play(name, { restart: true, fade: 0 }); P.a.t = t; P.b = null; P.fade = 1; RigClip.holdDt = 0; for (const c of Player.fig.wear.chains) c.ok = false; }, { name, t, hero }); // (the hair as the body carries it: a still has no swing)
    const view = (yaw, dist) => page.evaluate(({ yaw, dist }) => { Viewer.view(0); Viewer.yaw = yaw * Math.PI / 180; Viewer.sync(); Viewer.frameTo('body', true); Viewer.dist = Viewer.want.dist = dist; }, { yaw, dist });
    const dist = hero === 'clyde' ? 6.2 : 5.6;
    for (const [vn, yaw] of [['side', 90], ['34', 40]]) {
      await view(yaw, dist); const rows = [];
      for (const c of clips) { const D = await page.evaluate((c) => { const k = Player.fig.wear.player.pack.clips[c]; return (k.n - (k.loop ? 0 : 1)) / 30; }, c); const row = [];
        for (let i = 0; i < N; i++) { const t = (D * i) / (N - (D > 1.2 ? 0 : 1)) * 0.999; await at(c, t); await drawn(); await drawn(); const f = path.join(tmp, `${hero}_${vn}_${c}_${i}.png`); await page.screenshot({ path: f }); row.push(f); }
        const rf = path.join(tmp, `${hero}_${vn}_${c}.png`); execFileSync('magick', [...row, '-crop', `${W - 160}x${Hh - 40}+80+20`, '+repage', '-resize', '50%', '+append', '-gravity', 'NorthWest', '-fill', '#ffffff', '-pointsize', '18', '-annotate', '+8+6', c, rf]); rows.push(rf); }
      const sheet = path.join(out, `${hero}_${vn}_sheet.jpg`); execFileSync('magick', [...rows, '-append', '-quality', '85', sheet]); console.log('wrote', path.relative(ROOT, sheet));
    }
    // the film: the clips one after another, eased across as the game would, 30 frames a second, three quarters
    const film = (A.film || (hero === 'clyde' ? 'idle,run,run,parry,attack1,attack2,ram,blast' : 'idle,run,run,parry,attack1,attack2,attack3,air')).split(','), dir = path.join(tmp, hero + '_film'); fs.mkdirSync(dir, { recursive: true });
    await view(35, dist); let fi = 0;
    for (const c of film) { const D = await page.evaluate((c) => { const k = Player.fig.wear.player.pack.clips[c]; return (k.n - (k.loop ? 0 : 1)) / 30; }, c);
      await page.evaluate(({ c, hero }) => { RigClip.force(hero, c); Player.fig.wear.player.play(c, { restart: true }); }, { c, hero });
      for (let t = 0; t < D - 1e-6; t += 1 / 30) { await page.evaluate(() => { RigClip.holdDt = 1 / 60; const P = Player.fig.wear.player; P.a.t = Math.min(P.a.t + 1 / 30, P.a.c.n / 30); if (P.b) { P.b.t += 1 / 30; P.fade = Math.min(1, P.fade + 1 / 30 / P.fadeDur); if (P.fade >= 1) P.b = null; } }); await drawn(); await page.screenshot({ path: path.join(dir, String(fi++).padStart(4, '0') + '.png') }); } }
    const mp4 = path.join(out, `${hero}_film.mp4`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(dir, '%04d.png'), '-vf', 'crop=560:680:40:20', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]); console.log('wrote', path.relative(ROOT, mp4), fi, 'frames');
    report[hero] = await page.evaluate(() => ({ ...Player.fig.wear.stats(), J: Object.fromEntries(['hip', 'haR', 'tip', 'ftL'].map((k) => [k, Player.J[k].toArray().map((x) => +x.toFixed(2))])) }));
  }
  console.log(JSON.stringify(report));
  if (H.errs.length) console.log('errors:\n' + [...new Set(H.errs)].slice(0, 12).join('\n'));
} finally { await H.close(); }
