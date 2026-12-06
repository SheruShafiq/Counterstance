// reel_rebuilt.wav (round 2): each Deep one-shot, takes 0-2 (0.35 s apart), 1 s of silence between kinds; each kind peak-set to -3 dBFS.
//   node scratch/vee_sound/rebuilt_r3/reel.mjs
import fs from 'node:fs';
import '../../../dev/sound/measure.mjs';
const D = globalThis.Deep, SR = 48000;
const KINDS = [['vee_rushCreak', { k: 0.6 }, 'charge creak (30%)'], ['vee_rushCreak', { k: 1 }, 'charge creak (62%)'], ['vee_rushCreak', { k: 1.4 }, 'charge creak (88%, burn)'],
  ['vee_rushLatch', { k: 1 }, 'latch (level 1)'], ['vee_rushLatch', { k: 1.3 }, 'latch (level 2+, double bolt)'],
  ['vee_rushBreak', { k: 1 }, 'break: crack, bite, gouge, crunch, rip, slap'], ['vee_rushShock', { k: 1 }, 'break: sub shock + grit'],
  ['vee_rushGear', { g: 1 }, 'gear 1: snap + surge'], ['vee_rushGear', { g: 2 }, 'gear 2: snap, surge, boom, slap'], ['vee_rushGear', { g: 3 }, 'gear 3: Mach crack, tear, sub boom'],
  ['vee_rushFoot', { a: 1 }, 'fast footfall, accent (right)'], ['vee_rushFoot', { a: 0 }, 'fast footfall, light'],
  ['vee_rushCarve', {}, 'turn carve loop (1.6 s, played in turns by lateral load)'], ['vee_rushBite', {}, 'turn edge bite'],
  ['vee_rushPlant', {}, 'stop: heel-brake plant'], ['vee_rushVent', {}, 'rush lost: vent']];
const parts = []; let order = [];
for (const [name, o, label] of KINDS) {
  const takes = [0, 1, 2].map((t) => D.render(name, t, o, SR)); let pk = 1e-9;
  for (const c of takes) for (let i = 0; i < c.L.length; i++) pk = Math.max(pk, Math.abs(c.L[i]), Math.abs(c.R[i]));
  const g = 10 ** (-3 / 20) / pk;
  for (const c of takes) { parts.push([c.L, c.R, g]); parts.push(0.35); }
  parts.pop(); parts.push(1.0); order.push(label);
}
let n = 0; for (const p of parts) n += typeof p === 'number' ? Math.round(p * SR) : p[0].length;
const out = new Float32Array(n * 2); let o = 0;
for (const p of parts) { if (typeof p === 'number') { o += Math.round(p * SR); continue; } const [L, R, g] = p; for (let i = 0; i < L.length; i++) { out[(o + i) * 2] = L[i] * g; out[(o + i) * 2 + 1] = R[i] * g; } o += L.length; }
const data = Buffer.from(out.buffer), h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22);
h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
fs.writeFileSync(new URL('./reel_rebuilt.wav', import.meta.url), Buffer.concat([h, data]));
console.log('order:', order.join(' | '), `(${(n / SR).toFixed(1)} s)`);
