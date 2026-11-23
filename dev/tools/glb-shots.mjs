// Dev-only: a reference model (.glb) photographed headless from set angles, the way viewer-shots photographs a hero, so the two can be
// laid side by side or over each other (2026-11-23: the user's Meshy and Tripo models of Clyde's look B).
//   node dev/tools/glb-shots.mjs src=dev/look-2026-11-23/models/clyde_meshy1.glb yaws=0,35,90,180 focus=body out=dev/look-2026-11-23/ref_m1
//     yaws: degrees round it (0 its front as modelled) · focus: body or head · sil=1: black on light grey · vc=1: its vertex colours · headAt: how far down from its top the head view looks (share of its height) · w, h: the picture's size
// Writes <out>_<yaw>.png and prints the model's size, triangles, materials and whether it's rigged.
import { open, ROOT } from '../headless.mjs';
import path from 'path';

const A = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const src = '/' + (A.src || '').replace(/\\/g, '/'), out = path.resolve(ROOT, A.out || 'dev/shots/glb'), yaws = (A.yaws || '0,35,90,180').split(',').map(Number);
const H = await open({ w: +(A.w || 600), h: +(A.h || 900) }), page = H.page; // (open() waits for the game to boot; then this page)
try {
  await page.goto(`http://127.0.0.1:${H.port}/dev/tools/glb-view.html?src=${encodeURIComponent(src)}${A.sil ? '&sil=1' : ''}${A.vc ? '&vc=1' : ''}${A.headAt ? '&headAt=' + A.headAt : ''}`);
  await page.waitForFunction(() => window.info, null, { timeout: 180000 });
  console.log(JSON.stringify(await page.evaluate(() => window.info)));
  for (const y of yaws) { await page.evaluate(({ y, f }) => window.frame(y, f), { y, f: A.focus || 'body' }); await page.waitForTimeout(150); await page.screenshot({ path: `${out}_${y}.png` }); }
  console.log('wrote', yaws.length, 'shots to', out + '_*.png');
  if (H.errs.length) console.log('errors:\n' + [...new Set(H.errs)].slice(0, 6).join('\n'));
} finally { await H.close(); }
