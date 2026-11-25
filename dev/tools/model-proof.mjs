// Dev-only (2026-11-25): the proof that a whole generated model can ride a hero's own rig (js/modelskin.js): Clyde in the model viewer,
// stood as the model stands (arms straight out), the user's Meshy 2 model bound to his skin's frames, then photographed standing and moving.
//   node dev/tools/model-proof.mjs [probe=1] [body=dev/look-2026-11-25/clyde_m2.body tex=dev/look-2026-11-25/clyde_m2.jpg]
//     [motions=turn,run] [yaws=0,40,90,180] [times=0.2,0.45] [out=dev/look-2026-11-25/proof] [show=both|model|ours] [cloth=1]
// probe=1: print his joints in that pose and what his figure is made of, and stop.
import { open, ROOT } from '../headless.mjs';
import path from 'path';
import fs from 'fs';

const A = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const out = path.resolve(ROOT, A.out || 'dev/look-2026-11-25/proof');
const H = await open({ path: '/?gl=1#viewer', w: +(A.w || 800), h: +(A.h || 1200) }), page = H.page;
const FIT = JSON.parse(fs.readFileSync(path.resolve(ROOT, A.fit || 'dev/look-2026-11-25/clyde_m2.fit.json'), 'utf8'));
// the rig stood as the model stands: its trunk and neck the model's lengths (the build's own numbers, set here for the proof only), the
// hands asked for far past their reach and the feet far under the floor, so the soft reach leaves the arms and legs straight
const TPOSE = `(() => { const b = Player.build, f = ${JSON.stringify(FIT)}, La = b.ua + b.fa; window.__build0 = window.__build0 || { ...b };
  const ys = (f.shoulderY - f.sole) * f.k, yh = (f.headY - f.sole) * f.k; b.torso = ys + 0.05 - b.hipH; b.neck = yh - (ys + 0.05) - b.headR; b.sw = f.shX * f.k;
  Player.standTall = 0; if (Player.embodied) Player.embodied.active = false; /* (the viewer's standing pose never steps the Embodied layer, js/embodied.js: what is drawn is its joints from before the viewer opened; stood aside, so the figure takes the pose asked for) */ Object.assign(VIEW_POSE, { hx: 0, hy: 0, hz: 0, yaw: 0, lean: 0, roll: 0, cYaw: 0, cLean: 0, hdP: 0, hdY: 0, rR: b.sw + 4 * La, aR: Math.PI / 2, yR: -0.05, rL: b.sw + 4 * La, aL: -Math.PI / 2, yL: -0.05, grip: 0, eR: 0, eL: 0, kR: 0, kL: 0, pR: 0, tR: 0, tL: 0, fRa: 0, fLa: 0, fRx: FOOTX, fLx: -FOOTX, fRz: 0, fLz: 0, fRy: -1, fLy: -1 }); })()`;
