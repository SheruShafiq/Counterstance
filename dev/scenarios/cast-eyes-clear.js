// The taken's tell stays theirs (HQ, 2026-11-04: PROJECT0 §7, the eyes' glint; FB-1060, FB-1107, Chapter 7's mass): every townsperson's lit
// vertices and coloured vertices measured against their head's centre (25 cm) and the taken's blue (40° of hue), over seeds, districts, a
// child, the club's trade. node dev/tools/run.mjs dev/scenarios/cast-eyes-clear.js
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.3);
const P = Player, bad = [], c = new THREE.Color(), hsl = {}, tb = new THREE.Color('#58bfff').getHSL({}).h * 360, near = [];
const DIS = Object.keys(CAST_DISTRICT), TR = [undefined, 'dock', 'port', 'reactor', 'club'];
for (let i = 0; i < 60; i++) {
  const o = { seed: 300 + i * 7, district: DIS[i % DIS.length], trade: TR[i % TR.length], age: i % 10 === 9 ? 'child' : undefined };
  const p = Cast.person('townsfolk', P.x + 3, P.z + 3, 0, o), b = p.fig.body; b.updateMatrixWorld(true); const g = b.geometry, A = g.attributes, ws = b.getWorldScale(new THREE.Vector3()).x;
  let hx = 0, hy = 0, hz = 0, hn = 0; for (let v = 0; v < A.position.count; v++) if (A.skinIndex.getX(v) === 1 && A.skinWeight.getX(v) > 0.9) { hx += A.position.getX(v); hy += A.position.getY(v); hz += A.position.getZ(v); hn++; }
  hx /= hn; hy /= hn; hz /= hn; let dMin = 9, hMin = 999;
  for (let v = 0; v < A.position.count; v++) { const em = A.aEm.getX(v); c.setRGB(A.aCol.getX(v), A.aCol.getY(v), A.aCol.getZ(v)); c.getHSL(hsl); const chroma = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
    if (em > 0.01) { const d = Math.hypot(A.position.getX(v) - hx, A.position.getY(v) - hy, A.position.getZ(v) - hz) * ws; dMin = Math.min(dMin, d); }
    if ((em > 0.01 || chroma > 0.12) && hsl.s > 0.2) { const dh = Math.abs(((hsl.h * 360 - tb + 540) % 360) - 180); hMin = Math.min(hMin, dh); } }
  near.push([o.seed, o.district, o.trade || '-', o.age || '', +dMin.toFixed(3), Math.round(hMin)]);
  if (dMin < 0.25 || hMin < 40) bad.push(near[near.length - 1]);
  p.fig.dispose(); p.alive = false;
}
near.sort((a, b) => a[4] - b[4]);
return { tb: Math.round(tb), bad, nearestLight: near.slice(0, 6), errs: __errs.slice(0, 5) };
