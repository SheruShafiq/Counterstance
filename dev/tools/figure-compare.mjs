// The figures on both backends at the same moment, side by side: WebGL 2 (?gl=1) and WebGPU, the same seed, place, stand and camera.
//   node dev/tools/figure-compare.mjs [name] [--place chapel] [--views=close,wide]  -> dev/shots/<name>-<view>-gl.png, -gpu.png
// For porting a WebGL look to a native WebGPU material and judging it against the picture it replaces.
import fs from 'fs';
import { open, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), name = args.find((a) => !a.startsWith('--')) || 'figs';
const place = args.includes('--place') ? args[args.indexOf('--place') + 1] : 'chapel';
// [camera, look at, where the player stands [x, z, turn from facing the camera]]
const VIEWS = {
  close: [[0, 1.45, 12.6], [0, 1.05, 10], [0, 10, 0.4]],
  side: [[2.6, 1.3, 10.4], [0, 1.0, 10], [0, 10, 1.6]],
  wide: [[1.5, 2.2, 16], [0, 1, 9], [0, 10, 0.4]],
  high: [[6, 9, 24], [0, 0, 0], [0, 6, 0.4]],
  low: [[-12, 1.7, 14], [10, 2.5, -14], [-4, 8, 0.4]],
  heart: [[0, 1.7, 10], 'heart', [0, 13, 0]],
  heartup: [[0, 30, 10], 'heart', [0, 13, 0]],                // the same from above the roofs                 // toward the Heart on the skyline: its plant and the town's emblem over it
};
const only = (args.find((a) => a.startsWith('--views=')) || '').slice(8);
const foe = args.includes('--foe'); // (--foe: a ronin beside the player, for the enemies' ink)
const views = Object.entries(VIEWS).filter(([v]) => !only || only.split(',').includes(v));

const which = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
for (const [tag, query] of [['gl', '?gl=1'], ['gpu', '']].filter(([t]) => !which || t === which)) {
  const H = await open({ path: '/' + query, w: 1280, h: 720, gpu: true }); // (the real GPU for both: on ?gl=1 the same renderer's WebGL 2 backend)
  try {
    await H.page.evaluate(async () => { await import('/dev/drive.js'); });
    await H.page.evaluate(async ([place, foe]) => {
      if (window.WGPU) await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
      if (place === 'arcade') Game.start(1); else Campaign.start(null, place); const render = R.render; R.render = () => {}; __run(3); R.render = render;
      if (foe) { const e = Enemies.spawn('ronin', 1.3, 9.4, { spawn: 'none' }); e.cooldown = 99; e.yaw = Math.PI; }
    }, [place, foe]);
    await H.page.evaluate(async () => { __run(0.25); if (window.WGPU) await WGPU.still(R); });
    for (const [view, [pos, look, stand]] of views) {
      const png = await H.page.evaluate(async ([pos, look, stand]) => {
        Player.x = stand[0]; Player.z = stand[1]; Player.vx = Player.vz = 0; Player.yaw = Math.atan2(pos[0] - stand[0], pos[2] - stand[1]) + stand[2];
        __run(0.5); if (look === 'heart') { const r = Heart.root, k = r.scale.x; look = [r.position.x, (Heart.Y + 60) * k, r.position.z]; } __cam(pos, look); __run(0.25);
        return window.WGPU ? await WGPU.still(R) : R.renderer.domElement.toDataURL('image/png');
      }, [pos, look, stand]);
      const f = `${SHOTS}/${name}-${view}-${tag}.png`; fs.writeFileSync(f, Buffer.from(png.split(',')[1], 'base64')); console.log(f);
    }
    const errs = [...H.errs, ...(await H.page.evaluate(() => window.__errs || []))];
    if (errs.length) console.log(tag, 'errors', JSON.stringify(errs.slice(0, 6), null, 1));
  } finally { await H.close(); }
}
