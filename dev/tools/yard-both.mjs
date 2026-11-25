// the two places TownArt.yard builds: the Playground's Riggers' Yard (planned) and the story's Scrapyard (not)
import { open } from '../headless.mjs';
for (const hash of ['playground/1', 'story/yard']) {
  const H = await open({ path: '/?gpu=1#' + hash, gpu: true, w: 640, h: 360 }); const p = H.page;
  await p.waitForFunction(() => window.WGPU && WGPU.ready && WGPU.frames > 30 && Game.state === 'play', null, { timeout: 180000 }); await p.waitForTimeout(1000);
  const r = await p.evaluate(() => { const L = World.layout, P = Plan.applies(L); return { id: L.id, kind: L.kind, plan: P ? P.id : null, nodes: TownStructure.nodes ? TownStructure.nodes.length : -1, floorY: World.floorY }; });
  console.log(hash, JSON.stringify(r), JSON.stringify(H.errs.filter((e) => !/uBase/.test(e)).slice(0, 2))); await H.close();
}
