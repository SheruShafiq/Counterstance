// Dev-only: a hero in the model viewer (js/viewer.js), photographed from set angles in headless Chromium, on the grey sheet, the
// controls hidden. For judging a look beside its reference, the same frames every round (2026-11-23, Clyde's look B).
//   node dev/tools/viewer-shots.mjs hero=clyde set=cLook:B views=0,1,2,4 frame=body out=dev/look-2026-11-23/rB
//     set: Variant rows to switch first (id:key, comma-separated) · views: the viewer's VIEWS (0 front, 1 ¾, 2 side, 3 back ¾, 4 back,
//     5 above, 6 below) · yaws: degrees round the hero instead (pitch=: radians above) · frame: body, head, chest, hips, feet · dist: the camera's distance, if not the frame's · aimd: the height it looks at, moved (m) · js: a line of JavaScript run in the page first · wait: ms after the switch before it (a part fetched late: 1500) · hide: the figure's parts to hide (headM, hairM, clumpM, tieM, ...), to see what makes a shape · motion: a viewer pose
// Writes <out>_v<view>.png and prints the page's errors.
import { open, ROOT } from '../headless.mjs';
import path from 'path';

const A = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const hero = A.hero || 'clyde', views = (A.views || '0,1,2,4').split(',').map(Number), frame = A.frame || 'body', out = path.resolve(ROOT, A.out || 'dev/shots/viewer');
const sets = (A.set || '').split(',').filter(Boolean).map((s) => s.split(':'));
const H = await open({ path: '/#viewer', w: +(A.w || 800), h: +(A.h || 1200) }), page = H.page;
try {
  await page.waitForFunction(() => typeof Viewer !== 'undefined' && typeof Player !== 'undefined' && Player.figs, null, { timeout: 120000 });
  await page.waitForTimeout(3000); await page.keyboard.press('Space');
  await page.waitForFunction(() => Viewer.on, null, { timeout: 60000 }).catch(() => page.evaluate(() => Viewer.open('title')));
  await page.evaluate(async ({ hero, sets, motion, A_BACK, HIDE, JS, WAIT }) => {
    for (const [id, k] of sets) Variant.set(id, k);
    Viewer.rate = 1; Viewer.hero(hero); if (motion) Viewer.setMotion(motion); Viewer.setBack(A_BACK); // (rate: the Space that passed the title may have paused it)
    document.getElementById('vw-bar').hidden = true; document.querySelector('.vw-top').style.visibility = 'hidden'; Viewer.lines.style.visibility = 'hidden'; if (Viewer.cap) Viewer.cap.style.visibility = 'hidden';
    await new Promise((r) => setTimeout(r, WAIT));
    if (JS) (0, eval)(JS); // (js=: a line run in the page before the shots, for a quick test)
    const f = Player.figs[hero]; for (const k of HIDE) { let o = f[k]; if (!o) continue; if (o.mesh && !o.isObject3D) o = o.mesh; o.traverse ? o.traverse((m) => { if (m.material) m.material.visible = false; }) : (o.material.visible = false); }
  }, { hero, sets, motion: A.motion || null, A_BACK: A.back || 'sheet', HIDE: (A.hide || '').split(',').filter(Boolean), JS: A.js || '', WAIT: +(A.wait || 1500) });
  const yaws = A.yaws ? A.yaws.split(',').map(Number) : null; // (yaws=: degrees round the hero from their front, instead of the views; the shots named _y<deg>)
  for (const v of yaws || views) {
    await page.evaluate(({ v, yd, frame, dist, aimd, pitch }) => { Viewer.view(yd ? 0 : v); if (yd) { Viewer.yaw = v * Math.PI / 180; if (pitch !== null) Viewer.pitch = pitch; Viewer.sync(); } Viewer.frameTo(frame, true); if (dist) Viewer.dist = Viewer.want.dist = dist; if (aimd) Viewer.aim = Viewer.want.aim = Viewer.want.aim + aimd; }, { v, yd: !!yaws, frame, dist: A.dist ? +A.dist : 0, aimd: A.aimd ? +A.aimd : 0, pitch: A.pitch ? +A.pitch : null });
    await page.waitForTimeout(1200);
    const nm = `${out}_${yaws ? 'y' : 'v'}${v}.png`; await page.screenshot({ path: nm }); console.log('wrote', nm);
  }
  if (H.errs.length) console.log('errors:\n' + [...new Set(H.errs)].slice(0, 10).join('\n'));
} finally { await H.close(); }
