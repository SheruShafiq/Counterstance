// A slam filmed: the environment's destruction (debris, scars, walls breaking) at fight speed, the same on either renderer.
//   node dev/tools/slam.mjs <name> [--gpu] [--at=x,z] [--cam=x,y,z] [--look=x,y,z] [--power=1] [--props] [--times=a,b] [--n=1] [--probe]
//     (--props: six breakable props set round the blow first)
//     -> dev/shots/<name>-t<ms>.png at +0.06, +0.3, +1 and +3 s, and the frame cost before and after (WebGPU: the GPU's wait)
// The blow is the one every place, hero and enemy gets through the entry points: Impact.hit, Destruct.crater, Breakables.blast,
// TownStructure.hit. Default: in the Riggers' Yard, beside its wall rack (a 5 m and a 6 m wall).
import fs from 'fs';
import { open, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), name = args.find((a) => !a.startsWith('--')) || 'slam', gpu = args.includes('--gpu');
const opt = (k, d) => { const a = args.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3).split(',').map(Number) : d; };
const at = opt('at', [-2.5, -37.6]), cam = opt('cam', [4, 2.6, -28]), look = opt('look', [-3, 1.4, -39]), power = opt('power', [1])[0];
const times = opt('times', [0.06, 0.3, 1, 3]);

const H = await open({ path: '/' + (gpu ? '?gpu=1' : ''), w: 1280, h: 720, gpu: true });
try {
  await H.page.evaluate(async () => { await import('/dev/drive.js'); });
  await H.page.evaluate(async () => {
    if (window.WGPU) await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
    Campaign.start(null, 'yard'); const render = R.render; R.render = () => {}; __run(3); R.render = render;
  });
  const cost = async () => H.page.evaluate(async () => {
    const wait = window.WGPU ? () => R.renderer.backend.device.queue.onSubmittedWorkDone() : () => R.renderer.getContext().finish();
    for (let i = 0; i < 10; i++) { R.render(); await wait(); } const g = []; for (let i = 0; i < 30; i++) { const a = performance.now(); R.render(); await wait(); g.push(performance.now() - a); } g.sort((x, y) => x - y);
    return +g[15].toFixed(2);
  });
  await H.page.evaluate(async ([at, cam, look]) => {
    Player.x = at[0] - 5; Player.z = at[1] + 7; Player.vx = Player.vz = 0; Player.yaw = Math.atan2(at[0] - Player.x, at[1] - Player.z); __run(0.5);
    __cam(cam, look); __run(0.25); if (window.WGPU) await WGPU.still(R);
  }, [at, cam, look]);
  const before = await cost();
  if (args.includes('--props')) await H.page.evaluate(() => { window.__props = true; });
  await H.page.evaluate((n) => { window.__n = n; }, opt('n', [1])[0]); // (--n=4: that many slams, 5 m apart along x: a heavy scene)
  const shots = await H.page.evaluate(async ([at, cam, look, times, k]) => {
    const x = at[0], z = at[1], y = World.groundAt(x, z, 2);
    if (window.__props) { ['crate', 'vent', 'tiles', 'pillar', 'vent', 'crate'].forEach((k, i) => { const a = i / 6 * Math.PI * 2; Breakables.add(k, x + Math.cos(a) * 2.2, World.groundAt(x + Math.cos(a) * 2.2, z + Math.sin(a) * 2.2, 2), z + Math.sin(a) * 2.2, a); }); World.index(); __run(0.1); }
    const snap = async () => { __cam(cam, look); return window.WGPU ? WGPU.still(R) : (R.render(), R.renderer.domElement.toDataURL('image/png')); };
    for (let i = 0; i < (window.__n || 1); i++) { const X = x + i * 5; Impact.hit(800 * k, 'disc', [X, y, z], [0, 1]); Destruct.crater(X, y, z, 2.6 * Math.cbrt(k)); Breakables.blast(X, y, z, 5, 8 * k); TownStructure.hit(X, y + 1, z, 4, 10 * k); }
    const out = []; let t = 0;
    for (const T of times) { while (t < T - 1e-6) { const d = Math.min(1 / 60, T - t); __run(d); t += d; } out.push([Math.round(T * 1000), await snap()]); }
    return out;
  }, [at, cam, look, times, power]);
  for (const [ms, png] of shots) { const f = `${SHOTS}/${name}-t${ms}.png`; fs.writeFileSync(f, Buffer.from(png.split(',')[1], 'base64')); console.log(f); }
  const after = await cost();
  if (args.includes('--probe')) { // what the cost after is made of: each suspect hidden in turn
    const sus = await H.page.evaluate(() => { const L = []; R.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isSprite) && o.visible && (o.isInstancedMesh ? o.count : 1)) L.push(o.uuid); }); window.__sus = L; return L.length; });
    console.log('visible draws', sus);
    for (const [label, fn] of [['nothing', 'null'], ['rubble', 'Breakables.rubbleMesh'], ['nothing', 'null'], ['shards', 'FX.shardMesh'], ['nothing', 'null'], ['impact', 'Impact.sys.mesh'], ['nothing', 'null'], ['plates', 'Breakables.forms.plate'], ['nothing', 'null']]) {
      const ms = await H.page.evaluate(async (expr) => { let o; try { o = eval(expr); } catch (e) { return 'n/a'; } const v = o && o.visible; if (o) o.visible = false; const wait = window.WGPU ? () => R.renderer.backend.device.queue.onSubmittedWorkDone() : () => 0; const g = []; for (let i = 0; i < 40; i++) { const a = performance.now(); R.render(); await wait(); g.push(performance.now() - a); } if (o) o.visible = v; g.sort((x, y) => x - y); return +g[20].toFixed(2); }, fn);
      console.log('  without', label, ms);
    }
  }
  const state = await H.page.evaluate(() => ({ chunks: Breakables.chunks.length, rest: Breakables.chunks.filter((c) => c.rest).length, town: TownStructure.nodes.filter((n) => !n.alive).length, scars: Impact.count ? Impact.count() : undefined }));
  console.log('frameMs', JSON.stringify({ before, after, renderer: gpu ? 'webgpu' : 'webgl' }), JSON.stringify(state));
  const errs = [...H.errs, ...(await H.page.evaluate(() => __errs))];
  if (errs.length) console.log('errors', JSON.stringify(errs.slice(0, 6), null, 1));
} finally { await H.close(); }
