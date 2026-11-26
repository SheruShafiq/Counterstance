#!/usr/bin/env node
// Dev-only: how far a hero's feet slide on the ground in the world, from a film's data.json (dev/tools/anim-film.mjs with a scene that
// tracks ftR, ftL and root, e.g. dev/film/move.js). A foot within 4 cm of the ground (the root's height) is down; while it stays down,
// how far it moves across the ground is a skate (a shove's skid moves the root too: the root's own travel is printed beside it).
//   node dev/tools/feet-slip.mjs <data.json> [--from frame] [--to frame]
import fs from 'fs';
const a = process.argv.slice(2), opt = (k, d) => (a.includes(k) ? +a[a.indexOf(k) + 1] : d);
const D = JSON.parse(fs.readFileSync(a[0], 'utf8')), F = D.frames.filter((f) => f.i >= opt('--from', 0) && f.i <= opt('--to', 1e9));
const out = {};
for (const s of ['ftR', 'ftL']) {
  let plant = null, worst = 0, total = 0, lift = 0, at = -1;
  for (const f of F) {
    const p = f.tracks[s], g = f.tracks.root[1], down = p[1] - g < 0.04; lift = Math.max(lift, p[1] - g);
    if (down && plant) { const d = Math.hypot(p[0] - plant[0], p[2] - plant[2]); total += Math.hypot(p[0] - plant.last[0], p[2] - plant.last[2]); plant.last = p; if (d > worst) { worst = d; at = f.i; } }
    else if (down) { plant = [...p]; plant.last = p; } else plant = null;
  }
  out[s] = { worstCm: +(worst * 100).toFixed(1), atFrame: at, skateCm: +(total * 100).toFixed(1), liftCm: +(lift * 100).toFixed(1) };
}
const r0 = F[0].tracks.root, r1 = F[F.length - 1].tracks.root;
console.log(JSON.stringify({ ...out, rootTravelCm: +(Math.hypot(r1[0] - r0[0], r1[2] - r0[2]) * 100).toFixed(1) }));
