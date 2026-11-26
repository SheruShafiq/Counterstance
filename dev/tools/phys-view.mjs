// Dev-only: the engine's physics world beside what is drawn (js/physworld.js, ?phys=debug), headless on the real GPU. Stills of a place
// with its collision drawn over it, and what loading the physics costs.
//   node dev/tools/phys-view.mjs [out.png] [--place yard] [--views 3]   (each view as drawn, and with the colliders over it)
// Prints: the load (fetch and compile of the WebAssembly, ms; its size), the boxes, slopes and bodies in the world, a frame's cost.
import fs from 'fs';
import { open } from '../headless.mjs';

const args = process.argv.slice(2), out = args.find((a) => a.endsWith('.png')) || 'dev/shots/phys-view.png';
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const place = opt('--place', 'yard'), views = +opt('--views', 3), W = 640, H = 400;

const P = await open({ path: '/?gpu=1&phys=debug', w: W, h: H, gpu: true });
P.page.on('console', (m) => { const t = m.text(); if (/phys|rror|panic/i.test(t)) console.log('[page]', t.slice(0, 300)); });
try {
  await P.page.evaluate(async () => { await import('/dev/drive.js'); });
  const r = await P.page.evaluate(async ([placeId, views, W, H]) => {
    await new Promise((ok) => { const t0 = performance.now(), t = () => (window.WGPU && WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
    await new Promise((ok) => { const t = () => (typeof Phys !== 'undefined' && typeof Campaign !== 'undefined' ? ok() : __realTimeout(t, 50)); t(); });
    await Phys.load();
    const wasm = performance.getEntriesByType('resource').filter((e) => /pkg-physics/.test(e.name)).map((e) => ({ file: e.name.split('/').pop(), ms: Math.round(e.duration), bytes: e.encodedBodySize || e.transferSize }));
    Campaign.start(null, placeId); const render = R.render; R.render = () => {}; __run(3); R.render = render; __run(0.25); await WGPU.still(R);
    __run(0.1);
    const t0 = performance.now(); for (let i = 0; i < 30; i++) Phys.sync(true); const syncMs = (performance.now() - t0) / 30;
    const lines = Phys.P.debugLines([0, 0, 0], 0).length / 7;
    // the views: round the hero, looking in, from a little above
    const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * views; const g = cv.getContext('2d'); g.font = '14px sans-serif'; g.fillStyle = '#fff';
    const x0 = Player.x, y0 = Player.y, z0 = Player.z;
    for (let i = 0; i < views; i++) { // each view twice: as drawn, and with the physics world's colliders over it
      const a = i / views * Math.PI * 2 + 0.4, d = 9;
      __cam([x0 + Math.cos(a) * d, y0 + 4.5, z0 + Math.sin(a) * d], [x0, y0 + 0.8, z0]); __run(1 / 60); Phys.frameNo = 0; Phys.draw();
      for (const k of [0, 1]) { Phys.lines.visible = !!k; __run(1 / 60); const im = new Image(); im.src = await WGPU.still(R); await im.decode(); g.drawImage(im, k * W, i * H, W, H); g.fillText(k ? `${placeId}: the physics world over it` : `${placeId}: as drawn`, k * W + 6, i * H + 16); }
    }
    return { png: cv.toDataURL('image/png'), wasm, loadMs: Phys.loadMs, boxes: World.boxes.length, ramps: World.ramps.length, inWorld: Phys.boxes.size + Phys.place.length + (Phys.edges || []).length, syncMs, lines, errs: window.__errs || [] };
  }, [place, views, W, H]);
  fs.writeFileSync(out, Buffer.from(r.png.split(',')[1], 'base64'));
  delete r.png; console.log(JSON.stringify(r, null, 1)); if (P.errs.length) console.log('errors', P.errs.slice(0, 5));
  console.log(out);
} finally { await P.close(); }
