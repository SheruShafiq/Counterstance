// How far each elbow points forward of its shoulder-to-hand line (cm, in the chest's frame) over every baked frame, with the baked poles and with
// the rig's default ones: the HQ's fix, measured. node <this> js/mbclips-data.js
import fs from 'node:fs';
import vm from 'node:vm';
import { loadGame } from './rigvm.mjs';
const G = loadGame(), { V3 } = G, B = G.BUILD.gunner, ctx = { Buffer }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8').replace("'use strict';", '') + ';this.MB = MB_CLIPS;', ctx);
const M = ctx.MB, CH = M.ch;
for (const [name, c] of Object.entries(M.clips)) {
  const a = new Int16Array(Uint8Array.from(Buffer.from(c.d, 'base64')).buffer), w = 3 + CH.length, res = { baked: [], zero: [] };
  for (let i = 0; i < c.n; i++) for (const mode of ['baked', 'zero']) {
    const p = G.basePose(); CH.forEach((ch, j) => { p[ch] = a[i * w + 3 + j] / 1000; }); if (mode === 'zero') p.eR = p.eL = 0;
    const J = G.newJoints(); G.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: B, scale: 1 }, J, p);
    for (const [sh, el, ha] of [[J.shR, J.elR, J.haR], [J.shL, J.elL, J.haL]]) { const mid = sh.clone().add(ha).multiplyScalar(0.5); res[mode].push(el.clone().sub(mid).dot(J.cF) * 100); }
  }
  const st = (v) => `max ${Math.max(...v).toFixed(1)} cm, frames over 3 cm ${v.filter((x) => x > 3).length}/${v.length}`;
  console.log(`${name}: baked poles ${st(res.baked)} · default poles ${st(res.zero)}`);
}
