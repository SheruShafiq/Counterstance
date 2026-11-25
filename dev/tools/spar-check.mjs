// the yard's sparring ring: node dev/tools/spar-check.mjs — in, two waves, out
import { open } from '../headless.mjs';
const H = await open({ path: '/?gpu=1#playground/1', gpu: true, w: 640, h: 360 }); const p = H.page;
await p.waitForFunction(() => window.WGPU && WGPU.ready && WGPU.frames > 30 && Game.state === 'play', null, { timeout: 180000 }); await p.waitForTimeout(1500);
await p.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
const r = await p.evaluate(() => {
  const up = () => Enemies.list.filter((e) => e.alive).length, log = { rings: Spar.rings(), mode: Game.mode };
  PG.invulnerable = true; place(-95, 4, 0); __run(0.3); log.inRing = [Spar.ph]; __run(2.5); log.w1 = [Spar.ph, Spar.n, up()];
  for (const e of Spar.mine) e.die({ dir: [0, 1], power: 1, kind: 'recoil' }); __run(1); log.gap = Spar.ph; __run(4); log.w2 = [Spar.ph, Spar.n, up()];
  place(-95, 30, 0); __run(4); log.out = [Spar.ph, up()]; return log;
});
console.log(JSON.stringify(r), JSON.stringify(H.errs.filter((e) => !/uBase/.test(e)).slice(0, 3))); await H.close();
