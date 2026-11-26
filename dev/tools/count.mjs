// What a place costs as built: nodes, point lights, draw calls, frame time. node dev/tools/count.mjs <hash> [gpu=1]
import { open } from '../headless.mjs';
const [hash, g = '1'] = process.argv.slice(2), gpu = g === '1';
const H = await open({ path: (gpu ? '/?gpu=1#' : '/#') + hash, gpu: true, w: 1280, h: 720 }); const p = H.page;
await p.waitForFunction((gpu) => (gpu ? window.WGPU && WGPU.ready && WGPU.frames > 30 : true) && Game.state === 'play', gpu, { timeout: 180000 }); await p.waitForTimeout(4000);
console.log(JSON.stringify(await p.evaluate(async () => { let pl = 0, meshes = 0; R.scene.traverse((o) => { if (o.isPointLight || o.isSpotLight) pl++; if (o.isMesh && o.visible) meshes++; });
  const t = []; let last = performance.now(); await new Promise((r) => { let n = 0; const f = () => { const now = performance.now(); t.push(now - last); last = now; if (++n < 120) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
  t.sort((a, b) => a - b); return { nodes: TownStructure.nodes.length, lights: pl, meshes, med: +t[60].toFixed(1), p95: +t[114].toFixed(1) }; })), JSON.stringify(H.errs.filter((e) => !/uBase/.test(e)).slice(0, 3)));
await H.close();
