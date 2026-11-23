// Dev-only: the club's 12 story dancers (Club.scene.near) on the WebGPU renderer, headless, as stills. One short run.
//   node dev/club-dancers.mjs [out dir] [tag]   -> <tag>-floor.png (from behind you, the crowd hidden), <tag>-line.png (the 12 in a row,
//   dancing, against the pale floor), <tag>-closeL/R.png (six of them at 3.4 m), and the 12's looks (castOpts) printed
import fs from 'fs';
import path from 'path';
import { open } from './headless.mjs';

const OUT = process.argv[2] || 'dev/shots', TAG = process.argv[3] || 'dancers', GL = process.argv.includes('gl'), OLD = process.argv.includes('old'); // (old: the room as the seeds alone cast it, before js/casting.js)
fs.mkdirSync(OUT, { recursive: true });
const H = await open({ path: GL ? '/' : '/?gpu=1', w: 1280, h: 720, gpu: true });
const save = (name, png) => fs.writeFileSync(path.join(OUT, `${TAG}-${name}.png`), Buffer.from(png.split(',')[1], 'base64'));
try {
  await H.page.evaluate(async (GL) => { await import('/dev/drive.js'); await new Promise((r) => { const t0 = performance.now(), t = () => ((GL || (window.WGPU && WGPU.ready)) && Game.state === 'title' && typeof Club !== 'undefined' || performance.now() - t0 > 40000 ? r() : __realTimeout(t, 50)); t(); }); }, GL);
  if (OLD) await H.page.evaluate(() => { Casting.room = (p, n) => Array.from({ length: n }, (_, i) => ({ seed: Cast.local(80 + i, 'club'), trade: 'club' })); });
  await H.page.evaluate(() => Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }));
  await new Promise((r) => setTimeout(r, 6000));
  const info = await H.page.evaluate(() => { place(0, 9, Math.PI); __run(1.5); Club.release && Club.release(); __run(0.5); window.__noCrowd = true;
    return Club.scene.near.map((w) => { const o = w.fig.castOpts || {}, T = typeof castTownsfolk !== 'undefined' && o.seed ? castTownsfolk(o.seed, o) : null; return T ? [T.fem ? 'F' : 'M', T.age, T.fam, T.top, T.legs, T.hair, T.hat, T.bag, T.carry, +T.scale.toFixed(2)].join(' ') : 'not cast'; }); });
  info.forEach((s, i) => console.log(i, s));
  const shot = (cam, look) => H.page.evaluate(async ([cam, look, GL]) => { __cam(cam, look); __run(1 / 60); Game.draw(0);
    if (window.__noCrowd) R.scene.traverse((o) => { if (o.userData.crowd) o.visible = false; }); // (after the draw: the crowd's own update shows it again)
    const c = R.camera; c.position.set(...cam); c.up.set(0, 1, 0); c.lookAt(...look); c.updateMatrixWorld(); // (the place's camera, put where the shot wants it)
    if (GL) { R.render(); return R.renderer.domElement.toDataURL('image/png'); } return WGPU.still(R); }, [cam, look, GL]);
  save('floor', await shot([0, 2.4, 13], [0, 0.8, 0]));
  await H.page.evaluate(() => { place(-14, 14, Math.PI); });
  // the line: the 12 side by side, 0.9 m apart, facing you, still dancing
  await H.page.evaluate(() => { const N = Club.scene.near; N.forEach((w, i) => { w.x = (i - (N.length - 1) / 2) * 0.9; w.z = 0; w.y = 0; w.yaw = 0; w.face = () => {}; }); __run(0.4); N.forEach((w, i) => { w.x = (i - (N.length - 1) / 2) * 0.9; w.z = 0; }); });
  save('line', await shot([0, 1.0, 6.4], [0, 0.9, 0]));
  save('closeL', await shot([-2.7, 1.1, 3.4], [-2.7, 0.95, 0]));
  save('closeR', await shot([2.7, 1.1, 3.4], [2.7, 0.95, 0]));
  for (const [k, x] of [['headsL', -3.6], ['headsM', 0], ['headsR', 3.6]]) save(k, await shot([x, 1.55, 2.2], [x, 1.35, 0])); // (the heads and shoulders, three or four at a time)
  save('side', await shot([7.5, 1.1, 1.5], [0, 0.95, 0]));
  // in profile, the heads at 1.7 m: the ponytails, buns, crowns and fringes
  await H.page.evaluate(() => { for (const w of Club.scene.near) w.yaw = Math.PI / 2; __run(0.1); for (const w of Club.scene.near) w.yaw = Math.PI / 2; });
  for (const [k, x] of [['profileL', -3.15], ['profileM', 0], ['profileR', 3.15]]) save(k, await shot([x, 1.2, 1.6], [x, 1.2, 0]));
  const errs = [...H.errs, ...(await H.page.evaluate(() => __errs.slice(0, 6)))];
  if (errs.length) console.log('errors:', JSON.stringify(errs.slice(0, 4)));
} finally { await H.close(); }