try {
  await page.waitForFunction(() => typeof Viewer !== 'undefined' && typeof Player !== 'undefined' && Player.figs, null, { timeout: 120000 });
  await page.waitForTimeout(3000); await page.keyboard.press('Space');
  await page.waitForFunction(() => Viewer.on, null, { timeout: 60000 }).catch(() => page.evaluate(() => Viewer.open('title')));
  await page.evaluate(() => {
    Variant.set('cLook', 'B'); Viewer.rate = 1; Viewer.hero('clyde'); Viewer.setBack('sheet');
    document.getElementById('vw-bar').hidden = true; document.querySelector('.vw-top').style.visibility = 'hidden'; Viewer.lines.style.visibility = 'hidden'; if (Viewer.cap) Viewer.cap.style.visibility = 'hidden';
    window.__viewPose = { ...VIEW_POSE };
  });
  await page.waitForTimeout(1500);
  await page.evaluate(TPOSE.replace(/FOOTX/g, A.footx || '0.17')); await page.evaluate(() => Viewer.setMotion('turn'));
  await page.waitForTimeout(800);
  if (A.probe) {
    const info = await page.evaluate(() => {
      const P = Player, f = P.fig, J = P.J, r = (v) => [+(v.x - P.x).toFixed(3), +(v.y - P.y).toFixed(3), +(v.z - P.z).toFixed(3)];
      const o = { yaw: P.yaw, scale: P.scale || 1, J: {}, parts: [], skin: null, keys: [] };
      for (const k of ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL']) o.J[k] = r(J[k]);
      f.group.updateMatrixWorld(true);
      const name = (m) => Object.keys(f).find((k) => f[k] === m || (f[k] && f[k].mesh === m)) || '?';
      f.group.traverse((m) => { if (m.isMesh) o.parts.push([name(m), m.visible && m.parent.visible ? 1 : 0, m.geometry.attributes.position.count, m.matrixWorld.elements.slice(12, 15).map((v, i) => +(v - [P.x, P.y, P.z][i]).toFixed(2)).join(',')]); });
      const S = f.skin; if (S) o.skin = { n: S.b.n, nS: S.b.nS, tris: S.b.idx.length / 3, nBody: S.b.nBody, parts: S.b.parts.map((q) => [q.name, q.k0, q.n]), shared: S.M.buffer instanceof SharedArrayBuffer, ka: S._ka ? S._ka.s : null };
      o.keys = Object.keys(f).filter((k) => f[k] && (f[k].isObject3D || f[k].mesh)).join(' ');
      o.cloth = { trousers: !!f.trousers, shells: f.shells ? f.shells.length : 0, lofts: f.lofts.length, ropes: f.ropes.length };
      o.group = f.group.matrixWorld.elements.map((v) => +v.toFixed(3)).join(',');
      return o;
    });
    console.log(JSON.stringify(info, null, 0).replace(/\],\[/g, '],\n[')); await page.screenshot({ path: out + '_probe.png' });
  } else {
    // the module, the model and its picture into the page; bound in the pose he stands in now
    await page.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'js/modelskin.js'), 'utf8') });
    const res = await page.evaluate(async ({ body, tex, fit, cloth }) => {
      const buf = await (await fetch(body)).arrayBuffer(); const f = Player.fig; HeroFigure.finishAll && HeroFigure.finishAll();
      const m = window.__ms = new ModelSkin(ModelSkin.parse(buf), tex); return m.bind(f, Player, fit, { cloth });
    }, { body: '/' + (A.body || 'dev/look-2026-11-25/clyde_m2.body'), tex: '/' + (A.tex || 'dev/look-2026-11-25/clyde_m2.jpg'), fit: FIT, cloth: !!A.cloth });
    console.log(JSON.stringify(res));
    const show = A.show || 'model';
    await page.evaluate((show) => { window.__ms.show(show); }, show);
    const shots = async (tag) => { for (const y of (A.yaws || '0,40,90,180').split(',').map(Number)) {
      await page.evaluate(({ y, frame, dist }) => { Viewer.view(0); Viewer.yaw = y * Math.PI / 180; Viewer.sync(); Viewer.frameTo(frame, true); if (dist) Viewer.dist = Viewer.want.dist = dist; }, { y, frame: A.frame || 'body', dist: A.dist ? +A.dist : 0 });
      for (const md of show.split('+')) { await page.evaluate((md) => window.__ms.show(md), md); await page.waitForTimeout(350); const nm = `${out}_${tag}_${md}_y${y}.png`; await page.screenshot({ path: nm }); console.log('wrote', nm); } } };
    // film=<motion>: that motion stepped a frame at a time (the viewer held, then moved on by 1/fps), each frame shot as ours and as the
    // model from one side, and the two joined side by side as an MP4 (needs ffmpeg on the PATH)
    if (A.film) {
      const fps = +(A.fps || 30), N = +(A.frames || 45), yaw = +(A.yaw || 40), dir = out + '_film'; fs.mkdirSync(dir, { recursive: true });
      await page.evaluate(({ mo, yaw }) => { Object.assign(VIEW_POSE, window.__viewPose); Viewer.rate = 1; Viewer.setMotion(mo); Viewer.view(0); Viewer.yaw = yaw * Math.PI / 180; Viewer.sync(); Viewer.frameTo('body', true); }, { mo: A.film, yaw });
      await page.waitForTimeout(1500); await page.evaluate(() => { Viewer.rate = 0; });
      const drawn = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      for (let i = 0; i < N; i++) {
        await page.evaluate((dt) => { Viewer.rate = 1; Viewer.tick(dt); Viewer.rate = 0; }, 1 / fps);
        for (const md of ['ours', 'model']) { await page.evaluate((md) => window.__ms.show(md), md); await drawn(); await page.screenshot({ path: path.join(dir, `${md}_${String(i).padStart(3, '0')}.png`) }); }
      }
      const { execFileSync } = await import('child_process');
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'ours_%03d.png'), '-framerate', String(fps), '-i', path.join(dir, 'model_%03d.png'), '-filter_complex', '[0:v]crop=640:1080:80:60[a];[1:v]crop=640:1080:80:60[b];[a][b]hstack=inputs=2,loop=loop=2:size=' + N + ':start=0', '-pix_fmt', 'yuv420p', '-crf', '18', out + '_' + A.film + '.mp4']);
      console.log('wrote', out + '_' + A.film + '.mp4', N, 'frames'); console.log(JSON.stringify(await page.evaluate(() => window.__ms.stats())));
    } else
    for (const mo of (A.motions || 'tpose,turn,run').split(',')) {
      if (mo === 'tpose') { await page.waitForTimeout(300); await shots('tpose'); continue; }
      await page.evaluate((mo) => { Object.assign(VIEW_POSE, window.__viewPose); Viewer.rate = 1; Viewer.setMotion(mo); if (mo === 'turn' && Player.embodied) Player.embodied.active = false; }, mo);
      await page.waitForTimeout(mo === 'turn' ? 1500 : 1300);
      if (mo === 'turn') { await shots('turn'); continue; }
      // a moving pose: held at a few moments of it (the viewer's Hold), shot from each side
      for (const [i, t] of (A.times || '0,0.17').split(',').map(Number).entries()) { await page.evaluate(() => { Viewer.rate = 1; }); await page.waitForTimeout(120 + t * 1000); await page.evaluate(() => { Viewer.rate = 0; }); await page.waitForTimeout(200); await shots(mo + i); }
    }
    console.log(JSON.stringify(await page.evaluate(() => window.__ms.stats())));
  }
  if (H.errs.length) console.log('errors:\n' + [...new Set(H.errs)].slice(0, 10).join('\n'));
} finally { await H.close(); }
