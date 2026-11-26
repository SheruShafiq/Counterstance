// Dev-only (2026-11-25): a whole generated model bound to a hero's own rig (js/modelskin.js), and that bind baked for the game.
// Clyde in the model viewer, stood as the model stands (straight, arms out), the model bound to his skin's frames, then shot or filmed.
//   node dev/tools/model-proof.mjs bake=models/clyde_m2.skin            the bind written as the file ?cmodel=1 loads
//   node dev/tools/model-proof.mjs worn=1 [gpu=1]                        no bind: the game's own ?cmodel=1, the baked file as a player gets it
//     [body=dev/look-2026-11-25/clyde_m2.body tex=models/clyde_m2.jpg fit=dev/look-2026-11-25/clyde_m2.fit.json]
//     [motions=tpose,turn,run,idle] [yaws=0,40,90,180] [frame=body|head|chest|hips|feet dist=<m> up=<m>: the framing, nearer, higher] [look=haR: the camera on a joint, dist from it] [times=0,0.17] [show=model|ours|ours+model] [out=dev/look-2026-11-25/proof]
//     [film=run frames=45 fps=30 yaw=40 cols=ours,model]: that motion a frame at a time as an MP4 (needs ffmpeg), its columns ours (his
//     own look), model, rigid (the model with its loose parts held still); the loose parts step with the film's frames (they run on the figures' clock)
//     [cloth=0]: ?ccloth=0, nothing loose
//   node dev/tools/model-proof.mjs worn=1 rig=1 ...                       the rigged model instead (?crig=1, js/rigwear.js: models/clyde_b)
import { open, ROOT } from '../headless.mjs';
import path from 'path';
import fs from 'fs';

const A = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const out = path.resolve(ROOT, A.out || 'dev/look-2026-11-25/proof'), worn = !!A.worn;
const FIT = JSON.parse(fs.readFileSync(path.resolve(ROOT, A.fit || 'dev/look-2026-11-25/clyde_m2.fit.json'), 'utf8'));
const H = await open({ path: `/?${A.gpu ? 'gpu=1' : 'gl=1'}&${A.rig ? 'crig=1&cmodel=0' : 'crig=0&cmodel=1'}${A.cloth === '0' ? '&ccloth=0' : ''}#viewer`, w: +(A.w || 800), h: +(A.h || 1200) }), page = H.page;
// the rig stood as the model stands: the hands asked for far past their reach and the feet far under the floor, so the soft reach leaves
// the arms and legs straight. (The viewer's standing pose never steps the Embodied layer, js/embodied.js: what is drawn is its joints
// from before the viewer opened; stood aside, so the figure takes the pose asked for)
const TPOSE = () => { const b = Player.build, La = b.ua + b.fa; Player.standTall = 0; if (Player.embodied) Player.embodied.active = false;
  Object.assign(VIEW_POSE, { hx: 0, hy: 0, hz: 0, yaw: 0, lean: 0, roll: 0, cYaw: 0, cLean: 0, hdP: 0, hdY: 0, rR: b.sw + 4 * La, aR: Math.PI / 2, yR: -0.05, rL: b.sw + 4 * La, aL: -Math.PI / 2, yL: -0.05, grip: 0, eR: 0, eL: 0, kR: 0, kL: 0, pR: 0, tR: 0, tL: 0, fRa: 0, fLa: 0, fRx: 0.17, fLx: -0.17, fRz: 0, fLz: 0, fRy: -1, fLy: -1 }); Viewer.setMotion('turn'); };
