// Stills of a place from fixed cameras, the same on either renderer, for judging a change beside what was there before.
//   node dev/tools/stills.mjs <name> [--gpu] [--place club] [--ssr]      -> dev/shots/<name>-<view>.png (no page text over them)
// Views are per place (VIEWS); a place without its own gets the overview. Prints the frame cost at the first view.
// (WebGPU on Windows needs the full headless Chromium, dev/headless.mjs; the dev harness stops requestAnimationFrame, so the
// WebGPU path advances three's frame itself and is read through a target of its own: WGPU.still, js/webgpu/boot.js)
import fs from 'fs';
import { open, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), name = args.find((a) => !a.startsWith('--')) || 'stills';
const gpu = args.includes('--gpu'), place = (args[args.indexOf('--place') + 1] && args.includes('--place')) ? args[args.indexOf('--place') + 1] : 'club';
const VIEWS = {
  club: {
    corner: [[14, 1.7, 8], [-4, 2.4, -20]],   // eye level, off the dance floor's corner, across it to the stage and the bar
    floor: [[-3, 1.6, 11], [2, 2.6, -22]],    // standing on the floor's edge, down its length
    overview: [[15, 10, 23], [0, 1, -14]],
    hero: [[0.4, 1.55, -0.6], [-2, 1.1, -3.6], [-2, -3.6]],
    face: [[-1.1, 1.5, -2.3], [-2, 1.35, -3.6], [-2, -3.6, 0]],   // close, facing the camera
    bar: [[-2, 1.7, 12], [0.5, 3, -40]],
    dj: [[0, 2.4, -9], [0, 5.4, -24]],   // the DJ's end from the floor: the LED wall, the bridge, the stacks
    booth: [[-21.5, 1.8, -13], [-28, 0.7, -20]],   // a booth by the west wall, its table and lamp   // the bar from the dance floor: its glass, the wash bay, the vehicle door and its painted name   // the player on the dance floor, from close by (a view's third part: where they stand)
  },
};
VIEWS.chapel = {
  doors: [[-2.5, 2.4, -15.5], [0, 3, 30]],          // from the chapel's doors, onto the square: the fountain, the trees, the gate ahead
  square: [[-24, 6, 34], [0, 6, -30]],              // from by the gate, back to the founders' hall and its antennas under the dome's net
  overview: [[40, 30, 50], [0, 6, -10]],
};
VIEWS.approach = {
  start: [[1, 1.7, 246], [0, 4, 180]],              // the first step into the Long Streets
  roofs: [[-9.5, 18.8, 150], [5, 15, 100]],         // on the west roofs, toward frame 1's bridge
  frame: [[2, 1.7, 20], [0, 6, -40]],               // at frame 2, down the second half
  club: [[0, 1.7, -205], [0, 4, -251]],             // the plaza and the club's door
};
const only = (args.find((a) => a.startsWith('--views=')) || '').slice(8);
if (only) for (const v of Object.keys(VIEWS[place] || {})) if (!only.split(',').includes(v)) delete VIEWS[place][v]; // (--views=a,b: only those)
const views = VIEWS[place] || { overview: [[18, 17, 30], [0, 2, -10]] };
const clock = args.includes('--clock') ? +args[args.indexOf('--clock') + 1] : 0;
const extra = (args.find((a) => a.startsWith('--q=')) || '').slice(4); // (--q=a=1&b=2: more switches on the page's address)
const query = gpu ? '?gpu=1' + (args.includes('--ssr') ? '&ssr=1' : '') + (extra ? '&' + extra : '') : '';

const H = await open({ path: '/' + query, w: 1600, h: 900, gpu: true });
try {
  await H.page.evaluate(async () => { await import('/dev/drive.js'); });
  await H.page.evaluate(async ([place, clock]) => { // (--clock N: the story's place at that time, not Explore's)
    if (window.WGPU) await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
    if (clock) Campaign.start({ v: 1, place, stage: 0, clock, explore: false, serial: 1 }); else Campaign.start(null, place); const render = R.render; R.render = () => {}; __run(3); R.render = render;
  }, [place, clock]);
  await H.page.evaluate(async () => { __run(0.25); if (window.WGPU) await WGPU.still(R); }); // (a frame thrown away: the first one drawn on WebGPU came out white)
  let first = true;
  for (const [view, [pos, look, stand]] of Object.entries(views)) {
    const r = await H.page.evaluate(async ([pos, look, measure, stand, noActors]) => {
      if (stand) { Player.x = stand[0]; Player.z = stand[1]; Player.vx = Player.vz = 0; if (stand[2] !== undefined) Player.yaw = Math.atan2(pos[0] - stand[0], pos[2] - stand[1]) + stand[2]; __run(0.5); } // (stand[2]: turned that much from facing the camera)
      if (noActors) R.actors.visible = false; // (--noactors: the place alone)
      __cam(pos, look); __run(0.25);
      const png = window.WGPU ? await WGPU.still(R) : R.renderer.domElement.toDataURL('image/png');
      let cost = null;
      if (measure) { // the CPU time of the game's whole draw, and a frame with the wait for the GPU
        const t = []; for (let i = 0; i < 60; i++) { const a = performance.now(); R.render(); t.push(performance.now() - a); } t.sort((x, y) => x - y);
        const g = []; const wait = window.WGPU ? () => R.renderer.backend.device.queue.onSubmittedWorkDone() : () => R.renderer.getContext().finish();
        for (let i = 0; i < 30; i++) { const a = performance.now(); R.render(); await wait(); g.push(performance.now() - a); } g.sort((x, y) => x - y);
        cost = { cpuMs: +t[30].toFixed(2), frameMs: +g[15].toFixed(2), renderer: window.WGPU ? 'webgpu (' + WGPU.backend + ')' : 'webgl' };
      }
      return { png, cost };
    }, [pos, look, first, stand || null, args.includes('--noactors')]);
    fs.writeFileSync(`${SHOTS}/${name}-${view}.png`, Buffer.from(r.png.split(',')[1], 'base64'));
    console.log(`${SHOTS}/${name}-${view}.png`); if (r.cost) console.log('cost', JSON.stringify(r.cost));
    first = false;
  }
  if (gpu) console.log('missing', JSON.stringify(await H.page.evaluate(() => [...WGPU.missing.entries()].map(([k, v]) => k + ': ' + v))));
  const errs = [...H.errs, ...(await H.page.evaluate(() => __errs))];
  if (errs.length) console.log('errors', JSON.stringify(errs.slice(0, 6), null, 1));
} finally { await H.close(); }
