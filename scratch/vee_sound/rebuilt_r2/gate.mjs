// Anti-beep gate for the Rebuilt rush's Deep recipes, every variant the game plays, every take (dev/sound/measure.mjs's analyse()).
//   node scratch/vee_sound/rebuilt_r2/gate.mjs
import { analyse } from '../../../dev/sound/measure.mjs';
const D = globalThis.Deep;
const SETS = [['vee_rushCreak', [{ k: 0.6 }, { k: 1 }, { k: 1.4 }], 3], ['vee_rushLatch', [{ k: 1 }, { k: 1.3 }], 3], ['vee_rushBreak', [{ k: 0.5 }, { k: 1 }], 3], ['vee_rushShock', [{ k: 0.5 }, { k: 1 }], 3],
  ['vee_rushGear', [{ g: 1 }, { g: 2 }, { g: 3 }], 3], ['vee_rushFoot', [{ a: 0 }, { a: 1 }], 8], ['vee_rushCarve', [{}], 1], ['vee_rushBite', [{}], 6], ['vee_rushPlant', [{}], 3], ['vee_rushVent', [{}], 3]];
const LIM = { clean: 0.15, glide: 0.4, layers: 4 };
let bad = 0;
for (const [name, vs, n] of SETS) { if (!D.DEFS[name]) { console.log('missing', name); bad++; continue; }
  for (const o of vs) { const rows = []; for (let t = 0; t < n; t++) { const c = D.render(name, t, o, 48000), a = analyse(c.L, c.R, 48000); rows.push(a); }
    const worst = { clean: Math.max(...rows.map((a) => a.clean)), glide: Math.max(...rows.map((a) => a.glide)), layers: Math.min(...rows.map((a) => a.layers)), width: [Math.min(...rows.map((a) => a.width)), Math.max(...rows.map((a) => a.width))], len: Math.max(...rows.map((a) => a.lengthS)) };
    const ok = worst.clean <= LIM.clean && worst.glide <= LIM.glide && worst.layers >= LIM.layers; if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name.padEnd(14)} ${JSON.stringify(o).padEnd(9)} x${n}  clean ≤${(worst.clean * 100).toFixed(0)}%  glide ≤${worst.glide.toFixed(2)}  layers ≥${worst.layers}  width ${worst.width[0].toFixed(1)}..${worst.width[1].toFixed(1)} dB  len ${worst.len.toFixed(2)} s  clean/take ${rows.map((a) => (a.clean * 100).toFixed(0)).join(',')}`); } }
console.log(bad ? `${bad} FAIL` : 'all pass');