try {
  await page.waitForFunction(() => typeof Viewer !== 'undefined' && typeof Player !== 'undefined' && Player.figs, null, { timeout: 120000 });
  await page.waitForTimeout(3000); await page.keyboard.press('Space');
  await page.waitForFunction(() => Viewer.on, null, { timeout: 60000 }).catch(() => page.evaluate(() => Viewer.open('title')));
  await page.evaluate(() => { Viewer.rate = 1; Viewer.hero('clyde'); Viewer.setBack('sheet');
    document.getElementById('vw-bar').hidden = true; document.querySelector('.vw-top').style.visibility = 'hidden'; Viewer.lines.style.visibility = 'hidden'; if (Viewer.cap) Viewer.cap.style.visibility = 'hidden';
    window.__viewPose = { ...VIEW_POSE }; });
  await page.waitForTimeout(1500);
  if (!worn) {
    await page.evaluate(TPOSE); // (and waited for: the rig eases into a pose over its frames, few of them a second here)
    await page.waitForFunction(() => { const J = Player.J; return Math.abs(J.haR.y - J.shR.y) < 0.01 && Math.abs(J.haL.y - J.shL.y) < 0.01 && J.haR.distanceTo(J.shR) > 0.5 && J.haL.distanceTo(J.shL) > 0.5; }, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    const res = await page.evaluate(async ({ body, tex, fit, bake }) => {
      const m = ModelSkin.parse(await (await fetch(body)).arrayBuffer()), f = Player.fig; HeroFigure.finishAll();
      // (the picture's pixels: a zone may be told by its brightness, the white rope from the dark skirts)
      const im = new Image(); im.src = tex; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const pix = { w: cv.width, h: cv.height, data: cx.getImageData(0, 0, cv.width, cv.height).data };
      if (f.wear) { f.dress.remove(f.wear.mesh); f.wear.show('ours'); f.wear.dispose(); } const d = ModelSkin.bind(m, f, Player, fit, { pix }); CModel.data = d; CModel.pic = tex; delete f.wear; // (what the page had loaded, if anything, put away: the new bind is worn the game's own way)
      let b64 = null; if (bake) { const u = ModelSkin.pack(d); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); b64 = btoa(s); }
      return { info: d.info, b64 };
    }, { body: '/' + (A.body || 'dev/look-2026-11-25/clyde_m2.body'), tex: '/' + (A.tex || 'models/clyde_m2.jpg'), fit: FIT, bake: !!A.bake });
    console.log(JSON.stringify(res.info));
    if (A.bake) { const p = path.resolve(ROOT, A.bake); fs.writeFileSync(p, Buffer.from(res.b64, 'base64')); console.log('wrote', p, fs.statSync(p).size, 'bytes'); }
  }
  await page.waitForFunction(() => Player.fig.wear && Player.fig.wear.frames > 2, null, { timeout: 30000 });
  const modes = (A.show || 'model').split('+');
  const shots = async (tag) => { for (const y of (A.yaws || '0,40,90,180').split(',').map(Number)) {
    await page.evaluate(({ y, frame, dist, up, look }) => { Viewer.view(0); Viewer.yaw = y * Math.PI / 180; Viewer.sync(); Viewer.frameTo(frame, true); if (dist) Viewer.dist = Viewer.want.dist = dist; if (up) Viewer.aim = Viewer.want.aim = Viewer.aim + up;
      // (look=<joint>: the camera on that joint instead, dist from it (default 0.6), turned with the view)
      if (look && !R.camera.__lk) { const lk = R.camera.lookAt.bind(R.camera); R.camera.__lk = 1; R.camera.lookAt = function (x, y, z) { const J = Player.J[window.__look]; if (!J || typeof x !== 'number') return lk(x, y, z); const d = window.__lookD, a = Viewer.heroYaw + Viewer.yaw; this.position.set(J.x + Math.sin(a) * d, J.y + d * 0.25, J.z + Math.cos(a) * d); return lk(J.x, J.y, J.z); }; }
      window.__look = look; window.__lookD = dist || 0.6; }, { y, frame: A.frame || 'body', dist: A.dist ? +A.dist : 0, up: A.up ? +A.up : 0, look: A.look || null });
    for (const md of modes) { await page.evaluate((md) => Player.fig.wear.show(md), md); await page.waitForTimeout(450); const nm = `${out}_${tag}_${md}_y${y}.png`; await page.screenshot({ path: nm }); console.log('wrote', nm); } } };
  const motion = (mo) => page.evaluate((mo) => { Object.assign(VIEW_POSE, window.__viewPose); Viewer.rate = 1; Viewer.setMotion(mo); if (mo === 'turn' && Player.embodied) Player.embodied.active = false; }, mo);
  if (A.film) {
    const fps = +(A.fps || 30), N = +(A.frames || 45), dir = out + '_film'; fs.mkdirSync(dir, { recursive: true });
    await motion(A.film); await page.evaluate((yaw) => { Viewer.view(0); Viewer.yaw = yaw * Math.PI / 180; Viewer.sync(); Viewer.frameTo('body', true); }, +(A.yaw || 40));
    await page.waitForTimeout(1500); await page.evaluate((mo) => { Viewer.setMotion(mo); Viewer.rate = 0; }, A.film); // (the rig a moment to leave the stance it was bound in; then the motion from its start, held)
    const cols = (A.cols || 'ours,model').split(','); if (A.eval) await page.evaluate(A.eval); // (eval=: a line run in the page before the film, to try a setting)
    const drawn0 = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    // (the same film every run: the motion from its start, a second of it stepped by the film's clock before the first frame is kept)
    for (let i = 0; i < 30; i++) { await page.evaluate((dt) => { Viewer.rate = 1; Viewer.tick(dt); Viewer.rate = 0; }, 1 / fps); await drawn0(); }
    const drawn = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    for (let i = 0; i < N; i++) {
      await page.evaluate((dt) => { Viewer.rate = 1; Viewer.tick(dt); Viewer.rate = 0; }, 1 / fps);
      for (const md of cols.filter((c) => c !== 'rigid').concat(cols.filter((c) => c === 'rigid'))) { await page.evaluate((md) => { const w = Player.fig.wear; w.rigidOnly = md === 'rigid'; w.show(md === 'ours' ? 'ours' : 'model'); }, md); await drawn(); await page.screenshot({ path: path.join(dir, `${md}_${String(i).padStart(3, '0')}.png`) }); }
      await page.evaluate(() => { Player.fig.wear.rigidOnly = false; });
    }
    const { execFileSync } = await import('child_process');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...cols.flatMap((c) => ['-framerate', String(fps), '-i', path.join(dir, c + '_%03d.png')]), '-filter_complex', cols.map((c, i) => `[${i}:v]crop=640:1080:80:60[c${i}]`).join(';') + ';' + cols.map((c, i) => `[c${i}]`).join('') + (cols.length > 1 ? `hstack=inputs=${cols.length},` : '') + 'loop=loop=2:size=' + N + ':start=0', '-pix_fmt', 'yuv420p', '-crf', '18', out + '_' + A.film + '.mp4']);
    console.log('wrote', out + '_' + A.film + '.mp4', N, 'frames');
  } else for (const mo of (A.motions || 'turn,run').split(',')) {
    if (mo === 'tpose') { await page.evaluate(TPOSE); await page.waitForTimeout(600); await shots('tpose'); continue; }
    await motion(mo); await page.waitForTimeout(1400);
    if (mo === 'turn') { await shots('turn'); continue; }
    // a moving pose: held at a few moments of it (the viewer's Hold), shot from each side
    for (const [i, t] of (A.times || '0,0.17').split(',').map(Number).entries()) { await page.evaluate(() => { Viewer.rate = 1; }); await page.waitForTimeout(120 + t * 1000); await page.evaluate(() => { Viewer.rate = 0; }); await page.waitForTimeout(200); await shots(mo + i); }
  }
  console.log(JSON.stringify(await page.evaluate(() => ({ ...Player.fig.wear.stats(), gpu: !!window.CS_GPU, missing: window.WGPU && WGPU.missing ? WGPU.missing.size : null }))));
  if (H.errs.length) console.log('errors:\n' + [...new Set(H.errs)].slice(0, 10).join('\n'));
} finally { await H.close(); }
