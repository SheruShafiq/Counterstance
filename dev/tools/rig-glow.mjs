// Dev-only (2026-11-28, the club slice's final pass): a rigged model's glow mask (CSR2's byte a vertex: how much it may glow, written by
// dev/tools/blender/rig-model.py) read and cut by region, in place, with no Blender rebuild (the Meshy source isn't always on this machine).
//   node dev/tools/rig-glow.mjs models/clyde_b                      report: glowing vertices by height round the neck and head
//   node dev/tools/rig-glow.mjs models/clyde_b off=<json>           zero the glow inside regions: [{ name, ymin, ymax, xmax, zmin, bones }]
//                                                                    (the game's space: metres, y up from the sole, +z the front, x across;
//                                                                    bones: names, a vertex's heaviest bone one of them)
// The fit gets the same regions as `noGlow` (rig-model.py applies them on a rebuild), so a rebuild and this cut agree.
import fs from 'fs';

const [base, ...rest] = process.argv.slice(2), A = Object.fromEntries(rest.map((a) => a.split('=')).map(([k, ...v]) => [k, v.join('=')]));
const buf = fs.readFileSync(base + '.rig'), sk = JSON.parse(fs.readFileSync(base + '.rig.json', 'utf8'));
const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), mg = buf.toString('latin1', 0, 4);
if (mg !== 'CSR2') throw new Error('not a CSR2 rig: ' + mg);
const nv = dv.getUint32(4, true); let o = 16;
const pos = new Float32Array(buf.buffer.slice(buf.byteOffset + o, buf.byteOffset + o + nv * 12)); o += nv * 12;
o += nv * 3 + ((4 - ((nv * 3) % 4)) % 4); o += nv * 8; const ji = o; o += nv * 4; const jw = o; o += nv * 4; const G = o;
const top = (i) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = buf[jw + i * 4 + k]; if (x > w) { w = x; b = buf[ji + i * 4 + k]; } } return sk.bones[b] ? sk.bones[b].name : '?'; };
const J = sk.joints; console.log('neck', J.neck, 'head', J.head, 'eyes', JSON.stringify(sk.eyes));
const glowing = []; for (let i = 0; i < nv; i++) if (buf[G + i] > 0) glowing.push(i);
console.log('vertices', nv, 'glowing', glowing.length);
if (!A.off) {
  // what glows above the chest: by heaviest bone and height band
  const t = {}; for (const i of glowing) { const y = pos[i * 3 + 1]; if (y < J.neck[1] - 0.3) continue; const k = top(i) + ' y' + y.toFixed(2) + (Math.abs(pos[i * 3]) < 0.12 ? ' mid' : ' side') + (pos[i * 3 + 2] > J.neck[2] ? ' front' : ' back'); t[k] = (t[k] || 0) + 1; }
  for (const k of Object.keys(t).sort()) console.log(k.padEnd(34), t[k]);
} else {
  const R = JSON.parse(A.off); let n = 0;
  for (const i of glowing) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (const r of R) if (y >= (r.ymin ?? -9) && y <= (r.ymax ?? 9) && Math.abs(x) <= (r.xmax ?? 9) && z >= (r.zmin ?? -9) && (!r.bones || r.bones.includes(top(i)))) { buf[G + i] = 0; n++; break; } }
  fs.writeFileSync(base + '.rig', buf); console.log('glow cut on', n, 'vertices');
}
