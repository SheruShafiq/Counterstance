#!/usr/bin/env node
// The stutters a moment carries (CS-232, js/stutter.js), ranked by what they cost: every long frame the game kept, with its tags.
//   node dev/tools/stutter.mjs <moment file|latest>     the causes ranked, then each stutter (when, how long, what was happening)
// A moment saved right after a stutter is the best report: ` mid-fight, "it hitched just now". Older moments (before the recorder) still
// have every frame's time: their long frames are listed, without causes.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), DIR = path.join(ROOT, 'dev', 'moments');
const arg = process.argv[2] || 'latest', kept = () => (fs.existsSync(DIR) ? fs.readdirSync(DIR) : []).filter((f) => /^cs-moment-.*\.json(\.gz)?$/.test(f)).sort((a, b) => fs.statSync(path.join(DIR, b)).mtimeMs - fs.statSync(path.join(DIR, a)).mtimeMs);
const file = arg === 'latest' ? kept()[0] && path.join(DIR, kept()[0]) : fs.existsSync(arg) ? arg : path.join(DIR, arg);
if (!file || !fs.existsSync(file)) { console.error('no such moment: ' + arg); process.exit(2); }
const b = fs.readFileSync(file), m = JSON.parse((file.endsWith('.gz') ? zlib.gunzipSync(b) : b).toString());
console.log(`${path.basename(file)}: ${m.hero}, ${m.mode}${m.touch ? ', touch' : ''}, screen ${(m.screen || []).join('×')}${m.note ? `\n  "${m.note}"` : ''}`);
const f = m.segs.at(-1).f, iv = []; for (let i = 1; i < f.length; i++) iv.push(f[i][0] - f[i - 1][0]);
const s = [...iv].sort((x, y) => x - y), med = s[s.length >> 1] || 16.7, p95 = s[Math.floor(s.length * 0.95)] || 0;
console.log(`frames: ${f.length}, median ${med.toFixed(1)} ms (${(1000 / med).toFixed(0)} fps), p95 ${p95.toFixed(1)} ms, worst ${(s.at(-1) || 0).toFixed(1)} ms`);
if (!m.stutter) { const long = iv.map((v, i) => [i + 1, v]).filter(([, v]) => v > 25 && v > med * 2.2); console.log(`no stutter log (an older moment): ${long.length} long frames${long.length ? ': ' + long.slice(0, 20).map(([i, v]) => `#${i} ${v.toFixed(0)} ms`).join(', ') : ''}`); process.exit(0); }
const by = {}, cause = (e) => e.tags.find((t) => /^(shaders|meshes|textures|gc|sound baked)/.test(t))?.split(' ')[0] || (e.tags.includes('our code') ? (e.tags.some((t) => /^sim/.test(t)) ? 'sim catch-up' : 'our code') : 'outside our code');
for (const e of m.stutter) { const c = cause(e), r = by[c] || (by[c] = { n: 0, ms: 0 }); r.n++; r.ms += Math.max(0, e.ms - e.med); }
console.log(`\n${m.stutter.length} stutters, by what they cost:`); for (const [c, r] of Object.entries(by).sort((a, b) => b[1].ms - a[1].ms)) console.log(`  ${c.padEnd(18)} ${String(r.n).padStart(3)}×  ${Math.round(r.ms)} ms over the median`);
console.log('\neach (game clock, length, our share, tags, what was happening):');
for (const e of m.stutter) console.log(`  ${String(e.at).padStart(8)} s  ${String(e.ms).padStart(6)} ms  work ${String(e.work).padStart(5)}  ${e.tags.join(', ').padEnd(40)} ${e.hero} ${e.state}, ${e.foes} foes${e.counter ? ', Counter ' + e.counter : ''}`);
