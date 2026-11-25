// the yard's lap: node dev/tools/lap-check.mjs [outdir] — through every hoop by teleport, the clock's reading, and pictures
import { open } from '../headless.mjs';
import fs from 'fs';
const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const H = await open({ path: '/?gpu=1#playground/1', gpu: true, w: 1280, h: 720 }); const p = H.page;
await p.waitForFunction(() => window.WGPU && WGPU.ready && WGPU.frames > 30 && Game.state === 'play', null, { timeout: 180000 }); await p.waitForTimeout(1500);
await p.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
const r = await p.evaluate(async () => {
  const log = { hoops: Lap.hoops.map((h) => [h.x, +h.y.toFixed(1), h.z]), steps: [], imgs: [] };
  place(16, 46, 0); __run(0.5); Game.draw(0); log.imgs.push(await WGPU.still(R));
  for (let i = 0; i <= Lap.hoops.length; i++) { const h = Lap.hoops[i % Lap.hoops.length]; Player.x = h.x; Player.z = h.z; Player.y = h.y - 1; Player.vy = 0; __run(0.6); log.steps.push([Lap.next, Lap.run, +Lap.t.toFixed(2)]); }
  log.best = Lap.best; place(8, 38, 0); Cam.pitch = 0.05; __run(0.5); Game.draw(0); log.imgs.push(await WGPU.still(R)); return log;
});
if (out) r.imgs.forEach((u, i) => fs.writeFileSync(`${out}/lap${i}.png`, Buffer.from(u.split(',')[1], 'base64'))); delete r.imgs;
console.log(JSON.stringify(r), JSON.stringify(H.errs.filter((e) => !/uBase/.test(e)).slice(0, 3))); await H.close();
