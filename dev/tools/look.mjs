// Pictures of a place on WebGPU, from spots: node dev/tools/look.mjs <outdir> <hash> x,z,yaw[,pitch] ...
//   e.g. node dev/tools/look.mjs out story/approach 0,240,0 2,60,0.6
// writes <outdir>/v0.png ... and <outdir>/grid.png (four at a time, half size)
import { open } from '../headless.mjs';
import fs from 'fs';
const [out, hash, ...spots] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const H = await open({ path: '/?gpu=1#' + hash, gpu: true, w: 1280, h: 720 }); const p = H.page;
await p.waitForFunction(() => window.WGPU && WGPU.ready && WGPU.frames > 30 && Game.state === 'play', null, { timeout: 180000 }); await p.waitForTimeout(2500);
await p.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
for (let i = 0; i < spots.length; i++) {
  const [x, z, yaw, pitch] = spots[i].split(',').map(Number);
  const u = await p.evaluate(async ([x, z, yaw, pitch]) => { place(x, z, yaw); Cam.yaw = yaw; if (!isNaN(pitch)) Cam.pitch = pitch; __run(1.2); Game.draw(0); return await WGPU.still(R); }, [x, z, yaw, pitch]);
  fs.writeFileSync(`${out}/v${i}.png`, Buffer.from(u.split(',')[1], 'base64'));
}
const grid = await p.evaluate(async (urls) => {
  const ims = await Promise.all(urls.map((u) => new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.src = u; })));
  const c = document.createElement('canvas'); c.width = 1280; c.height = 360 * Math.ceil(ims.length / 2); const g = c.getContext('2d');
  ims.forEach((im, i) => g.drawImage(im, (i % 2) * 640, Math.floor(i / 2) * 360, 640, 360)); return c.toDataURL('image/png');
}, spots.map((_, i) => 'data:image/png;base64,' + fs.readFileSync(`${out}/v${i}.png`).toString('base64')));
fs.writeFileSync(`${out}/grid.png`, Buffer.from(grid.split(',')[1], 'base64'));
console.log(JSON.stringify(H.errs.filter((e) => !/uBase/.test(e)).slice(0, 3))); await H.close();
