// Scars on each kind of surface, filmed (WebGPU): what a blow leaves on the floor, on concrete, on a painted structure, on steel, and a long
// trench like the Star's (one line laid down in pieces: it must read as one burnt line). Place-independent: it finds a standing piece of
// each kind in the place (Impact.KIND) and marks the face of it that faces -x.
//   node dev/tools/scars.mjs [name] [--place yard]   -> dev/shots/<name>-<view>.png
import fs from 'fs';
import { open, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), name = args.find((a) => !a.startsWith('--')) || 'scars';
const place = args.includes('--place') ? args[args.indexOf('--place') + 1] : 'yard';
const H = await open({ path: '/?gpu=1&places=1', w: 1280, h: 720, gpu: true });
try {
  await H.page.evaluate(async () => { await import('/dev/drive.js'); });
  const r = await H.page.evaluate(async (place) => {
    await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
    if (place === 'yard') Game.startPlayground(0); else Campaign.start(null, place); __run(2);
    const P = [Player.x, Player.z], gy = World.groundAt(P[0], P[1] - 6, Player.y + 2), V = {};
    // the floor: a trench (the Star's: js/counters.js) and three craters of three sizes, ahead of where you stand
    Destruct.damage({ kind: 'line', from: [P[0] + 4, gy + 1.2, P[1] - 2], to: [P[0] + 4, gy + 1.2, P[1] - 16], radius: 2, force: 10, ground: true });
    for (const [dx, dz, E] of [[-3, -6, 800], [1, -5, 200], [-1, -9, 60]]) Impact.hit(E, 'disc', [P[0] + dx, gy, P[1] + dz], [0, 1]);
    V.trench = [[P[0] + 9, gy + 5, P[1]], [P[0] + 4, gy, P[1] - 12]]; V.floor = [[P[0] + 1, gy + 3.5, P[1] - 1], [P[0] - 1, gy, P[1] - 7]];
    // a wall of each kind: a standing box at least 2 m across and high, near you, nothing in front of its -x face
    const kindOf = (n) => (Impact.KIND[n.mat] || [0, 0]);
    for (const [view, want] of [['concrete', (k) => k[0] === 0], ['painted', (k) => k[0] === 2], ['steel', (k) => k[0] === 3]]) {
      const n = TownStructure.nodes.filter((n) => n.alive && n.solid && n.shape === 'box' && !n.ground && n.d >= 2 && n.h >= 2 && want(kindOf(n)) && TownStructure.material(n) !== 'glass')
        .map((n) => [n, Math.hypot(n.x - P[0], n.z - P[1])]).sort((a, b) => a[1] - b[1]).map((a) => a[0])
        .find((n) => { const y = n.b.y0 + Math.min(1.6, n.h / 2); return !World.raycast(n.b.x0 - 4, y, n.z, 1, 0, 0, 3.9); });
      if (!n) continue; const y = n.b.y0 + Math.min(1.6, n.h / 2);
      Impact.wall(150, 'disc', [n.b.x0, y + 0.3, n.z], [-1, 0, 0], null); Impact.wall(40, 'point', [n.b.x0, y - 0.6, n.z + 0.9], [-1, 0, 0], null, { crack: 6 });
      V[view] = [[n.b.x0 - 4, y + 0.4, n.z + 1.5], [n.b.x0, y, n.z]];
    }
    __run(4);
    const out = {}; for (const [k, [p, l]] of Object.entries(V)) { __cam(p, l); __run(0.02); out[k] = await WGPU.still(R); }
    return { out, kinds: Impact.list.map((q) => q.kind + (q.painted ? 'p' : '')).join(' '), errs: __errs.slice(0, 3) };
  }, place);
  for (const [k, png] of Object.entries(r.out)) { const f = `${SHOTS}/${name}-${k}.png`; fs.writeFileSync(f, Buffer.from(png.split(',')[1], 'base64')); console.log(f); }
  console.log('kinds', r.kinds); if (r.errs.length) console.log('errors', JSON.stringify(r.errs));
} finally { await H.close(); }
