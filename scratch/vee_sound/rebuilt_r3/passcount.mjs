// pass-by whips fired, round 2's logic against round 3's, over this round's Rebuilt log: node scratch/vee_sound/rebuilt_r3/passcount.mjs
import fs from 'node:fs';
const L = JSON.parse(fs.readFileSync(new URL('./cap/_rush_log_reb.json', import.meta.url)));
const calls = L.calls.filter((c) => c[1] === 'rushPass').map((c) => ({ t: c[0] / 60, lat: c[2][0], sp: c[2][1] }));
function run(r3) {
  const S = { [-1]: { t: -9, g: -9, n: 0, big: false }, 1: { t: -9, g: -9, n: 0, big: false } }, out = [];
  for (const { t, lat, sp } of calls) {
    const side = lat < 0 ? -1 : 1, q = S[side], d = Math.abs(lat);
    if (!r3) {
      if (t - q.t < 0.04) { q.n++; if (q.n >= 3 && !q.big) { q.big = true; out.push({ t, side, d, kind: 'big+thump' }); } continue; }
      if (t - q.t < (sp > 28 ? 0.17 : 0.2)) continue; q.t = t; q.n = 1; q.big = false; out.push({ t, side, d, kind: 'full' });
    } else {
      if (t - q.g < 0.04) { q.n++; if (q.n >= 3 && !q.big) { q.big = true; q.t = t; out.push({ t, side, d, kind: 'big+thump' }); } continue; }
      q.g = t; q.n = 1; q.big = false; const minor = d > 3;
      if (t - q.t < (minor ? 0.45 : sp > 28 ? 0.17 : 0.2)) continue; q.t = t; out.push({ t, side, d, kind: minor ? 'minor (-5 dB)' : 'full' });
    }
  }
  return out;
}
for (const [lab, r3] of [['round 2', false], ['round 3', true]]) {
  const o = run(r3), seg = o.filter((x) => x.t >= 5.5 && x.t < 9.6), k = (a) => a.reduce((m, x) => ((m[x.kind] = (m[x.kind] || 0) + 1), m), {});
  console.log(`${lab}: ${o.length} whips over the run ${JSON.stringify(k(o))}; ${seg.length} in 5.5-9.6 s ${JSON.stringify(k(seg))}`);
  console.log('   ', seg.map((x) => `${x.t.toFixed(2)}${x.side > 0 ? 'R' : 'L'}${x.kind[0] === 'm' ? '-' : x.kind[0] === 'b' ? '*' : ''}`).join(' '));
}
